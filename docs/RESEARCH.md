# Research: Veridox → PayProof

## 1. The startup: Veridox

| | |
|---|---|
| Company | Veridox, Manchester, UK |
| Founder | Dan Sandler (CEO), a former solicitor who earlier co-founded and exited Tabb |
| Latest round | **$6.5M seed, announced 1 December 2026** |
| Lead investor | NPIF II – PXN Equity Finance, managed by PXN Ventures (Northern Powerhouse Investment Fund II) |
| Other investors | Outward VC, Seed X Liechtenstein, Haatch |
| Total raised | $7.8M (an earlier £1M round in September 2025 was led by Outward VC) |
| Within 6 months of 18 Dec 2026? | Yes (1 Dec 2026) |

**Problem it solves.** Fraudsters now use AI image generators and editors to fake photos and documents in insurance claims. Insurers' fraud teams cannot inspect every file by hand. Aviva reported more than 18,400 suspect claims worth £233 million as AI-made images complicate motor fraud (reported by Unite.AI).

**Product.** Veridox screens claim images and documents for manipulation before they reach human investigators and flags the risky ones. It is building a shared workspace for fraud investigators, including an "AI Courtroom" where defence and prosecution agents argue before an AI judge while a person makes the final decision.

**Target audience.** Insurers' claims and fraud teams, TPAs and law firms. Its first cohort (2025) was 15 insurers, TPAs and law firms.

**Business model.** B2B software for insurers. Pricing is not public. The new money funds expansion to Canada, Ireland, the Netherlands and Germany.

**Sources**
- Tech.eu, 1 Dec 2026: https://tech.eu/2026/12/01/veridox-raises-65m-to-scale-ai-powered-fraud-prevention-and-expand-across-canada-and-europe/
- The Next Web: https://thenextweb.com/news/veridox-6-5m-seed-ai-insurance-fraud
- Unite.AI: https://unite.ai/veridox-raises-6-5m-seed-to-build-ai-fraud-investigation-workspace
- Beinsure: https://beinsure.com/news/veridox-raises-6-5mn/
- Built In (2025 £1M round): https://builtin.com/articles/veridox-secures-1m-20250923
- Seedtable (founder background): https://seedtable.com/companies/veridox/funding-rounds/seed-2025-09

## 2. The Indian version of the problem

The same kind of fake evidence shows up at Indian shop counters as a UPI payment screenshot.

- **Scale of UPI.** NPCI data: a record 24.51 billion UPI transactions worth about ₹29.8 lakh crore in August 2026 ([Indian Pay Calculator](https://www.indianpaycalculator.in/govt-news/fake-upi-payment-screenshot-scam-shopkeepers-verify-2026)); 23.2 billion transactions worth close to ₹2,99,000 crore in May 2026 ([Moneylife](https://www.moneylife.in/article/fraud-alert-upi-is-fast-and-convenient-and-mdash-but-one-careless-tap-can-cost-you-dearly/81497.html)).
- **Fraud.** Government data presented in Parliament, cited by PayU, counted 10.64 lakh UPI fraud cases worth ₹805 crore ([PayU](https://payu.in/blog/upi-fraud-prevention-ways-to-protect-your-business-from-scams/)).
- **Cases.** A fraudster showed a fake payment screenshot and left with jewellery worth ₹16,000 from a showroom in Muvattupuzha, Kerala ([Onmanorama, 1 Sep 2026](https://www.onmanorama.com/news/kerala/2026/09/01/google-pay-scam-jewelry-theft-muvattupuzha.html)). A Times of India report (11 June 2025) described four garment shops losing goods worth ₹55,695 to a couple who claimed to have paid online ([Razorpay](https://razorpay.com/learn/fake-payment-app-scams/)).
- **How the fakes are made.** Modified apps and screenshot generators copy the look of real payment apps, with amounts, timestamps and reference numbers ([Razorpay](https://razorpay.com/learn/fake-payment-app-scams/), [Cashfree](https://cashfree.com/blog/fake-payment-screenshot-scams/)).
- **The expert advice is manual.** Payment companies tell merchants that the buyer's image cannot confirm receipt and that they must check their own records ([Cashfree](https://cashfree.com/blog/fake-payment-screenshot-scams/), [Moneylife](https://www.moneylife.in/article/fraud-alert-upi-is-fast-and-convenient-and-mdash-but-one-careless-tap-can-cost-you-dearly/81497.html)). In a queue, that check is often skipped.

## 3. The gap and PayProof's answer

| | Veridox | PayProof |
|---|---|---|
| Fake evidence | Claim photos and documents | UPI payment screenshots |
| User | Insurer fraud teams | Shopkeepers, sellers, freelancers |
| AI role | Forensic screening and investigation | Read the screenshot, spot editing signs |
| Final proof | Human investigator | **The merchant's own bank SMS** (same UTR and amount) |
| Extra checks | n/a | Payee UPI ID, bill amount, 12-digit UTR, phone clock vs payment time, reused UTR |
| Price | Enterprise B2B | Free / ₹99 per month per shop / API per check |

Why existing tools do not cover it: sound boxes announce payments to a shop's QR code, but many sellers do not have one, and online sellers and freelancers cannot use one. Banking apps show credits but do not compare them with what the customer showed. PayProof joins the two in one step and remembers every UTR, so a screenshot cannot be reused.

## 4. Open-source references

| Repository | License | Last commit (checked 11 Dec 2026) | Use in PayProof |
|---|---|---|---|
| [GuidoBartoli/sherloq](https://github.com/GuidoBartoli/sherloq) | GPL-3.0 | 16 Jul 2026 | Studied for which editing traces to look for. No code copied, to keep PayProof MIT. |
| [PaddlePaddle/PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | Apache-2.0 | 3 Dec 2026 (active) | Planned offline OCR fallback |
| [mindee/doctr](https://github.com/mindee/doctr) | Apache-2.0 | 10 Dec 2026 (active) | Option for word positions, to compare against each app's layout |

## 5. Business model (PayProof)

- **Free** for individuals: unlimited checks within the Gemini free tier.
- **Shop plan, ₹99/month:** full history, staff logins, daily summary.
- **API per check** for marketplaces, rental platforms and event organisers who receive screenshots as payment proof.
