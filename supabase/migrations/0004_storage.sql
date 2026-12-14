-- Storage buckets. Only the server (service role) writes to either.

-- Private bucket for CliQ payment screenshots; admins view them through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cliq-proofs', 'cliq-proofs', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Public bucket for product, homepage and Instagram images (resized to WebP by the admin before upload).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
