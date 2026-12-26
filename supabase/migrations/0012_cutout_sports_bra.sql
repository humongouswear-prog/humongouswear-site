-- The cutout sports bra (owner, 2026-12-26), added as a HIDDEN draft: switch it on in Admin > Products.
-- Only adds: no existing product, price, stock, photo or order is changed. Safe to run more than once.

-- Whether a product page shows "Made in Jordan". Existing products keep it.
alter table public.products add column if not exists made_in_jordan boolean not null default true;

do $$
declare
  pid uuid;
  gid uuid;
  cid uuid;
  c record;
  s record;
begin
  if exists (select 1 from public.products where slug = 'cutout-sports-bra') then
    return;
  end if;

  insert into public.size_guides (name, unit, rows, fit_note_en, fit_note_ar) values (
    'Cutout sports bra', 'cm',
    '[{"size":"S","bust":64,"bottom":54,"length":31.5},
      {"size":"M","bust":68,"bottom":58,"length":32.5},
      {"size":"L","bust":72,"bottom":62,"length":33.5},
      {"size":"XL","bust":76,"bottom":66,"length":34.5}]',
    'The fabric stretches, so these numbers are smaller than your body measurements.',
    'القماش مطاطي، لذلك هذه الأرقام أصغر من قياسات جسمك.'
  ) returning id into gid;

  insert into public.products (
    slug, category_id, name_en, name_ar, description_en, description_ar, details_en, details_ar,
    fit_en, fit_ar, price_jod, size_guide_id, is_active, is_featured, made_in_jordan, sort
  )
  select
    'cutout-sports-bra', cat.id, 'Cutout sports bra', 'حمالة رياضية بظهر مفتوح',
    'Clean and simple in front, with a diagonal cutout across the back.',
    'بسيطة من الأمام، مع فتحة مائلة على الظهر.',
    'Nylon and spandex blend. Round neck. Open cutout back. Sizes S, M, L, XL. Leggings not included.',
    'مزيج من النايلون والسباندكس. ياقة دائرية. ظهر بفتحة مائلة. المقاسات: S وM وL وXL. البنطال غير مشمول.',
    'Close, cropped fit.',
    'قَصّة قصيرة قريبة من الجسم.',
    18.000, gid, false, false, false, 2
  from public.categories cat where cat.slug = 'tops'
  returning id into pid;

  for c in
    select * from (values
      ('black', 'Black', 'أسود', '#19181D', 1, 6, 16, 12, 6),
      ('green', 'Green', 'أخضر', '#3AD491', 2, 5, 12, 9, 4),
      ('blue',  'Blue',  'أزرق', '#98B3D1', 3, 4, 12, 9, 5)
    ) as x(slug, en, ar, hex, sort, s, m, l, xl)
  loop
    insert into public.product_colors (product_id, slug, name_en, name_ar, hex, sort)
    values (pid, c.slug, c.en, c.ar, c.hex, c.sort) returning id into cid;

    for s in select * from (values ('S', c.s), ('M', c.m), ('L', c.l), ('XL', c.xl)) as y(size, stock)
    loop
      insert into public.variants (product_id, color_id, size, sku, stock)
      values (pid, cid, s.size, upper('CSB-' || c.slug || '-' || s.size), s.stock);
    end loop;

    insert into public.product_images (product_id, color_id, url, alt_en, alt_ar, sort) values
      (pid, cid, '/products/cutout-sports-bra/' || c.slug || '-front.webp',
        'Model wearing the cutout sports bra in ' || lower(c.en) || ', front',
        'عارضة ترتدي الحمالة الرياضية باللون ال' || c.ar || '، من الأمام', 0),
      (pid, cid, '/products/cutout-sports-bra/' || c.slug || '-back.webp',
        'Model wearing the cutout sports bra in ' || lower(c.en) || ', back with the diagonal cutout',
        'عارضة ترتدي الحمالة الرياضية باللون ال' || c.ar || '، من الخلف مع الفتحة المائلة', 1);
  end loop;
end $$;
