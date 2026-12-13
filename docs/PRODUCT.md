# Product: Revenue Engine Baseline

## First principles
- A consultant's time does not scale; a model that answers a recurring question does.
- The recurring question this workbook answers: **"Which improvement in our sales engine pays the most, and what is stopping it?"** Revenue leaders face it every quarter and at every board/budget cycle, which is what justifies a monthly subscription rather than a one-off purchase.
- The defensible part is not the arithmetic (anyone can rebuild it) but the **framing, the diagnostics, and (over time) benchmark data across customers**. The product should accumulate that data.

## Customer, input, output
- **Buyer:** CRO / VP Sales / CFO at B2B tech and services companies (~$5M–$200M revenue). Secondary: fractional CROs and consultants who run it for clients.
- **Inputs (~35 fields, ~10 minutes):** territories, contracts and revenue, comp and travel, pipeline capacity, cycle, ramp, close rate, sales overhead, marketing spend, P&L ratios.
- **Outputs:** modeled revenue and gap to reported; cost per rep; six scenarios to operating income; levers ranked by operating-income gain; five obstacles for the top lever.

## Packaging (placeholder prices)
| Plan | Price | Why they pay |
|---|---|---|
| Snapshot | Free | One full run; lead generation for Pro and for advisory work |
| Pro | $99/mo | Saved analyses, quarter-over-quarter tracking, per-segment models, custom ratios, export |
| Team | $399/mo | 5 seats across sales/marketing/finance, quarterly benchmark review |

## MVP in this repo
- Calculation engine (`src/lib/model.ts`) with workbook-parity tests.
- Analyzer UI: inputs, lever sliders, ranked levers, full breakdown, diagnostics, save (browser) and CSV export.
- Pricing page and Stripe Checkout route (subscription mode), inactive until keys are set.

## Next steps to charge money
1. **Auth** (Clerk or Auth.js) and a database (Postgres via Neon/Supabase) for saved analyses per user.
2. **Stripe**: create Pro/Team prices, set env vars, add a webhook (`checkout.session.completed`, `customer.subscription.*`) to store plan per user, and enforce `canUse()` server-side.
3. **Deploy** on Vercel.
4. **Moat**: anonymized benchmarks ("your cycle time vs peers"), quarter-over-quarter trend, diagnostic for hiring, and the "drill-down" lead-gen model the Orientation sheet mentions.
