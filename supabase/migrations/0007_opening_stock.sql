-- Opening stock from the owner (2026-12-10), replacing the 3/3/3 placeholder.
-- Each change is logged as a correction, exactly like an edit on the admin Stock page.
-- Run before launch: after sales start, change stock in the admin instead.
with target(colour, size, stock) as (values
  ('sage', 'S', 9), ('sage', 'M', 8), ('sage', 'L', 9),
  ('dark-gray', 'S', 9), ('dark-gray', 'M', 8), ('dark-gray', 'L', 9),
  ('black', 'S', 8), ('black', 'M', 8), ('black', 'L', 9),
  ('light-gray', 'S', 7), ('light-gray', 'M', 5), ('light-gray', 'L', 8)
),
cur as (
  select v.id, v.stock as old, t.stock as new
  from public.variants v
  join public.product_colors c on c.id = v.color_id
  join public.products p on p.id = v.product_id
  join target t on t.colour = c.slug and t.size = v.size
  where p.slug = 'muscle-tank' and v.stock <> t.stock
),
upd as (
  update public.variants v set stock = cur.new from cur where v.id = cur.id returning v.id
)
insert into public.inventory_movements (variant_id, delta, reason)
select id, new - old, 'correction' from cur;
