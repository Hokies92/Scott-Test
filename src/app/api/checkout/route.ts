import { NextResponse } from "next/server";
import Stripe from "stripe";
import { PLANS } from "@/lib/plans";

/**
 * POST /api/checkout  { plan: "pro" | "team" }
 * Creates a Stripe Checkout Session in subscription mode.
 * Returns 501 until STRIPE_SECRET_KEY and the plan's price ID are set.
 * TODO(auth): attach the signed-in user's id/email as client_reference_id.
 */
export async function POST(req: Request) {
  const { plan } = (await req.json().catch(() => ({}))) as { plan?: string };
  const p = PLANS.find((x) => x.id === plan && x.stripePriceEnv);
  if (!p) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });

  const key = process.env.STRIPE_SECRET_KEY;
  const price = process.env[p.stripePriceEnv!];
  if (!key || !price) {
    return NextResponse.json(
      { error: "Billing is not configured yet. Set STRIPE_SECRET_KEY and the plan price ID." },
      { status: 501 },
    );
  }

  const stripe = new Stripe(key);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl}/analyze?checkout=success`,
    cancel_url: `${appUrl}/pricing?checkout=cancelled`,
    allow_promotion_codes: true,
  });
  return NextResponse.json({ url: session.url });
}
