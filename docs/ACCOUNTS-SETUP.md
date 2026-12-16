# Turn on accounts, sync and "Continue with Google"

About 15 minutes, all free, all in your browser. Do it once. Until then Setly works fully on one device with no account.

**Why bother:** accounts back up your data. Without one, uninstalling the app or losing the phone loses your history
(Settings > Export backup is the manual alternative). Accounts also let the same data show on the website and the phone.

Never paste the **Google client secret** or the Supabase **service_role** key into chat, the repo or a GitHub secret
for this app. The only keys the app needs are the project URL and the **anon** key, which are safe to be public.

## 1. Supabase project (database + login)

1. supabase.com > sign in > **New project**. Name it `setly`, pick the region nearest you, set a database password
   (save it somewhere; the app does not need it). Wait until the project is ready.
2. **SQL Editor** > New query > paste all of `supabase/schema.sql` > **Run**.
3. **Project Settings > API**: note the **Project URL** and the **anon public** key.
4. **Authentication > URL Configuration**
   - Site URL: `http://localhost:5173` for now (change it when you host the website).
   - Redirect URLs: add `http://localhost:5173` and `app.setly.android://login-callback`.
5. Optional but recommended for a personal app: **Authentication > Providers > Email > turn off "Confirm email"**.
   Supabase's free tier only sends a couple of confirmation emails per hour, which makes testing painful.

## 2. Google sign-in

1. console.cloud.google.com > create a project named `Setly`.
2. **APIs & Services > OAuth consent screen**: User type **External**, app name `Setly`, your email for support and
   developer contact. Leave it in **Testing** and add your own Google address under **Test users** (fine for personal use).
3. **APIs & Services > Credentials > Create credentials > OAuth client ID**: type **Web application**.
   Under **Authorized redirect URIs** add: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (the exact URL is shown on Supabase's Google provider page). Create it, then copy the **Client ID** and **Client secret**.
4. Back in Supabase: **Authentication > Providers > Google**: enable, paste the Client ID and secret, **Save**.

## 3. Connect the website (local)

Create `.env.local` next to `package.json`:

```
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

Restart `npm run dev`. You should see the sign-in screen with **Continue with Google**.

## 4. Connect the Android app

On GitHub: repo **Settings > Secrets and variables > Actions > New repository secret**, add `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` with the same values. Then **Actions > Build Android APK > Run workflow**, download the new APK
and install it over the old one (your device-only data stays; sign in and it uploads to your account).

Google sign-in in the app opens your phone's browser and returns to the app by itself. If it stays in the browser,
re-check that `app.setly.android://login-callback` is in Supabase's Redirect URLs.

## Moving existing data into your account

Sign in on the device that holds your data first. The newest copy wins, so a device with history uploads it, and a
fresh install then downloads it.
