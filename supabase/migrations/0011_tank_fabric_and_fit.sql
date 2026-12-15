-- Corrected by the owner (2026-12-15): the tank is 100% cotton with a relaxed fit and deep armholes.
-- Safe to run more than once. Later changes: Admin > Products.
update public.products set
  details_en = '100% cotton. Crew neck. Deep drop armholes. Sizes S, M, L. Made in Jordan.',
  details_ar = 'قطن 100%. ياقة دائرية. فتحات أكمام عميقة. المقاسات: S وM وL. صُنع في الأردن.',
  fit_en = 'Relaxed fit with deep armholes. Size down for a closer fit.',
  fit_ar = 'قَصّة مريحة مع فتحات أكمام عميقة. اختر مقاساً أصغر إن أردتها أقرب إلى الجسم.'
where slug = 'muscle-tank';
