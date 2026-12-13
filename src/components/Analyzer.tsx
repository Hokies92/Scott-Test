"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_INPUTS,
  DEFAULT_LEVERS,
  INDIVIDUAL_SCENARIOS,
  rankLevers,
  runModel,
  type Inputs,
  type Levers,
  type ScenarioId,
  type ScenarioResult,
} from "@/lib/model";
import { DIAGNOSTICS } from "@/lib/diagnostics";
import { num, pct, usd, usdShort } from "@/lib/format";

type Kind = "usd" | "pct" | "num";
interface FieldDef { path: string; label: string; kind: Kind; help?: string }

const GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Sales reps & deals",
    fields: [
      { path: "territories", label: "Sales territories", kind: "num", help: "Count open territories, not people." },
      { path: "contractsLastYear", label: "Contracts last year", kind: "num" },
      { path: "revenueLastYear", label: "Revenue from those contracts", kind: "usd" },
      { path: "avgSalary", label: "Average salary per rep", kind: "usd" },
      { path: "loadRate", label: "Corporate load rate", kind: "pct" },
      { path: "commissionRate", label: "Average commission", kind: "pct" },
    ],
  },
  {
    title: "Sales mechanics",
    fields: [
      { path: "concurrentOpps", label: "Opportunities a rep can manage at once", kind: "num" },
      { path: "cycleMonths", label: "Sales cycle (months)", kind: "num", help: "First meeting to signed agreement." },
      { path: "rampMonths", label: "New-rep ramp (months)", kind: "num" },
      { path: "closeRate", label: "Close rate", kind: "pct", help: "Share of worked opportunities that sign." },
    ],
  },
  {
    title: "Travel per trip (one rep)",
    fields: [
      { path: "travel.fare", label: "Air / train / mileage (round trip)", kind: "usd" },
      { path: "travel.ground", label: "Cabs, tolls, rentals", kind: "usd" },
      { path: "travel.mealsPerDay", label: "Meals per day", kind: "usd" },
      { path: "travel.lodgingPerNight", label: "Lodging per night", kind: "usd" },
      { path: "travel.daysPerTrip", label: "Days per trip", kind: "num" },
      { path: "travel.entertainmentPerTrip", label: "Entertainment per trip", kind: "usd" },
      { path: "travel.tripsPerYear", label: "Trips per year", kind: "num" },
    ],
  },
  {
    title: "Sales overhead (annual)",
    fields: [
      { path: "overhead.managers", label: "Non-quota sales managers", kind: "usd" },
      { path: "overhead.salesEngineers", label: "Sales engineers / support", kind: "usd" },
      { path: "overhead.salesAdmin", label: "Sales ops & admin", kind: "usd" },
      { path: "overhead.training", label: "Training", kind: "usd" },
      { path: "overhead.incentives", label: "Incentives (non-quota)", kind: "usd" },
    ],
  },
  {
    title: "Marketing (annual)",
    fields: [
      { path: "marketing.personnel", label: "Marketing personnel", kind: "usd" },
      { path: "marketing.web", label: "Web site", kind: "usd" },
      { path: "marketing.events", label: "Events", kind: "usd" },
      { path: "marketing.advertising", label: "Advertising", kind: "usd" },
      { path: "marketing.directMail", label: "Direct mail", kind: "usd" },
      { path: "marketing.leadGen", label: "Telemarketing / lead gen", kind: "usd" },
      { path: "marketing.brandingPR", label: "Branding & PR", kind: "usd" },
      { path: "marketing.collateral", label: "Collateral", kind: "usd" },
    ],
  },
  {
    title: "Income statement ratios (% of revenue)",
    fields: [
      { path: "ratios.costOfRevenue", label: "Cost of revenue", kind: "pct" },
      { path: "ratios.rnd", label: "R&D", kind: "pct" },
      { path: "ratios.gna", label: "G&A", kind: "pct" },
    ],
  },
];

function getPath(o: unknown, path: string): number {
  return path.split(".").reduce<any>((a, k) => a?.[k], o) as number;
}
function setPath<T>(o: T, path: string, v: number): T {
  const keys = path.split(".");
  const copy: any = structuredClone(o);
  let cur = copy;
  for (const k of keys.slice(0, -1)) cur = cur[k];
  cur[keys[keys.length - 1]] = v;
  return copy;
}

const STORAGE_KEY = "reb.analyses.v1";
interface Saved { name: string; savedAt: string; inputs: Inputs; levers: Levers }

const COLS: ScenarioId[] = ["baseline", ...INDIVIDUAL_SCENARIOS, "combined", "all"];

export default function Analyzer() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const [levers, setLevers] = useState<Levers>(DEFAULT_LEVERS);
  const [diagTab, setDiagTab] = useState<ScenarioId | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")); } catch {}
  }, []);

  const out = useMemo(() => runModel(inputs, levers), [inputs, levers]);
  const ranked = useMemo(() => rankLevers(out), [out]);
  const base = out.scenarios.baseline;
  const top = ranked[0];
  const activeDiag = diagTab ?? top.id;
  const maxGain = Math.max(...ranked.map((r) => Math.abs(r.operatingIncomeGain)), 1);

  function save() {
    const name = prompt("Name this analysis", `Baseline ${new Date().toLocaleDateString()}`);
    if (!name) return;
    const next = [{ name, savedAt: new Date().toISOString(), inputs, levers }, ...saved].slice(0, 20);
    setSaved(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function exportCsv() {
    const rows: (string | number)[][] = [["Metric", ...COLS.map((c) => out.scenarios[c].label)]];
    const keys: [string, keyof ScenarioResult][] = [
      ["Sales reps", "reps"], ["Deal size", "dealSize"], ["Close rate", "closeRate"],
      ["Sales cycle (months)", "cycleMonths"], ["Deals per rep / year", "dealsPerRepYear"],
      ["Revenue per rep", "revenuePerRep"], ["Total revenue", "revenue"],
      ["Rep costs", "repCosts"], ["Total sales costs", "totalSalesCosts"],
      ["Marketing costs", "marketingCosts"], ["Operating income", "operatingIncome"],
      ["Net gain % of base revenue", "netGainPct"], ["S&M ROI", "smROI"],
    ];
    for (const [l, k] of keys) rows.push([l, ...COLS.map((c) => out.scenarios[c][k] as number)]);
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "revenue-engine-baseline.csv";
    a.click();
  }

  const fmt = (k: Kind, v: number) => (k === "pct" ? +(v * 100).toFixed(2) : v);
  const parse = (k: Kind, s: string) => {
    const n = Number(s.replace(/[$,%\s]/g, ""));
    return Number.isFinite(n) ? (k === "pct" ? n / 100 : n) : 0;
  };

  return (
    <main className="wrap">
      <div className="layout">
        <aside className="card inputs">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <strong>Your numbers</strong>
            <button className="btn ghost small" onClick={() => { setInputs(DEFAULT_INPUTS); setLevers(DEFAULT_LEVERS); }}>
              Reset to sample
            </button>
          </div>
          {GROUPS.map((g, gi) => (
            <details key={g.title} open={gi < 2}>
              <summary>{g.title}</summary>
              {g.fields.map((f) => (
                <label className="field" key={f.path}>
                  <span>{f.label}{f.kind === "pct" ? " (%)" : f.kind === "usd" ? " ($)" : ""}</span>
                  <input
                    inputMode="decimal"
                    defaultValue={fmt(f.kind, getPath(inputs, f.path))}
                    key={`${f.path}:${getPath(inputs, f.path)}`}
                    onBlur={(e) => setInputs((p) => setPath(p, f.path, parse(f.kind, e.target.value)))}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                  />
                  {f.help && <small>{f.help}</small>}
                </label>
              ))}
            </details>
          ))}
          {saved.length > 0 && (
            <details>
              <summary>Saved analyses ({saved.length})</summary>
              {saved.map((s) => (
                <div key={s.savedAt} className="row" style={{ justifyContent: "space-between", margin: "6px 0", fontSize: 13 }}>
                  <span>{s.name}</span>
                  <button className="btn ghost small" onClick={() => { setInputs(s.inputs); setLevers(s.levers); }}>Load</button>
                </div>
              ))}
            </details>
          )}
        </aside>

        <section className="stack">
          <div className="kpis">
            <div className="card kpi"><div className="l">Modeled revenue</div><div className="v">{usdShort(base.revenue)}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {usdShort(out.derived.impliedRevenueGap)} vs reported ({pct(out.derived.impliedRevenueGap / (inputs.revenueLastYear || 1))})
              </div></div>
            <div className="card kpi"><div className="l">Revenue per rep</div><div className="v">{usdShort(base.revenuePerRep)}</div>
              <div className="muted" style={{ fontSize: 12 }}>{num(base.dealsPerRepYear)} deals / rep / yr</div></div>
            <div className="card kpi"><div className="l">Operating income</div>
              <div className={`v ${base.operatingIncome < 0 ? "neg" : "pos"}`}>{usdShort(base.operatingIncome)}</div>
              <div className="muted" style={{ fontSize: 12 }}>{pct(base.operatingMargin)} margin</div></div>
            <div className="card kpi"><div className="l">S&amp;M ROI</div><div className="v">{num(base.smROI, 2)}×</div>
              <div className="muted" style={{ fontSize: 12 }}>S&amp;M spend {usdShort(base.salesAndMarketing)}</div></div>
          </div>

          <div className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3 style={{ margin: 0 }}>Where to invest first</h3>
              <div className="row">
                <button className="btn ghost small" onClick={save}>Save</button>
                <button className="btn ghost small" onClick={exportCsv}>Export CSV</button>
              </div>
            </div>
            <p className="muted" style={{ marginTop: 6 }}>
              <strong style={{ color: "var(--ink)" }}>{top.label}</strong> adds the most operating income:{" "}
              {usd(top.operatingIncomeGain)} a year from the improvement set below.
            </p>
            {ranked.map((r, i) => (
              <div className="rank" key={r.id}>
                <span className="n">{i + 1}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{r.label}</div>
                  <div className="bar"><span style={{ width: `${(Math.abs(r.operatingIncomeGain) / maxGain) * 100}%` }} /></div>
                </div>
                <span className={r.operatingIncomeGain >= 0 ? "pos" : "neg"}>{usd(r.operatingIncomeGain)}</span>
                <span className="muted" style={{ textAlign: "right", fontSize: 13 }}>{pct(r.netGainPct)} net gain</span>
              </div>
            ))}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginTop: 16 }}>
              {([
                ["hireMoreReps", "More reps (+%)"],
                ["closeRate", "Close rate (+%)"],
                ["cycleTime", "Cycle time (−%)"],
                ["dealSize", "Deal size (+%)"],
              ] as [keyof Levers, string][]).map(([k, l]) => (
                <label key={k} className="lever">
                  <span>{l}</span><strong style={{ textAlign: "right" }}>{Math.round(levers[k] * 100)}%</strong>
                  <input type="range" min={0} max={50} step={1} value={Math.round(levers[k] * 100)}
                    style={{ gridColumn: "1 / -1" }}
                    onChange={(e) => setLevers((p) => ({ ...p, [k]: Number(e.target.value) / 100 }))} />
                </label>
              ))}
            </div>
            <p className="note" style={{ marginTop: 12 }}>
              Close-rate and deal-size changes are relative: +10% on a 25% close rate means 27.5%, not 35%.
            </p>
          </div>

          <div className="card" style={{ overflowX: "auto" }}>
            <h3>Performance breakdown &amp; income statement</h3>
            <table>
              <thead>
                <tr><th></th>{COLS.map((c) => <th key={c} style={{ whiteSpace: "normal", maxWidth: 110 }}>{out.scenarios[c].label}</th>)}</tr>
              </thead>
              <tbody>
                <Section title="Sales engine" />
                <Row l="Sales reps" f={(s) => num(s.reps)} out={out.scenarios} />
                <Row l="Revenue per transaction" f={(s) => usd(s.dealSize)} out={out.scenarios} />
                <Row l="Close rate" f={(s) => pct(s.closeRate)} out={out.scenarios} />
                <Row l="Sales cycle (months)" f={(s) => num(s.cycleMonths, 2)} out={out.scenarios} />
                <Row l="Opportunities / rep / yr" f={(s) => num(s.oppsPerRepYear)} out={out.scenarios} />
                <Row l="Deals / rep / yr" f={(s) => num(s.dealsPerRepYear)} out={out.scenarios} />
                <Row l="Revenue / rep" f={(s) => usd(s.revenuePerRep)} out={out.scenarios} />
                <Row l="Cost / rep (salary + travel + commission)" f={(s) => usd(s.costPerRep)} out={out.scenarios} />
                <Section title="Outcomes" />
                <Row l="Total revenue" f={(s) => usd(s.revenue)} out={out.scenarios} total />
                <Row l="Increase vs baseline" f={(s) => (s.id === "baseline" ? "" : usd(s.revenueIncrease))} out={out.scenarios} />
                <Row l="Total sales costs" f={(s) => usd(s.totalSalesCosts)} out={out.scenarios} />
                <Row l="Marketing costs" f={(s) => usd(s.marketingCosts)} out={out.scenarios} />
                <Row l="Cost of revenue" f={(s) => usd(s.costOfRevenue)} out={out.scenarios} />
                <Row l="R&D" f={(s) => usd(s.rnd)} out={out.scenarios} />
                <Row l="G&A" f={(s) => usd(s.gna)} out={out.scenarios} />
                <Row l="Operating income" f={(s) => usd(s.operatingIncome)} out={out.scenarios} total signed />
                <Row l="Net gain (% of base revenue)" f={(s) => (s.id === "baseline" ? "" : pct(s.netGainPct))} out={out.scenarios} />
                <Row l="Sales & marketing ROI" f={(s) => `${num(s.smROI, 2)}×`} out={out.scenarios} />
              </tbody>
            </table>
          </div>

          <div className="card diag">
            <h3>What blocks each lever</h3>
            <div className="tabs">
              {INDIVIDUAL_SCENARIOS.map((id) => (
                <button key={id} className={`tab ${activeDiag === id ? "on" : ""}`} onClick={() => setDiagTab(id)}>
                  {out.scenarios[id].label}{id === top.id ? " ★" : ""}
                </button>
              ))}
            </div>
            {DIAGNOSTICS.filter((d) => d.scenario === activeDiag).map((d, i) => (
              <div key={d.issue}><h4>{i + 1}. {d.issue}</h4><p>{d.reason}</p></div>
            ))}
            {DIAGNOSTICS.every((d) => d.scenario !== activeDiag) && (
              <p className="muted">Diagnostics for this lever are coming soon.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Section({ title }: { title: string }) {
  return <tr className="section"><td colSpan={COLS.length + 1}>{title}</td></tr>;
}

function Row({ l, f, out, total, signed }: {
  l: string;
  f: (s: ScenarioResult) => string;
  out: Record<ScenarioId, ScenarioResult>;
  total?: boolean;
  signed?: boolean;
}) {
  return (
    <tr className={total ? "total" : ""}>
      <td>{l}</td>
      {COLS.map((c) => (
        <td key={c} className={signed ? (out[c].operatingIncome < 0 ? "neg" : "pos") : ""}>{f(out[c])}</td>
      ))}
    </tr>
  );
}
