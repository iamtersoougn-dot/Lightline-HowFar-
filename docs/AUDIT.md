# Lightline audit, 30 November 2026

Scope: the app (React + Capacitor), the Daily Guide agent, the backend (Express + Postgres/Neon, Gemini chat), the Android project and the competition demo. Starting point: commit `ca0e2bd`, all tests passing.

## Found and fixed

| # | Problem | Why it mattered | Fix |
|---|---|---|---|
| 1 | Example data (area status, "48 reports in last hr", fuel prices "19 min ago") looked like real reports, and the Daily Guide learned from it | Misleads users and judges; the Guide's "cheapest fuel" could come from invented prices | Flagged as example data, labelled **Example**, kept out of the Guide and the Today tiles, replaced by live data on sync; example areas show "No reports yet"; your own report turns an example area real (counting only real reports) |
| 2 | Live sync kept example or old bank figures when the server had no reports in the last hour | Old or invented numbers shown as current | Live data always replaces examples; a bank with no recent reports says so and shows "—" for unreported channels; the Guide only uses reported channels |
| 3 | Android automatic backup was on | Saved bank alerts could be copied to the user's Google Drive backup, breaking "never leaves your phone" | `allowBackup="false"`; privacy policy updated |
| 4 | Area status = the single latest report, kept indefinitely | One mistaken or mischievous tap flips an area; yesterday's report shown as current | Recency-weighted vote over 90 minutes; reports older than 12 hours expire to "No recent reports" (server and app) |
| 5 | No daily cap on paid AI calls; per-device chat limit could be dodged by changing a header | Uncapped running costs during judging (to 6 May 2027) | `GUIDE_DAILY_LIMIT` (default 300/day), identical answers reused for 10 minutes, limits by IP only |
| 6 | Judges had no live link; free server sleeps | A judge may meet a blank or slow demo | Installable web version that opens offline, `#demo` link, Vercel config, optional keep-awake check |
| 7 | "Test Charger Sensor" developer button visible to users | Confusing in a real app | Shown only in development and demo mode |
| 8 | Offline report queue unlimited, sent in one request | Memory growth; server only takes 200 per request | Capped at 500 (newest kept), sent in batches of 200 |
| 9 | 2 known vulnerabilities in server packages (body-parser, qs) | Denial-of-service risk | Updated (`npm audit`: 0) |
| 10 | Reading the area list returned the shared built-in list, which "add area" then changed | Hidden bug: built-in data altered at runtime | Every read returns its own copy |

Tests after the audit, all passing: 12 alert formats, the 37-state checks, 41 agent tests (bank advice now also checked against reported channels only) and 16 server tests against real Postgres (3 new: status vote and expiry, AI cost cap and answer reuse, offline queue cap; live sync replacing example data). Browser checks at phone width: the `#demo` link, opening with no network, Example labels, no developer button.

## Recommended next (not done)

1. ~~Split `src/App.tsx` into one file per tab.~~ **Done 1 Dec 2026:** logic in `src/hooks/useLightlineApp.ts`, one file per screen. Checked by photographing 17 screens before and after at a frozen time: identical apart from the animated generator flame.
2. ~~Anonymous device ID for crowd reports.~~ **Done 1 Dec 2026:** each phone's latest report counts once for an area and per bank channel; the server stores only a salted hash (`REPORTER_SALT`). Limit: someone who reinstalls the app or scripts many IDs gets new votes; the per-IP sync limit still applies.
3. ~~Android background refresh.~~ **Done 1 Dec 2026:** the Daily Guide runs in the background about hourly (Capacitor Background Runner on Android WorkManager): fetches area updates (not on low battery), re-plans with the same limits, schedules notifications, and hands what it did back to the app. Tested in Node and inside QuickJS (the engine the plugin uses on Android), plus the app run in Chromium with a simulated Android layer.
   - **Found and fixed while testing:** since 10 Nov the app's notification helper returned the Capacitor plugin from an async function. Capacitor plugins answer to any method name, including `then`, so on a real phone the call failed and **no Daily Guide reminder would ever have been scheduled**. The helpers now return plain objects. Also fixed: "Forget everything" now waits for the background copy to be wiped, so nothing forgotten can come back; the demo week's bank figures were wrongly marked as example data.
4. **Real data partners** for bank network status and DisCo schedules, so new users see live figures from day one.
5. **Hausa, Yoruba and Igbo** for the Guide and the main screens.
6. **Error reporting** that never includes bank alert content.
