"use client";
import { useState } from "react";

export default function CheckoutButton({ plan }: { plan: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const j = await r.json();
    setBusy(false);
    if (j.url) window.location.href = j.url;
    else setMsg(j.error ?? "Checkout failed");
  }
  return (
    <div>
      <button className="btn" onClick={go} disabled={busy}>{busy ? "Opening…" : "Subscribe"}</button>
      {msg && <p className="muted" style={{ fontSize: 13 }}>{msg}</p>}
    </div>
  );
}
