-- The muscle tank photos (front, back, print close-up per colour), shipped with the site in
-- public/products/muscle-tank/ so the live shop has them from the first deploy (2026-12-14).
-- Only colours that have no photos yet get them: photos added in the admin are never touched.

insert into public.product_images (product_id, color_id, url, alt_en, alt_ar, sort)
select p.id, c.id, v.url, v.alt_en, v.alt_ar, v.sort
from (values
  ('black', 0, '/products/muscle-tank/black-front.webp', 'Muscle tank in black on a hanger, front', 'قميص رياضي بلا أكمام باللون أسود على علّاقة، من الأمام'),
  ('black', 1, '/products/muscle-tank/black-back.webp', 'Muscle tank in black on a hanger, back: a small hippo under the neckline and the handwritten print “It doesn’t get easier, you just get stronger.”', 'قميص رياضي بلا أكمام باللون أسود على علّاقة، من الخلف: رسمة فرس نهر صغيرة تحت الياقة وعبارة مكتوبة بخط اليد بالإنجليزية: “It doesn’t get easier, you just get stronger.”'),
  ('black', 2, '/products/muscle-tank/black-print.webp', 'Close-up of the handwritten print on the back of the black tank: “It doesn’t get easier, you just get stronger.”', 'لقطة قريبة للعبارة المكتوبة بخط اليد على ظهر القميص باللون أسود: “It doesn’t get easier, you just get stronger.”'),
  ('dark-gray', 0, '/products/muscle-tank/dark-gray-front.webp', 'Muscle tank in dark gray on a hanger, front', 'قميص رياضي بلا أكمام باللون رمادي غامق على علّاقة، من الأمام'),
  ('dark-gray', 1, '/products/muscle-tank/dark-gray-back.webp', 'Muscle tank in dark gray on a hanger, back: a small hippo under the neckline and the handwritten print “Let the noise pass, keep your line steady under the surface.”', 'قميص رياضي بلا أكمام باللون رمادي غامق على علّاقة، من الخلف: رسمة فرس نهر صغيرة تحت الياقة وعبارة مكتوبة بخط اليد بالإنجليزية: “Let the noise pass, keep your line steady under the surface.”'),
  ('dark-gray', 2, '/products/muscle-tank/dark-gray-print.webp', 'Close-up of the handwritten print on the back of the dark gray tank: “Let the noise pass, keep your line steady under the surface.”', 'لقطة قريبة للعبارة المكتوبة بخط اليد على ظهر القميص باللون رمادي غامق: “Let the noise pass, keep your line steady under the surface.”'),
  ('light-gray', 0, '/products/muscle-tank/light-gray-front.webp', 'Muscle tank in light gray on a hanger, front', 'قميص رياضي بلا أكمام باللون رمادي فاتح على علّاقة، من الأمام'),
  ('light-gray', 1, '/products/muscle-tank/light-gray-back.webp', 'Muscle tank in light gray on a hanger, back: a small hippo under the neckline and the handwritten print “Fall in love with the strength you’re building.”', 'قميص رياضي بلا أكمام باللون رمادي فاتح على علّاقة، من الخلف: رسمة فرس نهر صغيرة تحت الياقة وعبارة مكتوبة بخط اليد بالإنجليزية: “Fall in love with the strength you’re building.”'),
  ('light-gray', 2, '/products/muscle-tank/light-gray-print.webp', 'Close-up of the handwritten print on the back of the light gray tank: “Fall in love with the strength you’re building.”', 'لقطة قريبة للعبارة المكتوبة بخط اليد على ظهر القميص باللون رمادي فاتح: “Fall in love with the strength you’re building.”'),
  ('sage', 0, '/products/muscle-tank/sage-front.webp', 'Muscle tank in sage green on a hanger, front', 'قميص رياضي بلا أكمام باللون أخضر مريمي على علّاقة، من الأمام'),
  ('sage', 1, '/products/muscle-tank/sage-back.webp', 'Muscle tank in sage green on a hanger, back: a small hippo under the neckline and the handwritten print “More like everything is gonna work out.”', 'قميص رياضي بلا أكمام باللون أخضر مريمي على علّاقة، من الخلف: رسمة فرس نهر صغيرة تحت الياقة وعبارة مكتوبة بخط اليد بالإنجليزية: “More like everything is gonna work out.”'),
  ('sage', 2, '/products/muscle-tank/sage-print.webp', 'Close-up of the handwritten print on the back of the sage green tank: “More like everything is gonna work out.”', 'لقطة قريبة للعبارة المكتوبة بخط اليد على ظهر القميص باللون أخضر مريمي: “More like everything is gonna work out.”')
) as v(color, sort, url, alt_en, alt_ar)
join public.products p on p.slug = 'muscle-tank'
join public.product_colors c on c.product_id = p.id and c.slug = v.color
where not exists (select 1 from public.product_images i where i.color_id = c.id);
