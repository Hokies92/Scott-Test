import { describe, expect, it } from "vitest";
import { DEFAULT_INPUTS, DEFAULT_LEVERS, rankLevers, runModel, travelPerRep } from "@/lib/model";

// Golden values are the cached results stored in the original workbook
// ("Sales and marketing baseline analysis.xlsm"), sheets 2 and 3.
const WB = {
  revenue: {
    baseline: 24615384.615384616,
    hire: 26256410.256410256,
    close: 27076923.07692308,
    cycle: 27350427.350427352,
    dealSize: 27076923.076923076,
    combined: 33094017.094017096,
    all: 34762393.16239317,
  },
  repCosts: {
    baseline: 4674230.769230769,
    hire: 5141653.846153846,
    close: 4871153.846153846,
    cycle: 4893034.188034188,
    dealSize: 4871153.846153846,
    combined: 5352521.367521368,
    all: 5887773.504273504,
  },
  operatingIncome: {
    baseline: -557307.692307692,
    hire: -435602.56410256773,
    close: 129461.5384615399,
    cycle: 205769.23076923192,
    dealSize: 129461.53846153617,
    combined: 1808230.769230768,
    all: 1871925.6410256438,
  },
  netGainPct: {
    hire: 0.04767760416666662,
    close: 0.09200000000000008,
    cycle: 0.10222222222222224,
    dealSize: 0.09199999999999994,
    combined: 0.3168888888888889,
    all: 0.36292204861111127,
  },
  smROI: {
    baseline: 1.620266120777892,
    hire: 1.66247534805235,
    close: 1.82311424790472,
    cycle: 1.8451399230923116,
    dealSize: 1.82311424790472,
    combined: 2.285574275446866,
    all: 2.2770678171426457,
  },
} as const;

const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 4);

describe("workbook parity (workbookCompat)", () => {
  const out = runModel(DEFAULT_INPUTS, DEFAULT_LEVERS, { workbookCompat: true });

  it("derives the data-entry metrics", () => {
    close(out.derived.dealSize, 76923.07692307692);
    close(out.derived.loadedSalary, 87750);
    close(travelPerRep(DEFAULT_INPUTS.travel), 47500);
    close(out.derived.salesOverhead, 1_370_000);
    close(out.derived.marketing, 3_350_000);
  });

  for (const key of ["revenue", "repCosts", "operatingIncome", "smROI"] as const) {
    it(`matches ${key} for every scenario`, () => {
      for (const [id, v] of Object.entries(WB[key])) {
        close(out.scenarios[id as keyof typeof out.scenarios][key], v);
      }
    });
  }

  it("matches percentage net gain", () => {
    for (const [id, v] of Object.entries(WB.netGainPct)) {
      close(out.scenarios[id as keyof typeof out.scenarios].netGainPct, v);
    }
  });
});

describe("corrected model", () => {
  const out = runModel(DEFAULT_INPUTS, DEFAULT_LEVERS);

  it("agrees with the workbook everywhere except 'Improve all'", () => {
    for (const id of ["baseline", "hire", "close", "cycle", "dealSize", "combined"] as const) {
      close(out.scenarios[id].revenue, WB.revenue[id]);
    }
  });

  it("ramps new hires at improved productivity in 'Improve all'", () => {
    // 22 reps × 1,654,700.85 − (4/12) × 1,654,700.85 × 2 new reps
    const perRep = out.scenarios.combined.revenuePerRep;
    close(out.scenarios.all.revenue, perRep * 22 - (4 / 12) * perRep * 2);
    expect(out.scenarios.all.revenue).toBeGreaterThan(WB.revenue.all);
  });

  it("recomputes loaded salary from inputs instead of a hard-coded 87,750", () => {
    const o = runModel({ ...DEFAULT_INPUTS, avgSalary: 100_000 });
    close(o.scenarios.baseline.loadedSalary, 117_000);
  });

  it("ranks cycle time as the biggest single lever for the sample company", () => {
    expect(rankLevers(out)[0].id).toBe("cycle");
  });
});
