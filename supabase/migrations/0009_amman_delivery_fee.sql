-- Delivery fee by governorate (owner, 2026-12-10): 2 JOD in Amman, 3 JOD to the other governorates.
-- delivery_fee stays the fee for the other governorates; delivery_fee_amman is new.

insert into public.settings (key, value) values ('delivery_fee', '3'::jsonb)
  on conflict (key) do nothing;
insert into public.settings (key, value) values ('delivery_fee_amman', '2'::jsonb)
  on conflict (key) do nothing;

drop policy if exists "public reads public settings" on public.settings;
create policy "public reads public settings" on public.settings for select
  using (key in ('whatsapp', 'cliq_alias', 'delivery_fee', 'delivery_fee_amman', 'announcement', 'delivery_eta'));

-- Same as 0003, except the fee now depends on the governorate. (create or replace keeps the grants.)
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

  -- Amman has its own fee; every other governorate pays delivery_fee. Read here, never trusted from the browser.
  select (value #>> '{}')::numeric into v_fee from public.settings
   where key = case when p_order->>'governorate' = 'Amman' then 'delivery_fee_amman' else 'delivery_fee' end;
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
