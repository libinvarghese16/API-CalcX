/**
 * Original explanatory reference for API 510 inspection intervals.
 * Basis: API 510, 11th Edition (October 2022). Page numbers are printed code
 * page numbers. Wording is original; no standards text or tables are
 * reproduced verbatim. Errata and official interpretations are not verified.
 */
export type Api510ReferenceBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "formula"; text: string }
  | { kind: "note"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] };

export interface Api510ReferenceSection { id: string; number: number; title: string; clauses: string; blocks: Api510ReferenceBlock[] }

export const API510_INTERVAL_REFERENCE: readonly Api510ReferenceSection[] = [
  { id: "intervals", number: 1, title: "Maximum inspection intervals", clauses: "6.3 · 6.4 · 6.5 · 6.6 · pp.37–40", blocks: [
    { kind: "table", head: ["Inspection", "Without RBI", "With RBI"], rows: [
      ["External visual", "min(5 yr, internal/on-stream interval)", "≤ 10 yr"],
      ["Internal / on-stream", "min(½ RL, 10 yr)", "May exceed 10 yr"],
      ["Thickness measurement", "min(½ RL, 10 yr)", "By the RBI assessment"],
      ["RL below 4 years", "May use full RL, max 2 yr", "—"],
      ["Projected MAWP method", "≤ 10 yr", "—"],
      ["PRD — typical service", "5 yr", "Longer if justified"],
      ["PRD — clean, nonfouling", "10 yr", "Longer if justified"],
    ] },
    { kind: "note", text: "Unlike API 570, API 510 has no piping-style service classes, and the external interval is also limited by the internal/on-stream interval." },
  ] },
  { id: "half-life", number: 2, title: "Interval without RBI — half-life rule and short-life exception", clauses: "6.5.1.1 · 6.5.1.2 · 6.4.1 · p.37", blocks: [
    { kind: "formula", text: "I internal = I thickness = min(RL ÷ 2, 10)" },
    { kind: "formula", text: "I external = min(5, I internal)" },
    { kind: "text", text: "When remaining life is under 4 years the interval may be the full remaining life, up to 2 years: I = min(RL, 2). This is permitted, not mandatory." },
    { kind: "text", text: "Where thinning can be detected or monitored externally, an internal inspection is not required at half the remaining life; thickness intervals still apply." },
    { kind: "table", head: ["RL", "Internal / UT", "External"], rows: [["40", "10", "5"], ["18", "9", "5"], ["15", "7.5", "5"], ["10", "5", "5"], ["8", "4", "4"], ["6", "3", "3"], ["4", "2", "2"]] },
  ] },
  { id: "rbi", number: 3, title: "Intervals using RBI", clauses: "1.2.3 · 5.2 · 6.3 · pp.20–21, 37", blocks: [
    { kind: "list", items: ["Must meet API RP 580 minimum requirements; API RP 581 gives a method (5.2.1).", "Assess probability and consequence; document fully (5.2.2–5.2.4).", "Update after each inspection, after significant process or hardware changes, and after unexpected failures or findings (5.2.5).", "May exceed the half-life, 10-year and 5-year limits; RBI external interval shall not exceed 10 years (6.3.1).", "If internal/on-stream exceeds 10 years, engineer and inspector review and approve the RBI at least every 10 years (6.3.2).", "When extending, review PRD history and potential fouling (6.3.3)."] },
  ] },
  { id: "rates", number: 4, title: "Corrosion rate, remaining life and required thickness", clauses: "7.1 · 7.2 · 7.6 · pp.42–44, 47", blocks: [
    { kind: "formula", text: "CR(LT) = (t initial − t actual) ÷ years between" },
    { kind: "formula", text: "CR(ST) = (t previous − t actual) ÷ years between" },
    { kind: "formula", text: "RL = (t actual − t required) ÷ CR" },
    { kind: "text", text: "The inspector, with a corrosion specialist, selects the rate that best reflects current conditions, considering local vs general corrosion, impingement, process changes, scale, stagnant areas, IOW history and episodic events (7.1.1.2). API 510 does not require the higher rate in every case; this calculator uses the higher rate." },
    { kind: "text", text: "Required thickness excludes corrosion allowance and mill tolerance and covers pressure, mechanical and structural loads (3.1.72, 7.6). Statistical analysis is allowed if documented, but may not suit random localized corrosion (7.2.2). Validate data before use (7.2.3)." },
  ] },
  { id: "mawp", number: 5, title: "Projected MAWP and the alternative interval method", clauses: "6.5.1.5 · 7.3 · pp.38, 44–45", blocks: [
    { kind: "formula", text: "t for MAWP = t actual − 2 × (CR × I)" },
    { kind: "text", text: "MAWP for continued use is computed with the construction code using that thickness, and may not exceed the original MAWP unless rerated (7.3.1, 7.3.3)." },
    { kind: "text", text: "Alternative interval (6.5.1.5): choose an interval, deduct the expected loss and recompute MAWP for each component. The interval is acceptable while the limiting component stays at or above the lower of nameplate or rerated MAWP plus static head. Maximum 10 years without RBI." },
    { kind: "note", text: "Worked check: R 1000 mm, t 12.00 mm, CR 0.20 mm/yr, S 138 MPa, E 1.0, I 5 yr → t 10.00 mm → MAWP ≈ 1.372 MPa ≥ 1.200 MPa." },
  ] },
  { id: "on-stream", number: 6, title: "On-stream inspection in lieu of internal", clauses: "6.5.2 · 6.5.3 · 6.5.4 · pp.38–39", blocks: [
    { kind: "text", text: "Allowed at the inspector's discretion when entry is physically impossible, or when all seven conditions hold:" },
    { kind: "list", items: ["General corrosion rate below 0.125 mm/yr.", "Remaining life over 10 years.", "Corrosive character set by at least 5 years of same or similar service.", "No questionable condition at the external inspection.", "Shell below the creep-rupture range.", "Not subject to environmental cracking or hydrogen damage.", "No nonintegrally bonded liner (strip or plate lining)."] },
    { kind: "text", text: "If not met, the next inspection is internal, unless RBI shows acceptable risk with effective external NDE (6.5.2.2). The plan must specify NDE type and extent with access to heads, shell and nozzles (6.5.2.3)." },
    { kind: "text", text: "Same-service trains may use one (worst-case) internally inspected vessel as representative when no contaminants enter mid-train, conditions are the same and history is sufficient — not for cracking or hydrogen damage (6.5.3). Multizone vessels may set intervals per zone (6.5.4)." },
  ] },
  { id: "new-service", number: 7, title: "New vessels and changes in service", clauses: "6.2 · 7.1.2 · pp.36–37, 43–44", blocks: [
    { kind: "list", items: ["Inspect at installation and take baseline CML readings; no internal field inspection needed with complete manufacturer documentation (6.2.1).", "Service change: set intervals for the new conditions; ownership and location change: internal and external inspection before reuse (6.2.2).", "Rate for new service from same-service data, UT sensors, a specialist or published data; if none can be applied with confidence, measure wall loss after 6 months (7.1.2)."] },
  ] },
  { id: "linings", number: 8, title: "Internal deposits and linings", clauses: "5.5.2.3 · 5.5.3.2(f) · 6.5.2.1(b)(7)", blocks: [
    { kind: "list", items: ["Examine linings thoroughly; removal not needed if in good condition with no reason to suspect damage.", "Remove locally where damaged, bulged or cracked to check the substrate; consider external NDE.", "Decide on deposit removal with a corrosion specialist.", "Strip or plate linings bar the conventional on-stream substitution; confirm the bonding arrangement of other liners (e.g. rubber) before claiming it."] },
    { kind: "note", text: "No separate fixed interval exists for rubber-lined vessels; neither the lining nor a low shell rate alone justifies 10 years." },
  ] },
  { id: "cui", number: 9, title: "Corrosion under insulation and fireproofing", clauses: "5.5.6 · pp.27–28", blocks: [
    { kind: "table", head: ["Material", "Susceptible range"], rows: [["Carbon / low-alloy steel", "−12 °C to 177 °C"], ["Austenitic stainless steel", "60 °C to 177 °C"], ["Duplex stainless steel", "138 °C to 177 °C"]] },
    { kind: "list", items: ["Include intermittent service and penetrations that run inside the range.", "Typical locations: above rings, nozzles and manways, clips and supports, damaged insulation, failed caulking, top and bottom heads.", "Removal extent depends on consequence, history, insulation condition, leakage, coating age and NDE capability. No percentage table in API 510.", "If CUI is found, inspect the other susceptible areas.", "Fireproofing: check for spalling, cracking, bulging and rust staining (CUF)."] },
  ] },
  { id: "noncontinuous", number: 10, title: "Noncontinuous, idle and exempt vessels", clauses: "6.4.2 · 6.5.1.4 · 6.5.1.6", blocks: [
    { kind: "list", items: ["Internal/on-stream intervals may count operating years if the idle vessel is isolated and not exposed to a corrosive environment (6.5.1.4).", "External intervals stay calendar-based (6.4.2).", "Exemption from internal inspection and corrosion monitoring needs a documented corrosion SME finding of no credible internal damage; external inspection is still required (6.5.1.6)."] },
  ] },
  { id: "buried", number: 11, title: "Buried vessels", clauses: "5.5.4.2 · p.26", blocks: [
    { kind: "text", text: "The interval is set from CP effectiveness and corrosion data from connecting piping, buried coupons, the vessel itself or a similar vessel. Consider coating life, backfill and CP; internal scanning UT can monitor external corrosion." },
    { kind: "note", text: "API 570 soil-resistivity intervals (Table 4) do not apply to buried vessels." },
  ] },
  { id: "prd", number: 12, title: "Pressure-relieving devices", clauses: "6.6 · pp.39–41", blocks: [
    { kind: "list", items: ["Typical process service: 5 yr; clean, nonfouling and noncorrosive: 10 yr; longer with documented experience or RBI (6.6.3.2).", "Rupture discs and vacuum breakers: by service (6.6.3.1).", "Pop-test as received before cleaning (6.6.3.3).", "Fouled, stuck or failed devices: re-evaluate the interval and investigate per API 585 (6.6.3.4).", "Full visual on-stream check after reinstallation, before start-up (6.6.3.5)."] },
    { kind: "note", text: "API 510 does not define 'stuck' as 150% of set pressure (that criterion is in API 570)." },
  ] },
  { id: "deferral", number: 13, title: "Deferral of inspections and repair recommendations", clauses: "6.7 · 6.8 · 6.9 · pp.41–42", blocks: [
    { kind: "formula", text: "Simplified deferral ≤ min(10% of interval, 6 months)" },
    { kind: "list", items: ["Not previously deferred; history supports it; inspector and operations consent; records updated before the original due date (6.7.2).", "Otherwise a documented risk-based deferral (6.7.3).", "Operating past the due date without a valid deferral is not permitted (6.7.1).", "Repair recommendation deferrals need the inspector and inspection supervisor; stay above minimum thickness throughout (6.8)."] },
  ] },
  { id: "ffs", number: 14, title: "Corroded regions, pitting and FFS", clauses: "7.4 · 7.5 · pp.45–47", blocks: [
    { kind: "list", items: ["Widely scattered pits may be ignored if remaining metal is over ½ t required and over 1.6 mm, pit area deeper than CA ≤ 45 cm² in any 20 cm circle, and pit diameters along any 20 cm line ≤ 5 cm (7.4.3).", "Corrosion away from welds may use E = 1.0 (7.4.5).", "Head central regions use the hemispherical formula with crown radius or K1·D (7.4.6).", "Damage affecting load capacity is evaluated for continued service by FFS (7.5)."] },
  ] },
  { id: "damage", number: 15, title: "Damage mechanisms and interval revision triggers", clauses: "4.1 · 5.1.2 · 5.4 · 6.5.1.3", blocks: [
    { kind: "list", items: ["Plan for all credible mechanisms: thinning, cracking, HTHA, creep, embrittlement, blistering (5.4.1).", "Cyclic service (coke drums, mole sieves, PSA): fatigue-focused plan (5.4.4).", "HF alkylation: API RP 751 (5.4.5).", "Over 50 mm wall: set MAT and start-up/shutdown procedures (5.4.6).", "Revise on MOC, IOW exceedance, incidents, unstable rates, service change, failed PRDs and temporary repairs (4.1.3–4.1.5, 6.5.1.3)."] },
    { kind: "note", text: "Where rates stay unstable, frequent inspection can be riskier than replacement, upgrade or continuous monitoring (6.5.1.3)." },
  ] },
  { id: "ep", number: 16, title: "Section 9 — Exploration and production vessels", clauses: "1.2.1 · 9 · pp.61–66", blocks: [
    { kind: "table", head: ["Category", "On-stream / internal interval"], rows: [["Higher risk", "min(½ RL, 10 yr); RL < 4: full RL up to 2 yr"], ["Lower risk", "min(¾ RL, 15 yr)"], ["Air receiver (non-portable)", "≤ 5 yr unless RBI"], ["Portable well-test vessel", "Once per 3 yr of use"]] },
    { kind: "list", items: ["Optional alternative to Section 6 at the owner-operator's choice.", "External inspection at each on-stream/internal inspection or sooner.", "Define and document risk classes; without them, higher-risk rules apply.", "Leaks or deterioration between inspections trigger an inspection and a class interval review."] },
  ] },
  { id: "records", number: 17, title: "Records, temporary repairs and pressure testing", clauses: "5.8 · 7.8 · 8.2", blocks: [
    { kind: "list", items: ["Reports: dates, next due date, inspector, equipment ID, scope, results (7.8.2 b); post approved results within 90 days (7.8.4).", "Temporary repairs: document location, details, calculations, future inspection and permanent repair date; replace at the next opportunity unless the engineer and inspector approve longer (8.2.1).", "Pressure tests are not routine; normally after alterations and major repairs; Div. 1 test 1.3 × MAWP × stress ratio (1999 addendum and later) (5.8)."] },
  ] },
  { id: "discrepancies", number: 18, title: "Review notes on the source document", clauses: "Review notes", blocks: [
    { kind: "list", items: ["The source document said Section 9 and Annex E were missing; the full 83-page 2022 edition includes both, so E&P rules are included here.", "Deferral is defined in 3.1.19 with a reference to 6.6.3.5; the deferral rules themselves are in 6.7.", "Errata 1 (March 2023) was not verified against the PDF supplied."] },
  ] },
] as const;
