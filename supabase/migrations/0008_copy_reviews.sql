-- The owner's approval of each Arabic string (Admin → Wording review).
-- ar_text is the wording that was approved: if the string changes later, it needs approving again.
create table public.copy_reviews (
  key text primary key,
  ar_text text not null,
  approved boolean not null default false,
  note text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.copy_reviews enable row level security;
