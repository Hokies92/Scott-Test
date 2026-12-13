import { PLANS } from "@/lib/plans";
import CheckoutButton from "@/components/CheckoutButton";
import Link from "next/link";

export const metadata = { title: "Pricing | Revenue Engine Baseline" };

export default function Pricing() {
  return (
    <main className="wrap">
      <section className="hero" style={{ paddingBottom: 16 }}>
        <h1>Plans</h1>
        <p>Start free. Subscribe when you want to track the engine every quarter.</p>
      </section>
      <section className="grid3">
        {PLANS.map((p) => (
          <div className="card" key={p.id}>
            <h3>{p.name}</h3>
            <p className="muted">{p.blurb}</p>
            <div className="price">
              {p.priceMonthly ? `$${p.priceMonthly}` : "Free"}
              {p.priceMonthly ? <span> / month</span> : null}
            </div>
            <ul className="f">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {p.id === "free" ? (
              <Link className="btn ghost" href="/analyze">Start free</Link>
            ) : (
              <CheckoutButton plan={p.id} />
            )}
          </div>
        ))}
      </section>
    </main>
  );
}
