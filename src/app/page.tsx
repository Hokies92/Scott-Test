import Link from "next/link";

export default function Home() {
  return (
    <main className="wrap">
      <section className="hero">
        <h1>Which 10% improvement in your sales engine pays the most?</h1>
        <p>
          Enter last year&apos;s sales and marketing numbers. In five minutes you see your modeled
          revenue engine, the operating-income impact of hiring, close rate, cycle time and deal
          size, ranked, and the specific obstacles that block the lever that matters most.
        </p>
        <div className="row" style={{ marginTop: 24 }}>
          <Link className="btn" href="/analyze">Run your baseline free</Link>
          <Link className="btn ghost" href="/pricing">See plans</Link>
        </div>
      </section>
      <section className="grid3">
        <div className="card">
          <h3>1. Baseline</h3>
          <p className="muted">
            Revenue = reps × opportunities worked × close rate × deal size. Your inputs, with every
            cost of sale and marketing attached.
          </p>
        </div>
        <div className="card">
          <h3>2. What-if, ranked</h3>
          <p className="muted">
            Four single levers and two combined scenarios flow straight to the income statement,
            so you compare operating income, not activity.
          </p>
        </div>
        <div className="card">
          <h3>3. Diagnose</h3>
          <p className="muted">
            Each lever comes with the five obstacles that most often stop B2B tech companies from
            achieving it, drawn from years of buyer research.
          </p>
        </div>
      </section>
    </main>
  );
}
