# Revenue Engine Baseline

Subscription web app built from the *Sales and Marketing Baseline Analysis* workbook: enter your sales and marketing numbers, see which lever (hiring, close rate, cycle time, deal size) moves operating income most, and what blocks it.

- Product brief: [docs/PRODUCT.md](docs/PRODUCT.md)
- Workbook audit (method, what is valid/invalid): [docs/WORKBOOK_AUDIT.md](docs/WORKBOOK_AUDIT.md)

## Run
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # workbook parity tests
```

## Billing
Copy `.env.example` to `.env.local` and set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_TEAM_MONTHLY`. Until then `/api/checkout` returns 501.
