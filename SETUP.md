# Cloud Database Setup (Supabase — Connected)

HackVault is connected to your live **Supabase** project (**`hackvault`**, region `ap-south-1` Mumbai).

## Already Configured
- `public.hackathons` Postgres table with Row Level Security (`TO authenticated`, `(select auth.uid()) = user_id`, `WITH CHECK` on inserts/updates) and composite index `(user_id, updated_at desc)`.
- Private `ppt-decks` Storage bucket (50 MB max per file) with per-user folder RLS (`<user_id>/...`).
- `.env` configured locally with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (ignored by `.gitignore`).

## Optional: Instant Signup Without Email Confirmation
By default, Supabase requires email confirmation before a new user can sign in. If you want your friends to sign up and jump straight in:
1. Open your Supabase Dashboard → **Authentication → Sign In / Providers → Email**
2. Toggle **Confirm email** off and save.

## Deploy for Friends (Free)
Push this repo to GitHub and import it into **Vercel** or **Netlify**:
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:** Copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your local `.env`.

Share the deployed URL with your friends — everyone gets their own private cloud account, hackathons, team details, and PPT uploads!
