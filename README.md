# Setly

A home workout tracker that builds each day's checklist from your weekly split, so there is no "new day" button.
Stage 1 of 5: accounts, exercise library, weekly plan, daily checklist with a progress bar, points and streaks.

## Run it

```powershell
npm install
npm run dev      # http://localhost:5173
npm test         # scoring and date rules
npm run build    # production build in dist/
```

Without any setup the app runs on this device only (data in the browser's local storage).

## Turn on accounts and sync (Supabase, free tier)

1. Create a project at supabase.com.
2. SQL Editor: paste and run `supabase/schema.sql`. It creates one row per user, readable only by that user.
3. Project Settings > API: copy the project URL and the `anon` key into `.env.local` (see `.env.example`).
4. Authentication > Providers: email is on by default. For Google, create an OAuth client in Google Cloud Console
   (Web application), put Supabase's callback URL (shown on the Google provider page) as the authorised redirect URI,
   and paste the client ID and secret into Supabase.
5. Authentication > URL Configuration: add your site URL (`http://localhost:5173` while developing, your hosted URL later).

Restart `npm run dev`. The login screen appears; "Use on this device only" skips it.

## How it works

- `src/domain/`: pure rules (dates with a 4 AM rollover, weekly plan resolution, scoring). Covered by tests.
- Each user's whole state is one JSON document. It is saved locally on every change and synced to Supabase
  (newest copy wins) when signed in, when back online, and when the tab regains focus.
- A day's plan is snapshotted the first time you touch it, so editing a workout never rewrites history.

## Scoring

10 points per set, +50 for finishing the day, streak multiplier up to 2x. A past planned day under 50% of sets
resets the streak and costs 20 points; the total never goes below zero. Rest days never break a streak.

## Guided session (stage 2)

"Start workout" on the Today screen walks through your remaining sets, one screen each:

- Rep sets: tap **Done**. Timed sets: **Start timer**, a 3-second get-ready, then a countdown with pause and "finish early".
- A bell and vibration end each timer; the last 3 seconds beep. Mute with the speaker button.
- Rest starts automatically after each set, with **+15s** and **Skip rest**. Per-side exercises do left, a 10-second
  switch, then right; the set only counts once the right side is done.
- Sets are saved as you go, so leaving early keeps your progress and the button becomes "Resume workout".
- The screen stays awake while you train (where the browser supports it).

## Import with AI (stage 3)

Exercises > **Import with AI**:

1. **Copy prompt** and paste it into any chatbot. It interviews you (goal, level, equipment, days, injuries) and replies with JSON.
2. Paste the whole reply back. Text around the JSON, code fences, curly quotes and trailing commas are tolerated.
3. Check the preview, then **Add to my library**.

- Import only adds. Exercises you already have (same name, any capitalisation) are kept exactly as they are and reused.
- Your weekly schedule changes only if you tick "Also replace my weekly schedule".
- Invalid input gets a specific message (for example which exercise has bad `sets`); small problems become warnings.
- The format is defined by `src/domain/importPlan.ts`; the prompt in `src/domain/importPrompt.ts` has a test proving its
  own example is accepted, so the two cannot drift apart.

## Reminders (stage 4)

Settings > **Reminders**: press **Turn on here** (the browser asks for permission), then add times per weekday, or use
"Same time on all training days".

- A reminder only fires on a day that has a workout and is not already finished. Rest days and completed days stay quiet.
- If several are due at once you get the latest one. A reminder that is up to 30 minutes late (app was asleep or closed
  and you reopened it) still shows; older ones are dropped.
- Times follow the 4 AM day rollover: a 1 AM reminder belongs to the previous day's workout.
- Tapping the notification opens Setly on the guided session.
- The times sync with your account, but turning reminders on is per device, because notification permission is.
- `upcomingReminders()` in `src/domain/reminders.ts` lists future reminders; the Android app (stage 5) will use it to
  schedule native alarms that work with the app closed.

Web limit: a website can only notify while Setly is open in a tab or installed app. True background push to a closed
browser needs a push server, which is not part of this stage.

## Android app (stage 5)

The Android app is the same web code wrapped with Capacitor (`android/`). Differences inside the app:

- **Reminders are scheduled on the phone** (`LocalNotifications`) for the next 14 days and rebuilt whenever your plan,
  times or progress change, so they arrive with the app closed and a finished day cancels its own reminder. Open the
  app now and then to top the window up. For on-time delivery allow "Alarms & reminders" for Setly in Android Settings.
- **Google sign-in** opens the system browser (Google refuses embedded webviews) and returns through the link
  `app.setly.android://login-callback`.
- Assets ship inside the APK, so there is no service worker there.

Supabase setup for the app: Authentication > URL Configuration > Redirect URLs, add `app.setly.android://login-callback`.

**Easiest: let GitHub build it.** Push to `main` (or Actions > "Build Android APK" > Run workflow), then download
`setly-debug-apk` from the run's Artifacts (a few MB). To include accounts and sync, first add the repository secrets
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Nothing needs installing on your PC.

**Or build locally** (needs JDK 21 and the Android SDK with platform 37; set `ANDROID_HOME`):

```powershell
npm run build:android            # web bundle in native mode + cap sync
cd android
.\gradlew.bat assembleDebug      # APK: android\app\build\outputs\apk\debug\app-debug.apk
```

Copy the APK to your phone and open it (allow "install unknown apps" for your file manager). The Supabase keys are
read from `.env.local` at build time, so create that file before building if you want accounts in the app.
`npm run icons` regenerates the launcher icon, splash screen and PWA icons from `scripts/make-icons.mjs`.

## How-to links and your profile

- Every exercise has a small **How to** pill (Today, guided session, Exercises). It opens a YouTube search for
  "<name> exercise proper form", so there is nothing to host or keep current. In the Android app it opens in a browser sheet.
- **Settings > About you** (all optional): age, gender, height, weight, and notes such as injuries or equipment. It is
  stored in your own account row and never leaves the app on its own. On the AI import screen a checkbox, with the exact
  text shown, decides whether it is added to the prompt you copy. Out-of-range values are dropped and notes are flattened
  so they cannot break the prompt layout.

## Language

Settings > Appearance, language and units switches the whole app between English and Bangla, reminders included.
Translations live in `src/i18n.ts`, keyed by the English text, so a missing entry simply shows English; a test checks
that every Bangla entry keeps its `{placeholders}`. Exercise and workout names are your own data and are not translated,
and the AI prompt stays in English so chatbots reply in the format the importer expects.

Accounts and Google sign-in setup: see [docs/ACCOUNTS-SETUP.md](docs/ACCOUNTS-SETUP.md).

## Known limits

- Sync is last-write-wins per account. Editing on two devices while one is offline keeps only the newer copy.
- Timers run on the wall clock, but a phone that locks its screen may still silence the bell until you unlock it.
- The debug APK is signed with Android's debug key: fine for sideloading, not for the Play Store.
