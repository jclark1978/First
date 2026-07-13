# TCO Comparison Tool

A reusable Excel template for comparing the Total Cost of Ownership of a
customer's existing product against ours, over a 1-5 year horizon.

## Files

- `TCO_Comparison_Tool.xlsx` — the template. Duplicate this file per
  opportunity (e.g. `TCO_Comparison_Tool_AcmeCorp.xlsx`); don't edit the
  master copy directly.

## How it's structured

| Sheet | Purpose |
|---|---|
| **Instructions** | How to use the tool, and tips for presenting it to customers. |
| **Inputs** | The only sheet you edit. Customer name, analysis horizon (1-5 years), CapEx and OpEx line items for both the existing solution and ours, and annual cost-escalation rates. |
| **Calculations** | Year-by-year cost, cumulative cost, annual savings, cumulative savings, ROI %, and payback period — all formula-driven off Inputs. Not normally edited. |
| **Dashboard** | The customer-facing summary: KPI cards (total savings, ROI, payback period), a year-by-year table, and two charts (annual cost comparison, cumulative savings). |

## Design choices

- **CapEx vs. OpEx are modeled separately**, each with common line-item
  categories (hardware, install, training, licensing, staffing, energy,
  maintenance, etc.) rather than one lump sum per side. Specific,
  defensible line items are far more persuasive to a customer than a
  single number, and let you swap in real quotes/invoices as you get them.
- **Independent escalation rates per solution.** Legacy/incumbent systems
  often have OpEx that grows faster (aging hardware, support contract
  inflation) than a modern replacement. Modeling this separately is
  usually where the multi-year savings case is won or lost — a flat
  year-1 comparison alone often understates the advantage.
- **The 1-5 year horizon is a single dropdown**, not five different
  sheets/files. All years are always calculated; the dropdown just
  controls how many are summarized/charted, so you can show a
  conservative 1-year view or the full 5-year story from the same file
  without re-entering data.
- **Payback period and ROI % are calculated on the full 5-year
  trajectory**, independent of the horizon selector, since payback is a
  property of the investment, not of how many years you choose to
  display.
- **Sheets are protected (no password)** except the yellow input cells,
  so the formulas can't be accidentally broken when handing the file to
  a colleague or walking a customer through it live — but anyone can
  unprotect it if they need to adjust the model itself.
- Delivered as **Excel rather than a live web tool** on purpose: it's
  something a customer can save, forward to their own finance team, and
  audit/edit line by line — which matters more for procurement
  credibility than a slicker interactive UI would.

## Using it with a customer

1. Copy the template, rename it for the opportunity.
2. Fill in the **Inputs** tab with real numbers only — a defensible
   estimate beats a rounder, less-defensible one.
3. Set the horizon to match what the customer cares about (a CFO may
   want 5 years; a budget owner may only care about year 1).
4. Present or export the **Dashboard** tab (File → Export → PDF, select
   just that sheet) as the leave-behind.
