# Supabase Setup Guide (Simple)

Do these steps on the Supabase website so your Screenwriter app can save and load data.

---

## 1. Create a project (if you don’t have one)

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New project**.
3. Pick an **Organization** (or create one).
4. Set **Name** (e.g. `screenwriter`).
5. Set a **Database password** and save it somewhere safe.
6. Choose a **Region** near you.
7. Click **Create new project** and wait until it’s ready.

---

## 2. Get your API details

1. In the left sidebar, open **Project Settings** (gear icon).
2. Click **API** in the left menu.
3. You’ll see:
   - **Project URL** (e.g. `https://xxxxx.supabase.co`)
   - **Project API keys** → **anon public**
4. Copy the **Project URL** and the **anon public** key. You’ll use them in the app.

---

## 3. Run the database migrations

This creates the tables your app needs (projects, scenes, elements, etc.).

1. In the left sidebar, open **SQL Editor**.
2. Run each of the following files **one by one**, in this order. For each file:
   - Click **New query**.
   - Open the file from your repo (see paths below), copy **all** its contents, paste into the editor.
   - Click **Run** (or Ctrl/Cmd + Enter).
   - If you see “relation already exists” or “already exists”, that’s usually fine; go to the next file.

**Order and files:**

| Order | File in your repo |
|-------|-------------------|
| 1 | `db/migrations/01_base_schema_supabase.sql` |
| 2 | `db/migrations/add_beat_board.sql` |
| 3 | `db/migrations/add_production_tags.sql` |
| 4 | `db/migrations/add_revision_tracking_supabase.sql` |
| 5 | `db/migrations/02_hybrid_schema_alignment.sql` |
| 6 | `db/migrations/add_scene_ydoc_state.sql` (required for realtime collaboration persistence) |

After these run without critical errors, your database is ready.

---

## 4. (Optional) Ease sign-up for testing

By default Supabase may require email confirmation. For quick testing you can relax that:

1. Go to **Authentication** → **Providers** in the sidebar.
2. Click **Email**.
3. Turn **off** “Confirm email” if you want to log in right after sign-up without checking email.
4. Save.

You can turn “Confirm email” back on for production.

---

## 5. Put the values in your app

1. In the project root, copy the frontend env example and edit it:
   - `cp frontend/.env.example frontend/.env`
2. Open `frontend/.env` and set:
   - `REACT_APP_SUPABASE_URL` = the **Project URL** from step 2.
   - `REACT_APP_SUPABASE_ANON_KEY` = the **anon public** key from step 2.
3. Keep `REACT_APP_DATA_MODE=hybrid` (or set it if missing).
4. If you run the backend locally, set the same **Project URL** in `backend/.env` as `SUPABASE_URL`.

---

## 6. Quick check

1. Start the frontend: `cd frontend && npm start`.
2. Sign up with an email and password.
3. Create a project and add a scene. If it saves and reloads correctly, Supabase is set up.

---

## Summary

| Step | Where on Supabase | What you do |
|------|-------------------|-------------|
| 1 | Dashboard | New project → name, password, region |
| 2 | Project Settings → API | Copy Project URL + anon key |
| 3 | SQL Editor | Run the 5 migration files in order |
| 4 | Authentication → Providers → Email | (Optional) Disable “Confirm email” for testing |
| 5 | Your repo | Put URL and anon key in `frontend/.env` |

If something fails, check the SQL Editor for the exact error message; “already exists” is usually safe to ignore and continue with the next migration.
