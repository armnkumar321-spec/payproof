# PayProof kaise kaam karta hai (viva ke liye notes)

Ye note Hinglish mein hai, taaki sir code ke baare mein kuch bhi poochein toh jawab de sako.

## Ek line mein

Customer ka UPI screenshot → **Gemini** usse padhta hai (amount, UTR, time, UPI ID, editing ke nishaan) → mera **rule engine** 9 checks chala ke risk score aur verdict deta hai → dukaandaar apna **bank SMS** paste karta hai → same UTR aur amount mila tabhi **VERIFIED**.

## Request ka safar (flow)

1. **Browser** (`components/Checker.js`): screenshot upload, drag-drop ya Ctrl+V. Badi image ko browser hi chhota karke JPEG banata hai, taaki 4.5 MB ki Vercel limit cross na ho. Phir `POST /api/checks` ko image (base64) + bill amount + UPI ID bhejta hai.
2. **API** (`app/api/checks/route.js`): pehle login check (`withUser`), phir input validate.
3. **Gemini** (`lib/analyze.js` → `lib/gemini.js`): image `inlineData` mein jaati hai. Prompt mein aaj ki date-time (IST) bhi jaati hai, taaki "Today 10:42 am" ko asli date mein badla ja sake. `responseSchema` ki wajah se Gemini ko fixed JSON format mein jawab dena padta hai.
4. **Saaf karna** (`lib/extraction.js`): "₹1,250.00" → 1250, UPI ID lowercase, letter wala ID agar galti se `utr` mein aaya toh `appTxnId` mein shift.
5. **Duplicate check**: database mein dekhta hai ki ye UTR is dukaan pe pehle aaya tha ya nahi.
6. **Rule engine** (`lib/rules.js`): 9 checks → points → risk score (max 100) → verdict.
7. **Save**: `checks` table mein result jaata hai. **Image save nahi hoti** (privacy).
8. **Result page** (`app/checks/[id]/page.js`): stamp, receipt, har check ka reason.
9. **Bank SMS** (`app/api/checks/[id]/reconcile/route.js` → `lib/sms.js`): regex se amount (balance chhod ke), credit/debit, UTR aur date nikaalta hai. Agar regex ko amount hi na mile, tab Gemini se parse karwata hai. Same UTR + same amount = VERIFIED.

## 9 checks aur kyun

| Check | Kyun |
|---|---|
| Receipt hai ya nahi | Koi bhi random photo pe faisla na ho |
| Status Successful | Pending/Failed screenshot dikha ke bhi log fraud karte hain |
| UTR 12 digit | Asli UPI reference number hamesha 12 digit ka hota hai; fake generator aksar galat digit daalte hain |
| Paisa tumhare UPI ID pe | Look-alike ID (sharmastore**s**@...) wala fraud pakadta hai. `*` wale masked ID bhi match hote hain |
| Amount = bill | Edited amount |
| Time | Future ka time = nakli; 1 din purana = dobara use ho sakta hai |
| Phone ki ghadi | Status bar ki ghadi payment time se **pehle** ki hai toh screenshot payment se pehle liya gaya = impossible = fake |
| Duplicate UTR | Ek hi screenshot do baar dikhana |
| AI editing signs | Font alag, baseline hila hua, amount ke peeche alag rang ka patch. Ye sirf hint hai (max 35 points) |

**Verdict:** koi bhi critical fail ya score ≥ 60 → LIKELY FAKE. Score ≥ 25 → SUSPICIOUS. Warna → UNVERIFIED ("theek dikh raha hai, bank se confirm karo"). **VERIFIED sirf bank SMS match se milta hai.**

## Database (PostgreSQL)

- `users`: id, name, email (unique), password_hash (bcrypt), shop_name, upi_id
- `checks`: id (UUID), user_id, expected_amount, receiver_upi, utr, amount, extracted (JSONB), rule_results (JSONB), risk_score, verdict, reconciliation (JSONB), model, created_at
- Tables khud ban jaati hain pehli request pe (`lib/db.js` → `CREATE TABLE IF NOT EXISTS`).
- Vercel pe Neon Postgres (`DATABASE_URL`). Apne laptop pe `DATABASE_URL` na ho toh **PGlite** chalta hai: asli Postgres jo WebAssembly mein chalta hai aur `.pglite/` folder mein save hota hai. Isliye local run ke liye database install nahi karna padta.
- Index `(user_id, utr)` se duplicate UTR turant milta hai.

## Login kaise kaam karta hai

- Signup pe password **bcrypt** se hash hota hai (asli password kahin save nahi hota).
- Login pe ek **JWT** banta hai jo **httpOnly cookie** mein jaata hai. JavaScript use padh nahi sakta, isliye XSS se token chori nahi hota.
- Har API aur page `currentUser()` se cookie verify karta hai. Har SQL query mein `user_id = $1` hai, toh koi doosre ki history nahi dekh sakta.
- Saari queries parameterized hain (`$1, $2`), isliye SQL injection nahi hota.

## Sir ke possible sawaal

**Q: AI kahan use hua hai? Ye sirf API wrapper toh nahi?**
Gemini vision screenshot se structured data nikaalta hai aur editing ke nishaan dhoondhta hai, aur unusual SMS ko parse karta hai. Par faisla AI nahi karta: mera rule engine karta hai, aur aakhri proof bank SMS hai. AI + rules + reconciliation teen layers hain.

**Q: Agar Gemini galat padh le toh?**
Isiliye AI ka verdict pe control limited hai. Galat amount padha toh amount check ya bank SMS match fail hoga, toh "Verified" galti se nahi milega. Normalization layer bhi galat format ko theek karti hai.

**Q: Image save kyun nahi karte?**
Screenshot mein logon ke naam aur UPI ID hote hain. Kaam ki details (amount, UTR, time) nikaal ke image chhod dete hain.

**Q: Startup kaun sa hai aur kab fund hua?**
Veridox, Manchester (UK). $6.5M seed, 1 December 2026, lead NPIF II – PXN Equity Finance. Woh insurance claims mein AI-faked photos/documents pakadta hai. Maine wahi idea UPI screenshot fraud pe lagaya.

**Q: Open-source reference kya hai?**
sherloq (GPL-3.0), ek image-forensics toolkit. Usse samjha ki editing ke kaun se nishaan dekhne chahiye. Code copy nahi kiya, kyunki GPL code copy karne se mera project bhi GPL ho jaata. PaddleOCR (Apache-2.0) future offline OCR ke liye.

**Q: Next.js kyun, alag Express server kyun nahi?**
Next.js ke API routes hi backend hain. Ek hi deploy (Vercel), cold start ka jhanjhat nahi, aur frontend-backend ek repo mein.

**Q: Postgres kyun, MongoDB kyun nahi?**
Data structured hai (users → checks), aur JSONB column se AI ka flexible JSON bhi store ho jaata hai. Vercel pe Neon Postgres seedha jud jaata hai.

**Q: Kya improve karoge?**
Pixel-level forensics (ELA heatmap), bank statement CSV / Account Aggregator, WhatsApp bot, Hindi UI, aur real screenshots ka test set bana ke accuracy measure karna.

## Files ka map

| File | Kaam |
|---|---|
| `lib/rules.js` | 9 checks, risk score, verdict |
| `lib/gemini.js` | Gemini REST call, model fallback, error messages |
| `lib/prompts.js` | Prompt aur JSON schema |
| `lib/analyze.js` | Screenshot padhna, SMS padhna (rules → Gemini) |
| `lib/extraction.js` | AI output saaf karna |
| `lib/sms.js` | SMS parse + match |
| `lib/db.js` | Postgres pool + tables |
| `lib/auth.js` | bcrypt, JWT cookie |
| `app/api/...` | Backend routes |
| `app/...page.js` | Pages |
| `components/...` | UI pieces (Checker, Stamp, ReceiptCard, RuleList...) |
| `tests/` | 17 unit tests (`npm test`) |
