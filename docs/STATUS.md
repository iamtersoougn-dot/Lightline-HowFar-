# Lightline status and launch checklist

_Last updated: 4 Dec 2026 (live link up)_

## Where it stands

| Area | Status |
|---|---|
| App (React + Capacitor): Today, Bank/POS, Chores, Fuel & Fare, Money | ✅ Working prototype, all 36 states + FCT |
| Offline outbox + sync (Express + Postgres on **Neon**) | ✅ Built; 13 server tests incl. real Postgres; ⬜ not deployed (Render blueprint ready) |
| Bank alert parser (11 banks/fintechs) | ✅ 12 formats tested |
| **Daily Guide agent** (learn, predict, brief, nudges, chat, explanations) | ✅ Built, 41 tests |
| Online chat endpoint (Gemini by default, Claude optional; grounded) | ✅ Built; ⬜ needs `GEMINI_API_KEY` on Render; check with `npm run check:ai` |
| Demo week for the video | ✅ Built (Settings → Daily Guide → Demo week, or any link ending in `#demo`) |
| Background reminders on Android (hourly, works with the app closed) | ✅ Built and tested (Node, QuickJS, simulated Android); ⬜ check on a real phone with **Check now** (`docs/DEPLOY.md` step 4) |
| Web version for judges (installable, works offline) | ✅ Built; ⬜ deploy on Vercel (`docs/DEPLOY.md` step 4b) |
| Privacy policy | 🟨 Draft in `docs/PRIVACY.md`; needs company details and legal review |
| Android APK | 🟨 Android project in `android/`; build in Android Studio (`docs/DEPLOY.md` step 4) |
| GitHub repo | ✅ `iamtersoougn-dot/lightline-howfar-` (public) |

## Dubai Create AI Agents Championship (Best Personal AI Agent)

Entering more than one category is allowed (confirmed). TripWatch is in Best Societal, OmniAssist in Best Business, Lightline in Best Personal. Each needs its own "Submit Again" registration.

**Dates:** portal opens 4 Dec 2026 · deadline 4 Jan 2027 (aim for 30 Dec) · semi-finalists end of Jan · semi-final pitches March · Grand Finale 6 May 2027, Dubai.

**Judging:** real value and problem validation 20% · technical execution 20% · business viability 20% · trust, safety and human oversight 15% · innovation 15% · pitch 10%. Rules: never present estimates as measured, show one failure and its fix, label all sample data.

**The four things to submit**
- [x] **1. Working agent:** live since 4 Dec 2026 at **https://lightline-how-far.vercel.app/#demo** (no login needed; opens the labelled demo week). Server: https://lightline-api.onrender.com (Render free, Frankfurt) with Neon Postgres (Frankfurt) and Gemini chat, checked end to end ("Worded by AI from your figures"). Keep both running until 6 May 2027.
- [ ] **2. Pitch deck:** cover + 12 slides + closing: concept and agent, problem and solution, customers and market (TAM/SAM/SOM), how the agent works (with the demo video), architecture and safety, performance numbers, user validation, competition, revenue model, go-to-market, roadmap, founder's story.
- [x] **3. Demo video:** done 8 Dec 2026, `Lightline-demo-2min.mp4` (1:42, 1080p, face box bottom-left; screen recorded from the live link, voice recorded on phone, joined).
- [ ] **4. Pitch video:** at most 6 min: the demo plus 4 min presenting the deck, face visible throughout; unlisted YouTube, Vimeo or Canva link.
- [ ] **Portal:** AI Agent Business Canvas answers (each marked Guess / Explained / Demonstrated / Validated).

**Done**
- [x] Agent loop Observe → Learn → Decide → Act → Explain, with an explanation on every suggestion
- [x] Personal: learns each user's area, gen use, bank, spending; plans reminders ahead
- [x] Accessibility: Pidgin + English, voice where supported, offline, low-end phones
- [x] Human control: reminder limit, quiet hours, Not useful, Forget everything, AI chat off by default
- [x] Demo week, labelled "simulated data" on screen
- [x] Failure and fix for the video: reminders never reached Android; fixed and covered by a simulated-phone test
- [x] Second failure and fix, found on the live server (4 Dec): online chat silently fell back to the phone at 12:30pm in the demo, because the app's summary of suggestions was longer than the server accepts. Fixed, and a new test sends the app's real request through the server's checks at every demo moment (fails on the old code at 12:30pm).
- [x] Running costs capped (`GUIDE_DAILY_LIMIT`, repeat answers reused)

**Gaps that cost marks**
- [ ] **User validation (20%):** nothing yet. At minimum 3–5 "tell me about the last time light went…" conversations, quoted in the deck; better, a one-week field test with 5–10 users in 2–3 states.
- [ ] **Business viability (20%):** pick a revenue model and price hypothesis for the Canvas.
- [ ] **Performance numbers:** measure on the deployed app (chat reply time, cost per chat, app size, works offline) rather than estimate.

## Before a public launch (Play Store)

**Must do**
- [ ] Register the company and fill in `docs/PRIVACY.md`; legal review against NDPA 2023 (cross-border transfer for AI chat, retention periods)
- [ ] Host the privacy policy at a public URL and link it in the app's settings and in the Play Store listing
- [ ] Play Store Data safety form: on-device bank data; community reports (area, time, status) collected; optional AI chat
- [ ] Remove `cleartext: true` from `capacitor.config.ts` for release builds (Render is HTTPS)
- [ ] Gemini: turn on billing for the key before real users, so prompts fall under Google's paid-service terms (free-tier prompts may be used by Google to improve its products)
- [ ] Render paid plan (about $7/month) when real users arrive, so the first request isn't slow after the server sleeps
- [x] Rate-limit `/api/v1/sync-outbox` per device (60 syncs / 10 min) and validate every report
- [x] One stray report can't flip an area's status (recency-weighted vote; reports older than 12 h expire)
- [x] One phone, one vote: anonymous phone ID, stored only in scrambled form
- [ ] Stronger abuse checks if needed later (e.g. Play Integrity), since reinstalling gives a new ID
- [ ] Android 13+ notification permission prompt flow tested; exact-alarm behaviour on Tecno/Infinix (aggressive battery savers can delay notifications; add a "keep Lightline unrestricted" tip)
- [x] Example data labelled "Example" and kept out of the Daily Guide; live data replaces it
- [ ] Check current DisCo tariffs and per-state DisCo mapping
- [ ] Notification icon (`res/drawable/ic_stat_*`) and app icon

**Should do**
- [ ] Android share target, so users can share a bank alert straight into Lightline (closest legal route to automatic tracking, since Play limits SMS reading)
- [ ] Background refresh (WorkManager) so predictions update even if the app isn't opened for days
- [ ] Translations of the Guide into Hausa, Yoruba and Igbo; Tiv as a later option
- [ ] Lazy-load demo mode and chat to trim the first download further
- [ ] Crash reporting that never includes bank alert content

## Known limits (honest list)

- Predictions need about 5 days of light reports for an area; until then the Guide says it is still learning.
- Voice input depends on the phone's speech service; many Android WebViews don't offer it, so the mic button hides itself there.
- The generator forecast relies on users tapping Start/Stop; runs not logged are not counted.
- Notifications are scheduled when the app is opened; without background refresh, a phone left closed for days gets stale reminders (they expire, so none are wrong, but some are missed).
