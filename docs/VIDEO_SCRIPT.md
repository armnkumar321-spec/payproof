# YouTube video script (about 7 minutes)

Record the screen with QuickTime (File → New Screen Recording) or OBS, with your voice. Upload as **Unlisted**.
Keep the live site open in one tab, the GitHub repo in another, and `docs/RESEARCH.md` in a third.

---

## 1. Intro and problem (0:00 – 1:00)

**Screen:** PayProof home page.

> "Hi, main Aman Kumar hoon, B.Tech CSE AI-ML, MIRAI School of Technology. Ye mera Assignment 8 project hai: **PayProof**.
> Problem simple hai: dukaan pe customer UPI ka 'Payment Successful' screenshot dikhata hai, aur dukaandaar saamaan de deta hai. Par aaj fake payment apps aur editing tools se aise screenshots minutes mein bante hain. Screenshot sirf ek daawa hai, proof nahi."

Mention one real case from `docs/RESEARCH.md` (Muvattupuzha jewellery case, ₹16,000).

## 2. Startup research (1:00 – 2:00)

**Screen:** `docs/RESEARCH.md` on GitHub, Veridox table.

> "Mera inspiration **Veridox** hai, Manchester UK ki startup. 1 December 2026 ko unhone **$6.5 million ka seed round** raise kiya, lead investor NPIF II – PXN Equity Finance. Veridox insurance companies ke liye AI se banaye ya badle gaye photos aur documents pakadta hai. Unke customers insurers, TPAs aur law firms hain, B2B model.
> Maine socha: India mein yahi problem har kirana counter pe hai, bas fake evidence ek UPI screenshot hai."

## 3. Why it needs a solution (2:00 – 2:40)

**Screen:** home page, "Screenshot sirf ek daawa hai" section.

> "UPI har mahine 20 billion se zyada transactions karta hai. Experts kehte hain apna bank check karo, par line mein koi nahi karta. Veridox jaisa forensic tool bade insurers ke paas hai, chhote dukaandaar ke paas nahi."

## 4. Product and features (2:40 – 3:30)

**Screen:** dashboard.

> "PayProof teen kaam karta hai: **padhna, jaanchna, milana**.
> Gemini vision screenshot se amount, UTR, time, UPI ID aur editing ke nishaan nikaalta hai. Mera rule engine 9 checks chalata hai: 12 digit UTR, paisa mere hi UPI ID pe gaya, amount bill se mila, phone ki ghadi payment ke baad ki hai, aur UTR pehle use nahi hua. Aakhir mein bank SMS se milaan hota hai, aur VERIFIED sirf tabhi milta hai."

## 5. Live demo (3:30 – 5:30)

**Screen:** live site. Do these in order (use a fresh account so the history is empty):

1. Sign up (shop name + UPI ID). Show the dashboard.
2. Click sample **Asli** → **Screenshot check karo**. Show the receipt, the checks and the risk score.
   Click **Sample SMS bharo** → **Bank SMS se milao** → stamp becomes **VERIFIED**.
3. Go back, sample **Amount edited** → check. Point out:
   - Gemini found the different font / patch behind the amount
   - **UTR pehle use hua** fails, because this UTR was already used
   Then match the sample SMS: "Bank mein ₹1,250 aaye, screenshot ₹12,500 bolta hai. Amount edit kiya gaya hai." → **NOT RECEIVED**.
4. Sample **Fake app** → check. Point out: look-alike UPI ID (`sharmastores`), 10-digit UTR, phone clock 09:15 but payment 10:05 → **LIKELY FAKE**.
5. Open **History**: all three with their verdicts.
6. (Optional) Upload one of your own real UPI screenshots.

## 6. AI and tech stack (5:30 – 6:30)

**Screen:** GitHub README (architecture), then `lib/rules.js` and `lib/prompts.js` briefly.

> "Stack: Next.js 16 frontend aur API routes, PostgreSQL on Neon, JWT login with bcrypt, Gemini API, Vercel pe deploy.
> Gemini ko main JSON schema deta hoon, toh woh typed fields return karta hai. Uske output ko main normalize karta hoon. AI sirf hint deta hai, max 35 points; faisla rules aur bank SMS karte hain. Screenshot kabhi save nahi hota.
> Open-source reference: sherloq, ek GPL-3.0 image-forensics toolkit; usse editing ke signs samjhe, code copy nahi kiya. 17 unit tests hain rules aur SMS matcher ke."

## 7. Future scope and close (6:30 – 7:15)

> "Aage: pixel-level forensics jaise ELA heatmap, PaddleOCR offline fallback, bank statement / Account Aggregator se auto-matching, WhatsApp bot, aur Hindi UI. Business model: individuals ke liye free, dukaan ke liye ₹99 mahina, marketplaces ke liye per-check API.
> Live link, GitHub aur mera portfolio amankr.online description mein hai. Thank you!"

**Description box:** live link, GitHub repo, amankr.online.
