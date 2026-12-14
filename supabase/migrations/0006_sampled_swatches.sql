-- Swatch colours sampled from the product photos (brief §3.2), replacing the brief's approximations.
-- Only touches colours still at the seeded value, so a colour changed in the admin is left alone.
update public.product_colors pc set hex = x.sampled
from public.products p, (values
  ('sage', '#9CAF88', '#A6BAA0'),
  ('black', '#000000', '#1F1F21'),
  ('light-gray', '#C9C9C9', '#C9C6C4'),
  ('dark-gray', '#4A4A4A', '#545052')
) as x(slug, seeded, sampled)
where p.id = pc.product_id and p.slug = 'muscle-tank' and pc.slug = x.slug and upper(pc.hex) = x.seeded;
