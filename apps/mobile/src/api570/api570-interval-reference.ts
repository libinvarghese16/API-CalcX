/**
 * Original explanatory reference for API 570 inspection intervals.
 * Basis: API 570, 5th Edition (February 2024). Page numbers are the printed
 * code page numbers. Wording is original; no standards text or tables are
 * reproduced verbatim. Errata and official interpretations are not verified.
 */
export type ReferenceBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "formula"; text: string }
  | { kind: "note"; text: string }
  | { kind: "table"; head: string[]; rows: string[][]; highlightRow?: (row: string[], ctx: ReferenceHighlightContext) => boolean };

export interface ReferenceHighlightContext { pipingClass: 1 | 2 | 3 | 4 }

export interface IntervalReferenceSection {
  id: string;
  number: number;
  title: string;
  clauses: string;
  blocks: ReferenceBlock[];
}

const classRow = (label: string) => (row: string[], ctx: ReferenceHighlightContext) => row[0] === `${label} ${ctx.pipingClass}`;

export const API570_INTERVAL_REFERENCE: readonly IntervalReferenceSection[] = [
  { id: "table1", number: 1, title: "Maximum inspection intervals without RBI", clauses: "6.3.3 · Table 1 · p.46", blocks: [
    { kind: "text", text: "Recommended maximum intervals when inspection is planned without RBI. They are upper limits; remaining life, damage mechanisms, operating conditions and history can require shorter intervals." },
    { kind: "table", head: ["Circuit", "Thickness measurement", "External visual"], rows: [["Class 1", "5 yr", "5 yr"], ["Class 2", "10 yr", "5 yr"], ["Class 3", "10 yr", "10 yr"], ["Class 4", "Optional", "Optional"], ["Injection points", "3 yr", "By class"], ["Soil-to-air interfaces", "—", "By class"]], highlightRow: classRow("Class") },
    { kind: "note", text: "Thickness intervals apply to circuits where CMLs are established (5.6). Injection and mix points may go beyond 3 years after corrosion specialist review, or by a valid RBI. RBI meeting API 580 may modify these maximums." },
  ] },
  { id: "half-life", number: 2, title: "Interval without RBI — half-life rule and short-life exception", clauses: "6.3.3 · p.46", blocks: [
    { kind: "text", text: "For Class 1, 2 and 3 piping the time between thickness measurements should not exceed half the remaining life or the Table 1 maximum, whichever is less." },
    { kind: "formula", text: "I = min(RL ÷ 2, Imax)" },
    { kind: "text", text: "When remaining life is under 4 years, the interval may be the full remaining life, up to 2 years: I = min(RL, 2). This is permitted, not mandatory, and does not authorise running deteriorated piping to the end of its life." },
    { kind: "text", text: "For noncontinuous service, the interval may count years of actual operation if, while idle, the piping is isolated and not exposed to a corrosive internal environment." },
    { kind: "note", text: "Review the interval after every inspection and when an IOW threshold is exceeded." },
  ] },
  { id: "classes", number: 3, title: "Piping service classes", clauses: "6.3.4 · 1.2 · pp.1–2, 46–48", blocks: [
    { kind: "text", text: "Classes are based on the consequence of a leak (fire, explosion, toxicity, environment). Operating temperature relative to flash point, boiling point and autoignition temperature can change the class." },
    { kind: "table", head: ["Class", "Typical services"], rows: [
      ["Class 1", "Autorefrigerating flammables; rapidly vaporizing (C2–C4); gas with H₂S > 3 wt%; anhydrous HCl; HF acid; over/adjacent to water or public throughways; flammables above autoignition"],
      ["Class 2", "On-site hydrocarbons between flash and boiling point; on-site hydrogen, fuel gas, natural gas; on-site strong acids and caustics; most unit process piping"],
      ["Class 3", "On-site hydrocarbons below flash point; off-site distillate/product lines; tank farm piping; off-site acids and caustics; off-site hydrogen, fuel gas, natural gas"],
      ["Class 4", "Steam and condensate; air; nitrogen; water incl. BFW and stripped sour water; lube and seal oil; B31.3 Category D; plumbing and sewers"],
    ], highlightRow: classRow("Class") },
    { kind: "note", text: "Water (incl. fire protection), steam, condensate, BFW and Category D services are optional under API 570 (1.2.2). Gaseous He, H₂, O₂ and N₂ above 150 psig are included services (1.2.1 f). Class 4 intervals are set by the owner-operator." },
  ] },
  { id: "rbi", number: 4, title: "Intervals using RBI", clauses: "1.3 · 5.2 · 6.1.1 · 6.3.2", blocks: [
    { kind: "list", items: ["RBI must meet the minimum program requirements of API 580; API 581 gives methods (5.2.1).", "Document the assessment (5.2.2).", "Update after each inspection, after significant process or component changes, and after unexpected failures or findings (5.2.3).", "Review, update and approve at least every 10 years (5.2.3).", "RBI due dates may exceed the half-life rule and Table 1 (6.1.1)."] },
    { kind: "note", text: "The 10-year figure is the RBI review limit, not a maximum piping interval under RBI." },
  ] },
  { id: "rates", number: 5, title: "Corrosion rate, remaining life and required thickness", clauses: "7.1.2 · 7.2 · 7.6 · pp.55–58", blocks: [
    { kind: "formula", text: "CR(LT) = (t initial − t actual) ÷ years between" },
    { kind: "formula", text: "CR(ST) = (t previous − t actual) ÷ years between" },
    { kind: "formula", text: "RL = (t actual − t required) ÷ CR" },
    { kind: "formula", text: "t required = max(t pressure, t structural)" },
    { kind: "text", text: "Compare LT and ST rates for the shortest remaining life. The inspector, with a corrosion specialist, selects the rate that best reflects current conditions. This calculator uses the higher of the two rates." },
    { kind: "text", text: "Required thickness excludes corrosion allowance and mill tolerance. API 574 Section 10 and its example structural/alert thicknesses (carbon and low-alloy steel below 205 °C) support the determination." },
  ] },
  { id: "new-service", number: 6, title: "New piping, changes in service and replacements", clauses: "6.2 · 7.3 · 7.4 · pp.44–45, 57", blocks: [
    { kind: "list", items: ["Record baseline thickness at installation (6.2.1).", "For a new circuit or changed service, estimate the rate from similar service, installed UT sensors, a corrosion specialist or published data (7.3 a–d).", "If none can be applied with confidence, measure on-stream wall loss after 6 months, then at suitable intervals until a credible rate exists (7.3).", "Exceeding the operating envelope requires new intervals and a PRD settings review (6.2.2).", "Repaired or in-kind replacement piping uses the previous worst-case rate at that location or the circuit average — not zero (7.4)."] },
  ] },
  { id: "cui", number: 7, title: "Corrosion under insulation", clauses: "5.8 · 6.4 · Table 2 · pp.35–36, 48–49", blocks: [
    { kind: "table", head: ["Material", "Susceptible range"], rows: [["Carbon / low-alloy steel", "−12 °C to 177 °C"], ["Austenitic stainless steel", "60 °C to 177 °C"], ["Duplex stainless steel", "138 °C to 177 °C"]] },
    { kind: "table", head: ["Class", "Damaged insulation", "No visible damage"], rows: [["Class 1", "≈ 75%", "≈ 50%"], ["Class 2", "≈ 50%", "≈ 33%"], ["Class 3", "≈ 25%", "≈ 10%"], ["Class 4", "Optional", "Optional"]], highlightRow: classRow("Class") },
    { kind: "list", items: ["Targets are for sites without CUI history; experience may raise or lower them.", "The two columns are separate areas, not cumulative.", "Significant CUI found: extend, up to 100% of the circuit.", "Remaining life over 10 years, or adequate protection: may be left out of the Table 2 NDE — insulation and jacketing still need periodic checks.", "Consider intermittent service and cycling into the range.", "Reinstate removed insulation as soon as possible."] },
  ] },
  { id: "special-circuits", number: 8, title: "Injection points, mixing points, deadlegs and small-bore piping", clauses: "5.9 · 5.10 · 6.6 · Fig. 1", blocks: [
    { kind: "list", items: [
      "Injection points: 3-year normal thickness limit; external by class; RT, UT scanning or close-grid UT; check quill integrity and orientation (5.10).",
      "Injection circuit: upstream greater of 300 mm or 3 diameters; downstream second change in flow direction or 7.6 m past the first, whichever is less; detailed examination 300 mm upstream to ≥ 10 diameters downstream.",
      "Mixing points: may be a separate circuit with different techniques and shorter intervals; review on any change (5.9).",
      "Deadlegs: track corrosive deadlegs separately; profile RT up to NPS 8, scanning UT or RT above; four quadrants on horizontal deadlegs that may not run full (6.6.2). No fixed universal interval.",
      "Small-bore: primary SBP as primary piping; Class 1–2 secondary SBP as primary without RBI; Class 3–4 secondary optional; insulated SBP follows the parent CUI practice (6.6.1).",
      "Vibrating SBP and threaded connections: assess periodically; consider design upgrade (6.6.4).",
    ] },
  ] },
  { id: "prd", number: 9, title: "Pressure-relieving devices", clauses: "6.7 · pp.54–55", blocks: [
    { kind: "table", head: ["Service", "Maximum interval"], rows: [["Typical process", "5 yr"], ["Clean, nonfouling, noncorrosive", "10 yr"], ["Rupture discs, vacuum breakers", "Based on service"]] },
    { kind: "text", text: "Longer intervals need documented experience or RBI. Pop-test as received before cleaning where possible. A fouled, stuck or failed device requires interval re-evaluation; unless the owner defines otherwise, a device is stuck if it has not relieved at 150% of set pressure." },
  ] },
  { id: "buried", number: 10, title: "Buried piping", clauses: "9.2 · Table 4 · pp.73–75", blocks: [
    { kind: "table", head: ["Soil resistivity", "Inspection (no effective CP)", "Leak test with CP", "Leak test without CP"], rows: [["< 2,000 Ω·cm", "5 yr", "5 yr", "2.5 yr"], ["2,000–10,000 Ω·cm", "10 yr", "10 yr", "5 yr"], ["> 10,000 Ω·cm", "15 yr", "15 yr", "7.5 yr"]] },
    { kind: "list", items: ["Surface surveillance of the route about every 6 months (9.2.1).", "Close-interval potential survey every 3–5 years where CP potentials are inconsistent on poorly coated pipe (9.2.2).", "Excavate 2.0–2.5 m at susceptible locations, full circumference; extend if damage is found; repair or replace if average wall is at or below minimum (9.2.5).", "Leak test with liquid at ≥ 110% of maximum operating pressure for 8 h, re-check at 4 h; a drop over 5% needs inspection (9.2.6)."] },
  ] },
  { id: "deferral", number: 11, title: "Deferral of inspections and repair recommendations", clauses: "7.13 · 7.14 · pp.63–64", blocks: [
    { kind: "formula", text: "Simplified deferral ≤ min(10% of interval, 6 months)" },
    { kind: "list", items: ["Not previously deferred; history supports it; inspector and operations consent; records updated before the original due date (7.13.2).", "Otherwise a documented risk-based deferral with FFS, damage rates, inspection effectiveness and approvals (7.13.3).", "Operating past the due date without a valid deferral is not permitted (7.13.1).", "Repair recommendation deferrals: inspector and inspection supervisor approval; piping must stay at or above minimum thickness throughout (7.14)."] },
  ] },
  { id: "repairs", number: 12, title: "Temporary repairs and pressure testing", clauses: "5.11 · 8.1.4 · 8.1.5 · 8.2.8 · 8.3", blocks: [
    { kind: "list", items: ["Temporary welded repairs and leak-sealing devices: permanent repair at the next opportunity unless the piping engineer approves and documents an extension.", "Buried pipe clamps are temporary; log location and date (9.3.2).", "Pressure tests are not part of routine inspection; normally required after alterations and major repairs; NDE may substitute with approval.", "Rerating needs a leak test unless a listed exception applies (8.3 d)."] },
    { kind: "note", text: "API 570 sets no general hydrotest interval and no fixed life for every temporary repair." },
  ] },
  { id: "cml", number: 13, title: "CML monitoring and data review", clauses: "5.6 · 6.5 · 7.1.3", blocks: [
    { kind: "list", items: ["Allocate CMLs by credible damage mechanisms; more for higher rates, consequence, localized corrosion and complexity (5.6).", "Point-to-point: each CML has its own rate, life and half-life interval (6.5.2).", "Circuit statistical analysis: never extend a CML past its projected minimum-thickness date; inspect worst-case CMLs at the next interval (6.5.3).", "Check whether ST differs significantly from LT and whether variability has grown (6.5.4).", "Verify suspected anomalies such as thickness gains or losses of 10% or more — an example, not an acceptance tolerance (6.5.5)."] },
  ] },
  { id: "damage", number: 14, title: "Damage mechanisms and interval revision triggers", clauses: "4.3.1 · 5.1.2 · 5.4.2 · 5.5.6 · 7.7", blocks: [
    { kind: "text", text: "Wall-loss remaining life is not the sole basis for cracking, creep, HTHA, fatigue, pitting, lining or deposit damage. Fatigue cracks can grow quickly once detectable; inspection alone cannot manage that risk." },
    { kind: "list", items: ["MOC, IOW exceedances, incidents and near misses (4.3.1.3–4.3.1.5).", "Changed damage mechanisms or rates (5.1.2, 7.1.2).", "Vibration, line movement, process upsets (5.5.6, 5.5.7).", "Wrong alloy found, low-silicon CS in sulfidation (5.12).", "Damage affecting load capacity: FFS or remove from service (7.7)."] },
  ] },
  { id: "mawp", number: 15, title: "MAWP and interval — Annex C", clauses: "7.5 · Annex C · pp.58, 79", blocks: [
    { kind: "formula", text: "t for MAWP = t actual − 2 × (CR × I)" },
    { kind: "text", text: "When MAWP is recalculated for continued service, deduct twice the loss expected before the next inspection. The Annex C example (NPS 16, 8.13 mm, 0.254 mm/yr) passes at 5 years (5.59 mm) and fails at 7 years (4.57 mm); the remedy is a shorter interval, confirming operating pressure stays below the new MAWP, or renewal." },
    { kind: "note", text: "Passing the half-life rule alone does not confirm MAWP for the interval. When the half-life governs and pressure thickness governs the minimum, this check lands exactly on the minimum." },
  ] },
  { id: "records", number: 16, title: "Records and reporting", clauses: "7.9 – 7.12 · pp.59–63", blocks: [
    { kind: "list", items: ["Inspection reports: date, next scheduled date, inspector, equipment ID, scope and results (7.9.2 b).", "Circuit records: class, special circuit type, rate and remaining life of the limiting point, maximum external and thickness intervals (7.9.5).", "Post approved reports to the IDMS within 90 days (7.9.7).", "Track repair recommendations and temporary repairs with due dates (7.10)."] },
  ] },
  { id: "procedure", number: 17, title: "Interval selection workflow", clauses: "5.1 · 6.3 · 7", blocks: [
    { kind: "list", items: ["Confirm applicability (1.1, 1.2) and credible damage mechanisms (5.1, 5.4).", "Without RBI: assign the class (6.3.4). With RBI: assess PoF and CoF (5.2, API 580).", "Calculate rates, minimum thickness and remaining life (7.1, 7.2, 7.6).", "Apply special requirements: CUI, injection/mixing points, deadlegs, SBP, buried, PRDs.", "Verify MAWP and fitness for the interval (7.5, 7.7, Annex C).", "Set separate external, thickness and special due dates; approve, record and review after each inspection."] },
  ] },
  { id: "certification", number: 18, title: "Inspector certification (Annex A)", clauses: "4.3.1.1(s) · Annex A", blocks: [
    { kind: "list", items: ["Annual near-vision test under owner-operator controls.", "Recertification every 3 years; at least 20% of time actively engaged.", "24 CPD hours for certifications expiring from 1 January 2025.", "Demonstrate knowledge of code revisions every 6 years."] },
  ] },
  { id: "discrepancies", number: 19, title: "Points noted in the 2024 edition", clauses: "Review notes", blocks: [
    { kind: "list", items: ["CUI upper CS limit printed as 177 °C in 5.8 and 175 °C in 6.4 (350 °F ≈ 176.7 °C).", "9.2.4 refers to 9.5, which is not present.", "Annex A listed as informative in the contents but normative on its page.", "Annex C Example 1 shows 3747 kPa for 550 psig (direct conversion ≈ 3792 kPa)."] },
    { kind: "note", text: "Check official API errata and interpretations before adopting these in controlled procedures." },
  ] },
] as const;
