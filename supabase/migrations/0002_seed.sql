-- Seed: the real first drop (brief §8).
-- Stock starts at 3/3/3 here; the owner's real counts are set in 0007_opening_stock.sql. Shoulder width (§13.2) not yet supplied.

insert into public.admins (email) values ('humongous.wear@gmail.com');

insert into public.settings (key, value) values
  ('whatsapp', '"962797233886"'),
  ('cliq_alias', '"HUMONGOUS"'),
  ('delivery_fee', '3'),
  ('delivery_eta', '{"en": "1–3 working days", "ar": "1–3 أيام عمل"}'),
  ('announcement', '{"enabled": true}');

insert into public.categories (slug, name_en, name_ar, sort, is_active) values
  ('tops', 'Tops', 'قطع علوية', 1, true),
  ('bottoms', 'Bottoms', 'قطع سفلية', 2, false),
  ('accessories', 'Accessories', 'إكسسوارات', 3, false);

with guide as (
  insert into public.size_guides (name, unit, rows, fit_note_en, fit_note_ar) values (
    'Muscle tank', 'cm',
    '[{"size":"S","chest":46,"length":70,"shoulder":null},
      {"size":"M","chest":48,"length":72,"shoulder":null},
      {"size":"L","chest":50,"length":74,"shoulder":null}]',
    'Relaxed muscle fit. Size down for a closer fit.',
    'قَصّة مريحة بأسلوب الـ muscle fit. اختر مقاساً أصغر إن أردتها أقرب إلى الجسم.'
  ) returning id
), product as (
  insert into public.products (
    slug, category_id, name_en, name_ar, description_en, description_ar, details_en, details_ar,
    fit_en, fit_ar, care_en, care_ar, price_jod, size_guide_id, is_active, is_featured, sort
  )
  select
    'muscle-tank', c.id, 'Muscle tank', 'قميص رياضي بلا أكمام',
    'Drop armholes, crew neck, a fabric that moves with you. Cut and sewn in Jordan. Built for the days you show up anyway.',
    'فتحات أكمام واسعة، ياقة دائرية، وقماش يتحرك معك. قُصّ وخيط في الأردن. صُنع للأيام التي تحضر فيها رغم كل شيء.',
    'Polyester and spandex blend. Crew neck. Deep drop armholes. Made in Jordan.',
    'مزيج من البوليستر والسباندكس. ياقة دائرية. فتحات أكمام عميقة. صُنع في الأردن.',
    'Relaxed muscle fit. Size down for a closer fit.',
    'قَصّة مريحة. اختر مقاساً أصغر إن أردتها أقرب إلى الجسم.',
    'Machine wash cold with similar colours. Do not bleach. Hang to dry. Do not iron the print.',
    'اغسله بالغسالة بماء بارد مع ألوان مشابهة. لا تستخدم المبيّض. جففه بالتعليق. لا تكوِ الطباعة.',
    30.000, g.id, true, true, 1
  from public.categories c, guide g where c.slug = 'tops'
  returning id
), colors as (
  insert into public.product_colors (product_id, slug, name_en, name_ar, hex, sort)
  select p.id, x.slug, x.name_en, x.name_ar, x.hex, x.sort
  from product p, (values
    ('sage', 'Sage green', 'أخضر مريمي', '#9CAF88', 1),
    ('black', 'Black', 'أسود', '#000000', 2),
    ('light-gray', 'Light gray', 'رمادي فاتح', '#C9C9C9', 3),
    ('dark-gray', 'Dark gray', 'رمادي غامق', '#4A4A4A', 4)
  ) as x(slug, name_en, name_ar, hex, sort)
  returning id, product_id, slug
)
insert into public.variants (product_id, color_id, size, sku, stock)
select c.product_id, c.id, s.size, upper('MT-' || c.slug || '-' || s.size), 3
from colors c, (values ('S'), ('M'), ('L')) as s(size);
