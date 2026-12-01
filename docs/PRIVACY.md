# Lightline Privacy Policy

**Status: draft for legal review.** Fill in the bracketed items and have your lawyer check this against the Nigeria Data Protection Act 2023 (NDPA) and the NDPC's General Application and Implementation Directive before publishing.

- **Who we are:** [Company name, e.g. Centralpillar Technologies Ltd, once registered], operator of the Lightline app ("we").
- **Contact for privacy questions and requests:** [privacy email address]
- **Last updated:** [date of publication]

## The short version

- Lightline works on your phone first. Its Daily Guide learns your patterns **on your phone**.
- **Your bank alerts and spending never leave your phone** unless you switch on "Include money totals", and even then only totals are sent, never the alert text, names or account digits.
- The reports you choose to share with your community (light on/off, bank network problems, fuel prices and fares) are sent to our server so neighbours can see them. They are not linked to your name.
- You can delete what the Daily Guide has learned at any time ("Forget everything").

## 1. What stays on your phone

| Data | What it is used for | Leaves your phone? |
|---|---|---|
| Bank and fintech alerts you paste into Money | Sorting spending (POS, fuel, urgent 2k…), daily and weekly totals, budget warnings | **No.** Balances are removed and account numbers cut to the last 2 digits when you paste. |
| The Daily Guide's memory (your light reports, generator runs and refuels, prices you saw, your bank reports, for up to 90 days) | Learning your routines and making predictions and reminders | **No.** |
| Your Guide settings (reminder frequency, quiet hours, budget, language) | How the Guide behaves | **No.** |
| Generator details (tank size, burn rate, fuel price), chores | Fuel calculations and power-triggered chores | **No.** |

All of this is stored in the app's private storage on your device. Android's automatic cloud backup is switched off for Lightline, so it is not copied to your Google Drive backup either. Uninstalling the app or using "Forget everything" (Guide) and "Delete all alerts" (Money) removes it.

## 2. What is sent to our server, and why

**Community reports (when you tap them):** light status for an area ("Up NEPA", "They took light", low voltage), bank and POS network outcomes (instant, delayed, failed), fuel, gas and fare prices with location names you type, and areas you add. These are shared so that people in your area get live information. They include the area and state, the time, and what you reported. They do **not** include your name, phone number, bank alerts or account details.

**Smarter chat answers (off by default):** if you switch on "Smarter chat answers (online)", questions you ask the Daily Guide are sent to our server together with a short summary of figures the app already shows you (light pattern, generator fuel, fuel prices, public bank network status). Questions about your spending, "your bank" and the morning brief are answered on your phone and not sent, unless you also switch on "Include money totals". With that switch on, only totals are added (for example "spent today", "urgent 2k transfers this week", your weekly budget and which bank most of your alerts come from).

**Where it is stored:** community reports are stored in a Postgres database run by Neon, in its AWS Europe Central (Frankfurt, Germany) region, and handled by our server on Render, also in Frankfurt. This is a transfer outside Nigeria; see section 4.

**Anonymous phone ID:** the first time you send a community report, the app makes a random ID for your phone. It is sent with your community reports (never with bank alerts, which stay on your phone) so that repeated taps from one phone count as one vote. It contains nothing about you, and our server stores only a scrambled form of it that can't be turned back into the ID. Reinstalling the app creates a new one.

**Technical data:** our server sees your device's IP address when the app connects. We use it only to protect the service (for example, limiting how many chat questions one device can send in 10 minutes) and do not store it with your reports.

## 3. AI processing and transfer outside Nigeria

When smarter chat answers are on, our server sends the question and the summary described above to **Google (Gemini API)**, an AI provider based in the United States, to word the reply. [If you switch the server to Anthropic (Claude), name Anthropic here instead.] The app checks every number in the reply against the figures it sent; if the AI gives a number that was not in your figures, the app shows its own on-phone answer instead.

[Confirm and state here: Google's data retention and use terms for the Gemini API plan you use. Under Google's terms, prompts sent with an unpaid (free-tier) key may be used to improve Google's products; with a paid (billing-enabled) key they are not. Use a paid key before launch. Also state the NDPA basis for this cross-border transfer: because the feature is off by default and needs your explicit opt-in, consent is the intended basis.]

## 4. Legal basis (NDPA 2023)

- **On-device processing:** you run it on your own phone; we do not receive the data.
- **Community reports:** [legitimate interest in providing a crowd-sourced public information service / consent when you tap to report; confirm with counsel]. Storage in Germany (EU) is a cross-border transfer under the NDPA; [state the basis, e.g. adequacy of the EU's data protection regime or consent].
- **Smarter chat answers and money totals:** your consent, given by switching each one on. You can withdraw it at any time by switching it off.

## 5. How long we keep data

- Community reports: [e.g. 12 months, then deleted or kept only as anonymous totals].
- Chat questions and summaries: [not stored after the reply is sent / stored for N days for abuse prevention; choose one].
- On your phone: the Guide keeps at most 90 days and 2,000 events; older items are removed automatically.

## 6. Your rights

Under the NDPA you can ask to access, correct or delete personal data we hold about you, object to or restrict processing, withdraw consent, and complain to the Nigeria Data Protection Commission (NDPC). Contact [privacy email address]. Most Lightline data is on your phone and under your direct control in the app's settings.

## 7. Notifications

If you allow notifications, the Daily Guide schedules reminders on your phone. You choose how many (Off, Few: up to 3 a day, Normal: up to 5 a day) and set quiet hours. Reminders are created on your phone, not sent from our server.


**Background reminders (Android):** so reminders stay up to date when Lightline is closed, the app keeps a working copy of the Daily Guide's data in the app's private storage on your phone, for a background task Android runs about once an hour. That copy holds your light, generator and price history, your settings, and from your bank alerts only the amount, category, date and bank name (no alert text, names or account digits). The background task's only network request is the same public area update the app makes (light status, bank network and prices for your state). "Forget everything" wipes the background copy too.
## 8. Children

Lightline is not intended for anyone under 18. [Confirm with counsel.]

## 9. Security

The app talks to our server over HTTPS. Database writes go only through our server, not directly from phones. Bank alert data is never uploaded. The database is reachable only by our server over an encrypted connection. [Add: who on the team can access it, and the breach notification commitment (72 hours to NDPC under the NDPA).]

## 10. Changes

We will show a notice in the app before any change that sends more data off your phone.
