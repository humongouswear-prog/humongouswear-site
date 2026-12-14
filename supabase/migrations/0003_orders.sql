-- Order placement and cancellation (brief §5.6, §8).
-- place_order runs as one transaction: it creates the order, re-reads prices from the catalogue,
-- and decrements stock with a conditional UPDATE (stock >= qty). Under concurrent checkouts the
-- second buyer's UPDATE waits on the row lock, re-checks the condition, finds no stock and the
-- whole order rolls back with OUT_OF_STOCK:<sku>. Variants are processed in id order to avoid deadlocks.

create or replace function public.place_order(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_fee numeric(8,3);
  v_subtotal numeric(8,3) := 0;
  v_locale text := coalesce(p_order->>'locale', 'en');
  v_method public.payment_method := (p_order->>'payment_method')::public.payment_method;
  it record;
  v record;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_BAG';
  end if;

  select (value #>> '{}')::numeric into v_fee from public.settings where key = 'delivery_fee';
  v_fee := coalesce(v_fee, 0);

  insert into public.orders (
    payment_method, payment_status, cliq_reference, cliq_proof_url, customer_name, phone, email,
    governorate, area, address, notes, subtotal, delivery_fee, total, locale
  ) values (
    v_method,
    case when v_method = 'cliq' then 'awaiting_verification' else 'unpaid' end::public.payment_status,
    nullif(p_order->>'cliq_reference', ''),
    nullif(p_order->>'cliq_proof_url', ''),
    p_order->>'customer_name',
    p_order->>'phone',
    nullif(p_order->>'email', ''),
    p_order->>'governorate',
    p_order->>'area',
    p_order->>'address',
    nullif(p_order->>'notes', ''),
    0, v_fee, 0, v_locale
  )
  returning * into v_order;

  for it in
    select (e->>'variant_id')::uuid as variant_id, sum((e->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if it.qty < 1 or it.qty > 20 then
      raise exception 'BAD_QTY';
    end if;

    update public.variants vt
       set stock = vt.stock - it.qty
      from public.products p
     where vt.id = it.variant_id
       and p.id = vt.product_id
       and vt.is_active and p.is_active
       and vt.stock >= it.qty
    returning vt.id, vt.size, vt.color_id, p.price_jod, p.name_en, p.name_ar into v;

    if not found then
      raise exception 'OUT_OF_STOCK:%', coalesce((select sku from public.variants where id = it.variant_id), it.variant_id::text);
    end if;

    insert into public.order_items (order_id, variant_id, product_name, color_name, size, unit_price, qty)
    select v_order.id, v.id,
           case when v_locale = 'ar' then v.name_ar else v.name_en end,
           case when v_locale = 'ar' then c.name_ar else c.name_en end,
           v.size, v.price_jod, it.qty
      from public.product_colors c
     where c.id = v.color_id;

    insert into public.inventory_movements (variant_id, delta, reason, order_id)
    values (v.id, -it.qty, 'order', v_order.id);

    v_subtotal := v_subtotal + v.price_jod * it.qty;
  end loop;

  update public.orders set subtotal = v_subtotal, total = v_subtotal + v_fee where id = v_order.id;
  insert into public.order_events (order_id, status, note) values (v_order.id, 'new', 'Order placed');

  return jsonb_build_object('id', v_order.id, 'public_id', v_order.public_id, 'number', v_order.number);
end;
$$;

-- Cancelling restores stock and logs an inventory movement per line.
create or replace function public.cancel_order(p_order_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.order_status;
  li record;
begin
  select status into v_status from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_status in ('delivered', 'cancelled') then raise exception 'CANNOT_CANCEL:%', v_status; end if;

  for li in select variant_id, qty from public.order_items where order_id = p_order_id order by variant_id loop
    update public.variants set stock = stock + li.qty where id = li.variant_id;
    insert into public.inventory_movements (variant_id, delta, reason, order_id)
    values (li.variant_id, li.qty, 'cancel', p_order_id);
  end loop;

  update public.orders set status = 'cancelled', updated_at = now() where id = p_order_id;
  insert into public.order_events (order_id, status, note) values (p_order_id, 'cancelled', p_note);
end;
$$;

-- Only the server (service role) may call these.
revoke all on function public.place_order(jsonb, jsonb) from public;
revoke all on function public.cancel_order(uuid, text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.place_order(jsonb, jsonb) to service_role;
    grant execute on function public.cancel_order(uuid, text) to service_role;
  end if;
end $$;
