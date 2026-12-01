# Deploy, build the APK, record the demo

About 1 to 1.5 hours in total. Do the steps in order; each one ends with a check.

## 1. Database on Neon (10 min)

1. Go to **neon.com** and sign in (Continue with GitHub works).
2. Create a project named `lightline`. Region: **AWS Europe Central (Frankfurt)**.
3. Click **Connect** and copy the connection string. It starts with `postgresql://` and contains `neon.tech`. Paste it exactly as copied; the server handles the rest.

You don't need to run any SQL. The server creates the tables, the 37 states and the seed areas the first time it starts.

## 2. Backend on Render (15 min)

1. Go to **render.com**, then **New → Blueprint**, and pick the GitHub repo `lightline-howfar-`. Render reads `render.yaml` and proposes a free web service called `lightline-api` (Frankfurt).
2. When it asks for the secret values:
   - `DATABASE_URL`: the Neon string from step 1
   - `GEMINI_API_KEY`: your Gemini key
   - `GUIDE_MODEL`: leave empty for now
3. Click **Apply** and wait until the service shows **Live**.
4. **Check:** open `https://lightline-api.onrender.com/health` (use the URL Render shows). You should see `"database":"connected"` and `"chat":"gemini"`.

Free Render services sleep after 15 minutes without traffic, and the first request then takes up to a minute. Before recording, open the `/health` URL once to wake the server.

## 3. Check the Gemini key (5 min, on your computer)

```bash
npm install
GEMINI_API_KEY=your-key npm run check:ai
```

(On Windows PowerShell: `$env:GEMINI_API_KEY="your-key"; npm run check:ai`)

- **OK:** it prints a reply in Pidgin. Nothing more to do.
- **"Failed: HTTP 404"**: the default model name isn't available to your key. The script lists the Flash models your key *can* use. Copy one (a "flash-lite" model is cheapest) into `GUIDE_MODEL` in Render → Environment, then save and redeploy.

## 4. Build the debug APK (20–30 min the first time)

You need Android Studio (which you have) and Node 20+.

```bash
git pull
npm install
```

Create a file named `.env` in the project folder with one line, using your Render URL:

```
VITE_API_BASE_URL=https://lightline-api.onrender.com
```

Then:

```bash
npm run android:sync     # builds the app and copies it into the Android project
npm run android:open     # opens Android Studio
```

In Android Studio:
1. Wait for **Gradle sync** to finish (bottom status bar; the first time it downloads a lot).
2. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
3. When it finishes, click **locate** in the popup. The file is `android/app/build/outputs/apk/debug/app-debug.apk`.
4. Copy it to the phone (USB, WhatsApp to yourself, or Google Drive) and open it. Allow "install unknown apps" for that source when asked.

Or, with the phone plugged in by USB and USB debugging on, press the green ▶ Run button to install straight to the phone.

**Check:** open Lightline, choose your state, tap the sync button (top right). No error toast means the phone is talking to Render and Neon.

**Check background reminders:** open the Daily Guide's settings (the sliders icon on the Guide card). You should see **Background reminders**. Tap **Check now**: a "Background check done" message means the background Guide works on this phone. After that, Android runs it by itself about every hour, even with Lightline closed; the line shows when it last ran. If it never updates on a Tecno, Infinix or itel phone, set Lightline's battery setting to **No restrictions** (step 5).

Whenever you change code: `npm run android:sync`, then build again.

## 4b. Live link for the judges (15 min)

Judges need a link that works until 6 May 2027. The web version is free on Vercel, installs like an app, and opens even with no network.

1. Go to **vercel.com** → **Continue with GitHub** → **Add New → Project** → import `lightline-howfar-`. Vercel detects the settings from `vercel.json`.
2. Under **Environment Variables** add `VITE_API_BASE_URL` = your Render URL (e.g. `https://lightline-api.onrender.com`). Click **Deploy**.
3. **The link to give judges** is your Vercel address with `#demo` at the end, e.g. `https://lightline-howfar.vercel.app/#demo`. It opens straight into the demo week. No account or password is needed; write "No login needed: the link opens the demo week. Tap the times at the top." where the form asks for test credentials.
4. **Keep costs capped:** `GUIDE_DAILY_LIMIT` (300 a day by default, set in Render) stops paid AI calls for the day; chat then answers on the phone. Also set a budget alert in Google AI Studio / Google Cloud billing for the Gemini key.
5. **Keep the server awake (optional):** in GitHub → repo **Settings → Secrets and variables → Actions → Variables**, add `LIGHTLINE_API_URL` = your Render URL. A free scheduled check then pings it every 10 minutes. GitHub pauses this after 60 days with no commits, so push any small change once a month during judging, or use a free monitor such as UptimeRobot (Continue with Google) on `/health` instead.

## 5. Phone settings before recording (5 min)

- Allow notifications when Lightline asks (first reminder) or in Android **Settings → Apps → Lightline → Notifications**.
- Tecno, Infinix and itel phones close background apps aggressively. Set **Settings → Apps → Lightline → Battery → No restrictions** (the wording varies: "Allow background activity", or remove it from "Auto-manage").
- On Android 14, also allow **Alarms & reminders** for Lightline, so the reminders arrive on time.
- Turn on **Do Not Disturb exceptions** if you record at night, or simply record in the day: demo mode lets you pick the time.
- For smarter answers on camera: **Daily Guide settings → Smarter chat answers (online)** on. Leave "Include money totals" off to show the privacy point.

## 6. Demo video (Championship rules: at most 2 minutes, English, 1080p, your face in a small webcam box in the corner)

**How to record:** open the judges' link (`…/#demo`) in Chrome on a laptop, with the window narrowed to phone width (or DevTools → phone view). Record with Loom or OBS so your webcam sits in a corner box. Add one 5-second clip from your phone showing a real Lightline notification arriving (step 5). Speak English; the app can show Pidgin on screen. The bar on screen says "Demo week (simulated data)", which covers the rule that sample data must be labelled.

Follows the Submission Guide storyboard (about 280 spoken words):

| Time | Storyboard | Tap | Show and say |
|---|---|---|---|
| 0:00–0:22 | The user and the problem | (Today tab) | "Every Nigerian does sums all day: when will light come, will my gen fuel last, is my bank's app working, how much did POS charges cost me? Lightline does those sums for you, in all 36 states and the FCT." |
| 0:22–0:46 | The agent at work | **6:00am**, then **12:30pm** | The morning brief opens by itself: light likely off 7–11pm (6 of the last 7 days), gen fuel lasts about 2 days. At 12:30 a reminder: "Zenith app failing, use POS". Point at the **Why** line. |
| 0:46–1:16 | How it works | **Ask Guide**, then **6:15pm** | Ask *How much fuel I go need this week?* It answers with litres and ₦ and the reason. "It watches, learns your pattern on the phone, decides, and acts: here it planned 'charge your phone before 7pm' on its own. It sends at most 3 or 5 reminders a day, never in quiet hours, and goes quiet if you tap Not useful twice." Tap **Not useful** on one card. |
| 1:16–1:40 | Evidence: one failure and its fix, test numbers | (phone clip, then Settings) | "In testing we found reminders never reached Android phones: a wiring fault between the app and the phone. We fixed it and added a simulated-phone test so it can't come back. Now 41 agent tests, 18 server tests and 10 background tests pass." Show the real notification on the phone. |
| 1:40–1:52 | Why it wins | Settings | "Your bank alerts never leave your phone. It works offline, on cheap Android phones, and it answers even with no data." Show **Forget everything**. |
| 1:52–2:00 | Next steps and the try-it link | (end card) | "Next: a field test in three states. Try it now, no login: [your Vercel link]#demo." |

Tip: turn on airplane mode for one chat question to show it still answers ("Answered on this phone").
