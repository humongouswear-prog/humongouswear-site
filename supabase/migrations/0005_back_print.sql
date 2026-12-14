-- The words printed on the back of a colour, exactly as printed (English on the garment for now).
-- Shown on the product page under the colour picker. Empty = no line.
alter table public.product_colors add column back_print text not null default '';

update public.product_colors pc set back_print = x.print
from public.products p, (values
  ('black', 'It doesn’t get easier, you just get stronger.'),
  ('sage', 'More like everything is gonna work out.'),
  ('dark-gray', 'Let the noise pass, keep your line steady under the surface.'),
  ('light-gray', 'Fall in love with the strength you’re building.')
) as x(slug, print)
where p.id = pc.product_id and p.slug = 'muscle-tank' and pc.slug = x.slug and pc.back_print = '';
