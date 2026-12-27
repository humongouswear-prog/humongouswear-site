-- Cutout sports bra: 18 to 19 JOD (owner, 2026-12-27). One price covers every colour and size.
-- Only replaces the original 18, so running it again never undoes a later price set in the admin.
update public.products
set price_jod = 19.000
where slug = 'cutout-sports-bra' and price_jod = 18.000;
