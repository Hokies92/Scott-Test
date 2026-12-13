# Workbook audit: "Sales and marketing baseline analysis.xlsm"

## What the file is
- 5 sheets: Orientation, 1) Data entry, 2) Performance breakdown, 3) Impact Analysis, 4) Scenario Diagnostic.
- Despite the `.xlsm` extension it contains **no VBA project** (no `vbaProject.bin`). All logic is cell formulas.
- One Office web add-in (a stock ticker, MSFT) is attached; it is unrelated to the model.

## The method (the IP)
1. **Revenue identity.** `revenue = reps × (12 / cycle months) × concurrent opportunities × close rate × deal size`.
   Revenue is *modeled* from sales mechanics, not taken from the P&L, so the gap between modeled and reported revenue is itself a data-quality signal.
2. **Cost of a rep.** Loaded salary + travel (driven by trips, not per-diem policy) + commission on modeled revenue.
3. **Fixed layers.** Sales overhead (managers, SEs, ops, training, incentives) and marketing (8 lines).
4. **Six what-ifs** from four levers (default +10% each): hire reps (with ramp), close rate, cycle time, deal size, the three productivity levers combined, and all four.
5. **Income statement.** Cost of revenue, R&D and G&A as % of revenue (2006 Culpepper benchmark: 31.9% / 20.6% / 11.6%) → operating income, net gain %, S&M ROI.
6. **Diagnostic.** Five named obstacles per lever (close rate, cycle time, deal size) with the reasoning.

## Valid
- The revenue identity, cost build-up and scenario mechanics are internally consistent; the software reproduces every cached number in sheets 2 and 3 (see `tests/model.test.ts`).

## Invalid or fragile (fixed in the app)
| # | Where | Issue | Effect on sample data | App behaviour |
|---|---|---|---|---|
| 1 | Perf. breakdown C11, F11:J11 | Loaded salary hard-coded as 87,750 instead of linking to Data entry F15 | None today; wrong as soon as salary or load rate changes | Computed from inputs |
| 2 | Perf. breakdown K25 ("Improve all") | Subtracts new hires' ramp-adjusted revenue at **baseline** productivity rather than revenue lost during ramp at **improved** productivity | Understates revenue by $537,892 (34.76M vs 35.30M) | Corrected; `workbookCompat` reproduces the sheet |
| 3 | Impact Analysis I9 | References empty column I, shows −$24.6M | Cosmetic | Dropped |

## Gaps to decide (not bugs)
- "Hire more sales people" has no diagnostic list in the workbook.
- Income-statement ratios are 2006 enterprise-software benchmarks; they are editable inputs in the app and should be refreshed.
- Close-rate and deal-size levers are relative (+10% of 25% = 27.5%). The UI says so.
- Commission for new hires is charged for the full year while their revenue is ramp-adjusted (same as the sheet; conservative).
- Branding and contacts are BluePrint Marketing (2006); the app carries none of them.
