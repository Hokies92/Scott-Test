/**
 * Subscription plans. Prices are placeholders until Scott confirms them;
 * Stripe price IDs come from env (see .env.example).
 */
export type PlanId = "free" | "pro" | "team";

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthly: number;
  blurb: string;
  features: string[];
  stripePriceEnv?: string;
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Snapshot",
    priceMonthly: 0,
    blurb: "See where your revenue engine leaks, once.",
    features: [
      "Full baseline model on your numbers",
      "Ranked levers: which 10% move pays most",
      "Scenario diagnostics for the top lever",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 99,
    blurb: "For the CRO or CFO who runs this every quarter.",
    features: [
      "Everything in Snapshot",
      "Unlimited saved analyses & quarter-over-quarter tracking",
      "Per-segment models (product line, channel, region)",
      "Custom income-statement ratios",
      "CSV / board-ready export",
    ],
    stripePriceEnv: "STRIPE_PRICE_PRO_MONTHLY",
  },
  {
    id: "team",
    name: "Team",
    priceMonthly: 399,
    blurb: "Sales, marketing and finance on one model.",
    features: [
      "Everything in Pro",
      "5 seats, shared workspace",
      "Quarterly benchmark review with Growth Enablement",
    ],
    stripePriceEnv: "STRIPE_PRICE_TEAM_MONTHLY",
  },
];

/** Features gated behind a paid plan. Enforce server-side once auth lands. */
export const PAID_FEATURES = ["save", "export", "segments", "customRatios"] as const;
export type PaidFeature = (typeof PAID_FEATURES)[number];

export function canUse(plan: PlanId, _f: PaidFeature): boolean {
  return plan !== "free";
}
