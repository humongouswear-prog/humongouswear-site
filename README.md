# Humongous

The Humongous shop: bilingual (English/Arabic) gym wear store for Jordan, with cash on delivery and CliQ.
Next.js, Supabase (Postgres, auth, storage), Vercel.

- **Owner**: how to run the shop day to day → [docs/OWNER_GUIDE.md](docs/OWNER_GUIDE.md)
- **Putting it live** → [docs/LAUNCH.md](docs/LAUNCH.md)
- Database and admin sign-in → [docs/SUPABASE.md](docs/SUPABASE.md); Instagram feed → [docs/INSTAGRAM.md](docs/INSTAGRAM.md)
- Waiting on the owner → [docs/OPEN_ITEMS.md](docs/OPEN_ITEMS.md); Arabic copy review → [docs/ARABIC_REVIEW.md](docs/ARABIC_REVIEW.md)

## Development

```bash
npm install
npm run dev        # http://localhost:3000, local database in .data/ (no accounts needed)
npm run typecheck
npm test
npm run build
```

| Script | What it does |
|---|---|
| `npm run db:migrate` | Apply `supabase/migrations/` to `DATABASE_URL` (`-- --status` to only list) |
| `npm run preflight` | Check production settings, database and Supabase before launch |
| `npm run smoke -- <url>` | Check a deployed site answers correctly (read-only) |
| `node scripts/arabic-review.mjs` | Regenerate `docs/ARABIC_REVIEW.md` |

All site wording lives in `messages/en.json` and `messages/ar.json`.
