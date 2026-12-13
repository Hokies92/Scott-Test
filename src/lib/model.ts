/**
 * Sales & Marketing Efficiency Model
 *
 * A faithful, typed port of the "Sales and marketing baseline analysis" workbook
 * (sheets: 1) Data entry, 2) Performance breakdown, 3) Impact Analysis).
 *
 * Core identity the whole model rests on (Performance breakdown rows 21-25):
 *
 *   revenue = reps × (12 / cycleMonths) × concurrentOpps × closeRate × dealSize
 *
 * Every scenario moves exactly one (or several) of those five factors and the
 * cost lines that depend on them (commission scales with revenue per rep;
 * salary and travel scale with headcount).
 *
 * Two deliberate differences from the spreadsheet, both documented in
 * docs/WORKBOOK_AUDIT.md and covered by tests:
 *   1. Fully loaded salary is computed from inputs (the sheet hard-codes 87,750).
 *   2. "Improve all" ramps new hires correctly. The sheet subtracts the new
 *      reps' ramp-period revenue at *baseline* productivity instead of the
 *      revenue lost during ramp at *improved* productivity.
 *      Use `workbookCompat: true` to reproduce the sheet's number exactly.
 */

export interface Inputs {
  // Individual sales rep data
  territories: number;
  contractsLastYear: number;
  revenueLastYear: number;
  avgSalary: number;
  loadRate: number; // e.g. 0.17
  travel: {
    fare: number; // round trip
    ground: number; // cabs, tolls, rentals
    mealsPerDay: number;
    lodgingPerNight: number;
    daysPerTrip: number;
    entertainmentPerTrip: number;
    tripsPerYear: number;
  };
  commissionRate: number; // e.g. 0.08
  // Sales mechanics
  concurrentOpps: number; // opportunities manageable at one time
  cycleMonths: number;
  rampMonths: number;
  closeRate: number; // e.g. 0.25
  // Sales overhead (fixed)
  overhead: {
    managers: number;
    salesEngineers: number;
    salesAdmin: number;
    training: number;
    incentives: number;
  };
  // Marketing (fixed)
  marketing: {
    personnel: number;
    web: number;
    events: number;
    advertising: number;
    directMail: number;
    leadGen: number;
    brandingPR: number;
    collateral: number;
  };
  // Income-statement ratios (share of revenue)
  ratios: {
    costOfRevenue: number;
    rnd: number;
    gna: number;
  };
}

export interface Levers {
  hireMoreReps: number; // +% headcount
  closeRate: number; // +% (relative) close rate
  cycleTime: number; // -% sales cycle length
  dealSize: number; // +% revenue per transaction
}

export type ScenarioId =
  | "baseline"
  | "hire"
  | "close"
  | "cycle"
  | "dealSize"
  | "combined"
  | "all";

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  baseline: "Baseline",
  hire: "Hire more sales people",
  close: "Increase close rate",
  cycle: "Decrease sales cycle time",
  dealSize: "Increase revenue / transaction",
  combined: "Close + deal size + cycle",
  all: "Improve all scenarios",
};

export interface ScenarioResult {
  id: ScenarioId;
  label: string;
  // Performance breakdown
  reps: number;
  dealSize: number;
  loadedSalary: number;
  travelPerRep: number;
  commissionPerRep: number;
  costPerRep: number;
  concurrentOpps: number;
  cycleMonths: number;
  rampMonths: number;
  closeRate: number;
  oppsPerRepYear: number;
  dealsPerRepYear: number;
  revenuePerRep: number;
  revenue: number;
  repCosts: number;
  // Impact analysis
  revenueIncrease: number;
  salesCostIncrease: number;
  totalSalesCosts: number;
  marketingCosts: number;
  salesAndMarketing: number;
  costOfRevenue: number;
  rnd: number;
  gna: number;
  totalOpex: number;
  operatingIncome: number;
  operatingMargin: number;
  netGainPct: number; // (Δrevenue − Δsales cost) / baseline revenue
  smROI: number; // (revenue − S&M) / S&M
}

export interface ModelOutput {
  derived: {
    dealSize: number;
    loadedSalary: number;
    travelPerRep: number;
    salesOverhead: number;
    marketing: number;
    impliedRevenueGap: number; // modeled baseline revenue − reported revenue
  };
  scenarios: Record<ScenarioId, ScenarioResult>;
}

export const DEFAULT_LEVERS: Levers = {
  hireMoreReps: 0.1,
  closeRate: 0.1,
  cycleTime: 0.1,
  dealSize: 0.1,
};

/** The sample company shipped in the workbook. */
export const DEFAULT_INPUTS: Inputs = {
  territories: 20,
  contractsLastYear: 325,
  revenueLastYear: 25_000_000,
  avgSalary: 75_000,
  loadRate: 0.17,
  travel: {
    fare: 750,
    ground: 200,
    mealsPerDay: 100,
    lodgingPerNight: 250,
    daysPerTrip: 2,
    entertainmentPerTrip: 250,
    tripsPerYear: 25,
  },
  commissionRate: 0.08,
  concurrentOpps: 24,
  cycleMonths: 4.5,
  rampMonths: 4,
  closeRate: 0.25,
  overhead: {
    managers: 200_000,
    salesEngineers: 420_000,
    salesAdmin: 100_000,
    training: 400_000,
    incentives: 250_000,
  },
  marketing: {
    personnel: 600_000,
    web: 100_000,
    events: 1_000_000,
    advertising: 250_000,
    directMail: 150_000,
    leadGen: 200_000,
    brandingPR: 300_000,
    collateral: 750_000,
  },
  // Workbook source: Culpepper report, 112 public enterprise software cos (2006).
  ratios: { costOfRevenue: 0.319, rnd: 0.206, gna: 0.116 },
};

const sum = (o: Record<string, number>) =>
  Object.values(o).reduce((a, b) => a + b, 0);

export function travelPerRep(t: Inputs["travel"]): number {
  // ((fare + ground + entertainment) + days × (meals + lodging)) × trips
  return (
    (t.fare + t.ground + t.entertainmentPerTrip +
      t.daysPerTrip * (t.mealsPerDay + t.lodgingPerNight)) *
    t.tripsPerYear
  );
}

interface Mechanics {
  reps: number;
  dealSize: number;
  cycleMonths: number;
  closeRate: number;
}

function perRep(i: Inputs, m: Mechanics) {
  const oppsPerRepYear = (12 / m.cycleMonths) * i.concurrentOpps;
  const dealsPerRepYear = oppsPerRepYear * m.closeRate;
  const revenuePerRep = dealsPerRepYear * m.dealSize;
  return { oppsPerRepYear, dealsPerRepYear, revenuePerRep };
}

export function runModel(
  inputs: Inputs,
  levers: Levers = DEFAULT_LEVERS,
  opts: { workbookCompat?: boolean } = {},
): ModelOutput {
  const i = inputs;
  const dealSize = i.contractsLastYear > 0 ? i.revenueLastYear / i.contractsLastYear : 0;
  const loadedSalary = i.avgSalary * (1 + i.loadRate);
  const travel = travelPerRep(i.travel);
  const salesOverhead = sum(i.overhead as unknown as Record<string, number>);
  const marketing = sum(i.marketing as unknown as Record<string, number>);

  const base: Mechanics = {
    reps: i.territories,
    dealSize,
    cycleMonths: i.cycleMonths,
    closeRate: i.closeRate,
  };
  const newReps = i.territories * levers.hireMoreReps;
  const rampFactor = Math.max(0, 12 - i.rampMonths) / 12; // share of year a new hire produces

  const mech: Record<ScenarioId, Mechanics> = {
    baseline: base,
    hire: { ...base, reps: base.reps + newReps },
    close: { ...base, closeRate: base.closeRate * (1 + levers.closeRate) },
    cycle: { ...base, cycleMonths: base.cycleMonths * (1 - levers.cycleTime) },
    dealSize: { ...base, dealSize: base.dealSize * (1 + levers.dealSize) },
    combined: {
      reps: base.reps,
      closeRate: base.closeRate * (1 + levers.closeRate),
      cycleMonths: base.cycleMonths * (1 - levers.cycleTime),
      dealSize: base.dealSize * (1 + levers.dealSize),
    },
    all: {
      reps: base.reps + newReps,
      closeRate: base.closeRate * (1 + levers.closeRate),
      cycleMonths: base.cycleMonths * (1 - levers.cycleTime),
      dealSize: base.dealSize * (1 + levers.dealSize),
    },
  };

  const basePR = perRep(i, base);
  const baseRevenue = basePR.revenuePerRep * base.reps;
  const baseCostPerRep = loadedSalary + travel + basePR.revenuePerRep * i.commissionRate;
  const baseRepCosts = baseCostPerRep * base.reps;

  const ids = Object.keys(mech) as ScenarioId[];
  const scenarios = {} as Record<ScenarioId, ScenarioResult>;

  for (const id of ids) {
    const m = mech[id];
    const pr = perRep(i, m);
    const commissionPerRep = pr.revenuePerRep * i.commissionRate;
    const costPerRep = loadedSalary + travel + commissionPerRep;

    let revenue: number;
    if (id === "hire") {
      // Existing reps at baseline + new reps producing only after ramp.
      revenue = baseRevenue + rampFactor * pr.revenuePerRep * newReps;
    } else if (id === "all") {
      if (opts.workbookCompat) {
        // Sheet K25: =(K23*K9)-((((12-E18)/12)*E23)*(E9-C9))
        revenue = pr.revenuePerRep * m.reps - rampFactor * basePR.revenuePerRep * newReps;
      } else {
        // All reps at improved productivity, minus output lost while new hires ramp.
        revenue = pr.revenuePerRep * m.reps - (1 - rampFactor) * pr.revenuePerRep * newReps;
      }
    } else {
      revenue = pr.revenuePerRep * m.reps;
    }

    const repCosts = costPerRep * m.reps;
    const totalSalesCosts = repCosts + salesOverhead;
    const salesAndMarketing = totalSalesCosts + marketing;
    const costOfRevenue = revenue * i.ratios.costOfRevenue;
    const rnd = revenue * i.ratios.rnd;
    const gna = revenue * i.ratios.gna;
    const totalOpex = costOfRevenue + rnd + salesAndMarketing + gna;
    const operatingIncome = revenue - totalOpex;
    const revenueIncrease = revenue - baseRevenue;
    const salesCostIncrease = repCosts - baseRepCosts;

    scenarios[id] = {
      id,
      label: SCENARIO_LABELS[id],
      reps: m.reps,
      dealSize: m.dealSize,
      loadedSalary,
      travelPerRep: travel,
      commissionPerRep,
      costPerRep,
      concurrentOpps: i.concurrentOpps,
      cycleMonths: m.cycleMonths,
      rampMonths: i.rampMonths,
      closeRate: m.closeRate,
      ...pr,
      revenue,
      repCosts,
      revenueIncrease,
      salesCostIncrease,
      totalSalesCosts,
      marketingCosts: marketing,
      salesAndMarketing,
      costOfRevenue,
      rnd,
      gna,
      totalOpex,
      operatingIncome,
      operatingMargin: revenue ? operatingIncome / revenue : 0,
      netGainPct: baseRevenue ? (revenueIncrease - salesCostIncrease) / baseRevenue : 0,
      smROI: salesAndMarketing ? (revenue - salesAndMarketing) / salesAndMarketing : 0,
    };
  }

  return {
    derived: {
      dealSize,
      loadedSalary,
      travelPerRep: travel,
      salesOverhead,
      marketing,
      impliedRevenueGap: baseRevenue - i.revenueLastYear,
    },
    scenarios,
  };
}

export const INDIVIDUAL_SCENARIOS: ScenarioId[] = ["hire", "close", "cycle", "dealSize"];

/**
 * Rank the four single-lever scenarios by operating-income gain.
 * This is the "where should we invest first" answer the product leads with.
 */
export function rankLevers(out: ModelOutput) {
  const base = out.scenarios.baseline;
  return INDIVIDUAL_SCENARIOS.map((id) => {
    const s = out.scenarios[id];
    return {
      id,
      label: s.label,
      revenueGain: s.revenueIncrease,
      operatingIncomeGain: s.operatingIncome - base.operatingIncome,
      netGainPct: s.netGainPct,
    };
  }).sort((a, b) => b.operatingIncomeGain - a.operatingIncomeGain);
}
