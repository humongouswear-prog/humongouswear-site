-- "Sports Bras" in the shop menu, directly below Tops (owner, 2026-12-30), holding the cutout sports bra.
-- Prices, stock, photos and orders are untouched. Safe to run more than once: after the first run it does nothing.
do $$
declare
  tops_sort int;
  cid uuid;
begin
  if exists (select 1 from public.categories where slug = 'sports-bras') then
    return;
  end if;
  select sort into strict tops_sort from public.categories where slug = 'tops';

  -- Make room: later categories move down one place and keep their order.
  update public.categories set sort = sort + 1 where sort > tops_sort;

  insert into public.categories (slug, name_en, name_ar, sort, is_active)
  values ('sports-bras', 'Sports Bras', 'حمالات رياضية', tops_sort + 1, true)
  returning id into cid;

  update public.products set category_id = cid where slug = 'cutout-sports-bra';
end $$;
