# Putting the project on GitHub (with GitHub Desktop)

No coding tools needed. GitHub Desktop creates the repository and uploads the project.
About 10 minutes. Do this before step 2 (Vercel) of `docs/LAUNCH.md`.

## 1. Install and sign in

1. Download GitHub Desktop from desktop.github.com and open it.
2. Sign in to GitHub, or create a free account (github.com).

## 2. Create the repository from this folder

1. File → Add Local Repository → Choose… → pick the **HUMONGOUS** folder on your Desktop.
2. GitHub Desktop says the folder is not a Git repository yet. Click **create a repository**.
3. Fill in:
   - Name: `humongous`
   - Git ignore: **None** (the project already has its own list of what to leave out)
   - License: None
4. Click **Create Repository**. It saves the first version of every file.

**Check:** open the History tab and click the first entry. The file list must **not** include
`.data`, `node_modules`, `.next` or any `.env.local`. These stay on your Mac only: `.data` is the
local test database, and `.env.local` will hold your secret keys.

## 3. Publish to GitHub

1. Click **Publish repository**.
2. Keep **Keep this code private** ticked.
3. Click **Publish Repository**. The project is now at github.com/your-account/humongous.

## 4. Connect Vercel

1. vercel.com → sign in with GitHub → Add New → Project → pick `humongous` → Import.
2. Before clicking Deploy, open **Environment Variables** and add every line from `.env.local`
   (made in step 1 of `docs/LAUNCH.md`, Supabase). Then Deploy.

Follow `docs/LAUNCH.md` from step 2.3 onwards.

## Later: publishing changes

When files change, GitHub Desktop lists them. Write a short summary (bottom left), click
**Commit to main**, then **Push origin**. Vercel puts the new version live in about two minutes.
