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

## Known limits

- Sync is last-write-wins per account. Editing on two devices while one is offline keeps only the newer copy.
- The PWA icon is an SVG; add 192/512 px PNGs before relying on "Install app" in every browser.
- Timers run on the wall clock, but a phone that locks its screen may still silence the bell until you unlock it.
- The Android APK comes in stage 5.
