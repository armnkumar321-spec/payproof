# PayProof

**PayProof checks a UPI payment screenshot before a shopkeeper hands over goods.**
Gemini vision reads the screenshot, a rule engine runs 9 fraud checks, and the payment is matched against the shop's own bank SMS. A payment is marked **Verified** only when the money has really arrived.

- **Live app:** https://payproof-topaz.vercel.app
- **Demo video:** https://www.youtube.com/playlist?list=PLXHEFVr0nY2E
- **Developer:** Aman Kumar · [amankr.online](https://amankr.online) · [GitHub](https://github.com/armnkumar321-spec)

> Built for *Assignment 8: AI-Powered Startup Replication Challenge*. Inspired by **Veridox** (UK), which raised a $6.5M seed round on 1 December 2026.
> AI coding tools were used while building, as the assignment allows; the code was reviewed, tested and is explained in [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

---

## 1. Product overview

A customer pays (or pretends to pay) by UPI and shows a "Payment Successful" screen. The shopkeeper has a few seconds to decide. PayProof gives that decision a second opinion:

1. **Read**: upload, drop or paste the screenshot. Gemini vision extracts the amount, UTR (12-digit UPI reference), date and time, payer and payee UPI IDs, the phone's status-bar clock, and any visible signs of editing.
2. **Check**: a deterministic rule engine runs 9 checks and gives a 0–100 risk score and a verdict.
3. **Match**: the shopkeeper pastes the credit SMS from their bank. Only a credit with the same UTR and amount earns the **VERIFIED** stamp.

Every check is saved to the shop's history (without the image), so the same screenshot shown twice is caught instantly.

## 2. Problem statement

UPI is how India pays at the counter, and a screenshot is easy to fake:

- Fake payment apps and image editors produce "Payment Successful" screens with amounts, timestamps and reference numbers that look real.
- A shopkeeper in a rush hands over goods after a glance at the customer's phone. A screenshot shows that someone *claims* to have paid, not that money reached the account.
- Reported cases range from groceries to jewellery. See [docs/RESEARCH.md](docs/RESEARCH.md) for sources and numbers.

**Target users:** kirana and retail shopkeepers, small online sellers, freelancers and delivery riders who accept UPI from strangers.

## 3. Startup inspiration and funding reference

| | |
|---|---|
| **Startup** | Veridox (Manchester, UK). Founder and CEO: Dan Sandler |
| **What it does** | AI that checks images and documents submitted with insurance claims for manipulation, including AI-generated fakes, so fraud teams can prioritise risky cases |
| **Funding** | **$6.5M seed, announced 1 December 2026**, led by NPIF II – PXN Equity Finance (PXN Ventures). Total funding $7.8M |
| **Target audience** | Insurers' claims and fraud teams, TPAs and law firms |
| **Business model** | B2B software sold to insurers (pricing not public) |
| **Sources** | [Tech.eu](https://tech.eu/2026/12/01/veridox-raises-65m-to-scale-ai-powered-fraud-prevention-and-expand-across-canada-and-europe/) · [The Next Web](https://thenextweb.com/news/veridox-6-5m-seed-ai-insurance-fraud) · [Unite.AI](https://unite.ai/veridox-raises-6-5m-seed-to-build-ai-fraud-investigation-workspace) |

**What PayProof takes from Veridox, and what is different:** Veridox brings forensic AI to insurance claims. PayProof brings the same idea to India's UPI counter, where the fake evidence is a payment screenshot. The key difference is the last step: PayProof never trusts the image alone. It reconciles the claim with the merchant's own bank messages, so the final verdict rests on the money, not on pixels.

## 4. Open-source references and licenses

| Repository | License | How it was used |
|---|---|---|
| [GuidoBartoli/sherloq](https://github.com/GuidoBartoli/sherloq): image-forensics toolkit (error level analysis, metadata, noise, and more) | GPL-3.0 | Studied to choose which visual signs of editing to look for (font and baseline changes, patches with a different background or compression). **No code copied.** |
| [PaddlePaddle/PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR): multilingual OCR | Apache-2.0 | Reviewed as the OCR option. The MVP uses Gemini vision instead; PaddleOCR is the planned offline fallback (see Future scope). |

PayProof's own code is written from scratch and released under the **MIT License** ([LICENSE](LICENSE)).

## 5. Features and screenshots

| Feature | Details |
|---|---|
| 🔐 Accounts | Sign up with shop name and the UPI ID that payments should reach. Passwords hashed with bcrypt, session in an httpOnly JWT cookie |
| 🧠 AI screenshot reading | Gemini vision returns structured JSON: amount, UTR, app transaction ID, date-time, payer/payee, status-bar clock, editing signs with severity |
| 🧮 9 fraud checks | Receipt or not · status · UTR is 12 digits · paid to *your* UPI ID · amount equals the bill · time not in the future or stale · **phone clock not earlier than the payment** · **UTR not used before** · AI editing signs |
| 📊 Risk score + verdict | 0–100 score with each check's points shown; verdicts: Verified, Not received, Likely fake, Suspicious, Unverified |
| 🏦 Bank SMS matching | Paste one or more bank SMS. Rules parse amount (not balance), credit/debit, UTR and date; Gemini handles unusual text. One payment can only verify one sale |
| 🗂️ History | Ledger of all checks with verdicts; a reused UTR is flagged |
| 🧪 Samples | Three fictional "DemoPay" screenshots (genuine, amount edited, fake app) and matching sample SMS, so anyone can try it |
| 🛡️ Privacy | The screenshot is never stored; only the extracted fields are saved. Only amount, UTR and date are kept from SMS |

| Home | New check |
|---|---|
| ![Home](docs/screenshots/home.png) | ![New check](docs/screenshots/dashboard.png) |

| Verified after bank SMS | Edited amount caught |
|---|---|
| ![Verified](docs/screenshots/verified.png) | ![Not received](docs/screenshots/edited.png) |

![History](docs/screenshots/history.png)

*Screenshots from a local run with the built-in sample screenshots.*

## 6. Technology stack

| Layer | Technology |
|---|---|
| Frontend | **Next.js 16** (App Router), React 19, hand-written CSS, Bricolage Grotesque + IBM Plex Mono |
| Backend | Next.js API route handlers (Node.js serverless functions on Vercel) |
| Database | **PostgreSQL**: Neon serverless Postgres in production (`pg` driver); embedded PGlite for local runs. Tables are created automatically |
| Auth | bcryptjs + JSON Web Token in an httpOnly cookie |
| AI | **Google Gemini API** (vision + JSON schema output), default model `gemini-3.5-flash-lite` with automatic fallback |
| Tests | Node's built-in test runner (`npm test`), 17 tests for the rule engine and SMS matcher |
| Deployment | Vercel (app) + Neon via Vercel Storage (database) |

### Architecture

```
Browser (React)
  │  upload / drop / paste screenshot  →  resized in the browser if large
  ▼
POST /api/checks ─────────────► Gemini API (vision, JSON schema)
  │                                  └─ fields + editing signs
  ├─ normalizeExtraction()  (lib/extraction.js)
  ├─ duplicate UTR lookup    (Postgres)
  ├─ runChecks()             (lib/rules.js: 9 checks → risk score → verdict)
  └─ INSERT checks (no image) ─► Postgres
  ▼
/checks/[id]  verdict stamp, receipt, checks, AI notes
  │  paste bank SMS
  ▼
POST /api/checks/[id]/reconcile
  ├─ parseSmsBatch()  regex rules  (lib/sms.js)   ── unusual text → Gemini
  ├─ matchPayment()   same UTR + amount = credit found
  └─ UPDATE verdict → VERIFIED or NOT RECEIVED
```

## 7. AI implementation details

**Screenshot reading (Gemini vision).** `lib/analyze.js` sends the image as `inlineData` with a system instruction and a prompt that includes the current Indian date and time, so "Today, 10:42 am" becomes a real timestamp. `generationConfig` sets `responseMimeType: application/json` and a `responseSchema` (`lib/prompts.js`), so the model must return typed fields. The prompt tells the model to use `null` instead of guessing and to report editing signs only when it actually sees them, each with a severity and location.

**Making AI output safe to use.** `lib/extraction.js` normalizes the response: amounts become numbers, UPI IDs are lower-cased, a letter-based app ID wrongly placed in `utr` is moved to `appTxnId`, invalid dates are dropped. `lib/gemini.js` falls back to another model if one is unavailable, drops a setting the model rejects, and turns API errors (bad key, rate limit, timeout) into clear messages.

**AI suggests, rules decide.** Gemini's editing signs add at most 35 risk points and can never produce "Verified" on their own. Verdicts come from `lib/rules.js`:

| Check | Fails when | Points |
|---|---|---|
| Payment receipt | Image is not a payment screen | 60 (critical) |
| Status | Pending / failed / reversed | 40 (critical) |
| UTR format | Not 12 digits | 30 (critical) |
| Payee | Money went to a different UPI ID (masked IDs supported) | 45 (critical) |
| Amount | Differs from the bill | 40 (critical) |
| Time | In the future (fail) / older than 30 min or 1 day (warn) | 40 / 8–20 |
| Clock | Status-bar clock is earlier than the payment time | 35 (critical) |
| Duplicate | Same UTR already checked by this shop | 50 (critical) |
| AI editing signs | Gemini saw signs (high 20, medium 8, low 3) | up to 35 |

Any critical failure or a score of 60+ → **Likely fake**; 25+ → **Suspicious**; otherwise **Unverified** (looks fine, confirm with the bank).

**Reconciliation.** `lib/sms.js` parses bank SMS with rules: it skips "Avl Bal" amounts, finds credit vs debit by the first keyword, and reads labelled or bare 12-digit UTRs. If no amount is found, Gemini parses the text into transactions. A credit with the same UTR and amount verifies the payment; the same UTR with a different amount proves the amount was edited. A UTR whose money already verified another check cannot verify a second sale.

## 8. Installation (local)

Requirements: Node.js 20.9+ and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). **No database setup is needed locally:** without `DATABASE_URL`, the app runs an embedded Postgres ([PGlite](https://github.com/electric-sql/pglite), Apache-2.0) and saves it in `.pglite/`.

```bash
git clone https://github.com/armnkumar321-spec/payproof.git
cd payproof
npm install
echo "GEMINI_API_KEY=your-key-here" > .env.local
npm run dev                    # http://localhost:3000
npm test                       # 17 unit tests
```

Tables are created automatically on the first request. `GET /api/health` shows whether the database and the Gemini key are connected (it never shows secret values). To use a hosted Postgres locally instead, add `DATABASE_URL` to `.env.local`.

### Deploy on Vercel

1. Import the GitHub repo in Vercel (framework: Next.js).
2. **Storage → Create Database → Neon (Postgres)** and connect it to the project. Vercel adds `DATABASE_URL` automatically.
3. **Settings → Environment Variables:** add `GEMINI_API_KEY`. Optional: `GEMINI_MODEL`, `JWT_SECRET`.
4. Redeploy and open `/api/health`.

## 9. Live deployment

- App: https://payproof-topaz.vercel.app
- Health check: https://payproof-topaz.vercel.app/api/health
- Portfolio: [amankr.online](https://amankr.online)

## 10. Future scope

- **Pixel forensics:** error level analysis and metadata checks (ideas from sherloq) with a heatmap over suspect regions.
- **Offline OCR fallback** with PaddleOCR when the AI API is slow or unavailable.
- **Bank statement CSV import** and Account Aggregator–based matching, so no SMS copy-paste is needed.
- **WhatsApp bot and Android share target:** share a screenshot straight from the chat.
- **Hindi and regional-language UI**, voice result for busy counters.
- **Evaluation set:** 100+ labelled real and edited screenshots to publish precision and recall.
- **Business model:** free for individuals; ₹99/month for shops (history, staff logins); per-check API for marketplaces and rental platforms.

---

More: [Research](docs/RESEARCH.md) · [How it works (Hinglish)](docs/HOW_IT_WORKS.md) · [Video script](docs/VIDEO_SCRIPT.md)
