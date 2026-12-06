/**
 * Original explanatory reference for API 653 inspection intervals.
 * Basis: API 653, 5th Edition (November 2014) with Addenda 1–4 and Errata 1–2
 * (through July 2025). Page numbers are printed code page numbers. Wording is
 * original; no standards text or tables are reproduced verbatim.
 */
export type Api653ReferenceBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "formula"; text: string }
  | { kind: "note"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] };

export interface Api653ReferenceSection { id: string; number: number; title: string; clauses: string; blocks: Api653ReferenceBlock[] }

export const API653_INTERVAL_REFERENCE: readonly Api653ReferenceSection[] = [
  { id: "intervals", number: 1, title: "Maximum inspection intervals", clauses: "6.3 · 6.4 · pp.6-1 to 6-5", blocks: [
    { kind: "table", head: ["Inspection", "Maximum interval", "Clause"], rows: [
      ["Routine in-service (owner personnel)", "1 month", "6.3.1.2"],
      ["External visual (authorized inspector)", "min(5 yr, RCA/4N)", "6.3.2.1"],
      ["Shell UT — rate unknown", "5 yr", "6.3.3.2(a)"],
      ["Shell UT — rate known", "min(15 yr, RCA/2N)", "6.3.3.2(b)"],
      ["Initial internal", "10 yr + Table 6.1 credits; ≤ 20 yr (no RPB) / 30 yr (RPB)", "6.4.2.1.1"],
      ["Subsequent internal — corrosion rate", "To the MRT limit; ≤ 20 yr (no RPB) / 30 yr (RPB)", "6.4.2.2.1"],
      ["Subsequent internal — RBI", "By RBI; RBI reviewed ≤ 10 yr", "6.4.2.2.2"],
      ["Standard internal deferral", "min(10% of interval, 12 months)", "6.4.3.1"],
    ] },
    { kind: "note", text: "RCA is measured shell thickness minus minimum required thickness; N is the shell corrosion rate. The tank's shortest interval across components governs." },
  ] },
  { id: "routine-external", number: 2, title: "Routine and external inspections", clauses: "6.2 · 6.3.1 · 6.3.2 · pp.6-1 to 6-2", blocks: [
    { kind: "list", items: ["Monthly close visual from the ground by owner personnel: leaks, distortion, settlement, corrosion, foundation, coatings, insulation and appurtenances (6.3.1).", "External inspection by an authorized inspector at least every 5 years or RCA/4N, whichever is less; the tank may be in service (6.3.2.1).", "Insulation removed only as far as needed (6.3.2.2); check grounding shunts and cable connections (6.3.2.3).", "Interval factors include product, rates, corrosion prevention, location, leak detection, fill cycling, service changes and double bottoms; jurisdictions may set their own (6.2)."] },
  ] },
  { id: "shell", number: 3, title: "Shell ultrasonic thickness inspection", clauses: "6.3.3 · 4.3 · p.6-2", blocks: [
    { kind: "formula", text: "I UT = min(RCA ÷ 2N, 15)   (rate known)" },
    { kind: "formula", text: "I external = min(RCA ÷ 4N, 5)" },
    { kind: "text", text: "When the rate is unknown the UT interval is 5 years; a rate may be estimated from similar-service tanks measured at intervals of 5 years or less. An out-of-service internal shell inspection can replace the external UT programme when its interval is no longer than RCA/2N (6.3.3.3)." },
    { kind: "note", text: "Worked check: RCA 3.0 mm, N 0.25 mm/yr → external min(5, 3.0) = 3.0 yr; UT min(15, 6.0) = 6.0 yr." },
  ] },
  { id: "bottom", number: 4, title: "Bottom minimum remaining thickness (MRT)", clauses: "4.4.5 · Table 4.4 · pp.4-17 to 4-19", blocks: [
    { kind: "formula", text: "MRT = min(RTbc, RTip) − Or × (StPr + UPr)" },
    { kind: "list", items: ["Or is the interval to the next internal inspection, not beyond 6.4.2 limits.", "StPr = 0 for coated areas if coating life ≥ Or; UPr = 0 where cathodic protection is effective.", "MFL-scanned areas without effective CP use the lesser of the MFL threshold and unrepaired minimum for UPr.", "Non-welded repairs (coatings, caulking, epoxy, bolting) cannot raise RTip or RTbc.", "If MRT falls below Table 4.4 (or RBI-accepted) limits, line, repair, replace or shorten the interval (4.4.5.3)."] },
    { kind: "table", head: ["Bottom / foundation design", "Minimum at next inspection"], rows: [["No leak detection and containment", "2.54 mm (0.10 in.)"], ["Leak detection and containment", "1.27 mm (0.05 in.)"], ["Reinforced lining > 1.27 mm per API 652", "1.27 mm (0.05 in.)"]] },
    { kind: "list", items: ["Critical zone (within 75 mm of the shell): smaller of 3 mm or 50% of lower course t min, not below 2.5 mm; no averaging (4.4.5.4).", "Projection beyond the shell ≥ 10 mm and ≥ 2.5 mm thick at the weld toe (4.4.5.7).", "Annular ring: Table 4.5 (SG < 1.0) or API 650 Table 5.1 (SG ≥ 1.0) plus corrosion allowance (4.4.6)."] },
  ] },
  { id: "initial", number: 5, title: "Initial internal inspection — Table 6.1 credits", clauses: "6.4.2.1 · Table 6.1 · pp.6-3 to 6-4", blocks: [
    { kind: "table", head: ["Safeguard", "Credit"], rows: [["Thick-film reinforced lining (API RP 652)", "+5 yr"], ["Thin-film or unreinforced thick-film lining", "+2 yr"], ["Soil-side cathodic protection (API RP 651)", "+5 yr"], ["Release prevention barrier (API 650 Annex I)", "+10 yr"], ["Initial bottom thickness above 6.0 mm", "+(t − 6.0) ÷ 0.375 mm/yr (or Annex H rate)"], ["Stainless bottom (Annex SC with S or X), low risk", "+10 yr"]] },
    { kind: "text", text: "Credits are cumulative on a 10-year base, capped at 20 years without an RPB or 30 with one. Table 4.4 limits do not apply when setting the initial interval this way. RBI may instead set the initial date (6.4.2.1.2)." },
    { kind: "text", text: "A new bottom may use the subsequent rules if previous-bottom data applies, rates are not expected to be higher, a storage tank engineer or specialist verifies it, and the owner follows 6.4.2.2." },
    { kind: "note", text: "Code example: 8 mm bottom, RPB and reinforced lining → 10 + 5 + 10 + thickness credit. The printed SI credit is 5.2 yr; (8 − 6) ÷ 0.375 = 5.33 yr, and the 29.2-yr total uses the USC credit." },
  ] },
  { id: "subsequent", number: 6, title: "Subsequent internal inspection", clauses: "6.4.2.2.1 · p.6-5", blocks: [
    { kind: "formula", text: "Or max = [min(RTbc, RTip) − MRT limit] ÷ (StPr + UPr), ≤ 20 yr (no RPB) / 30 yr (RPB)" },
    { kind: "text", text: "There is no half-life rule as in API 510/570: the interval runs to the point where MRT reaches its limit. Understand the effectiveness of the techniques used to measure the rates. On a change of service, rates may come from an Annex H similar-service assessment." },
  ] },
  { id: "rbi", number: 7, title: "Risk-based inspection for tanks", clauses: "6.4.2.1.2 · 6.4.2.2.2 · pp.6-4 to 6-7", blocks: [
    { kind: "list", items: ["Per API RP 580 with the tank-specific likelihood (6.4.2.2.2.1) and consequence (6.4.2.2.2.2) factors.", "Team with inspection and engineering expertise; reviewed and approved at least every 10 years.", "Methodology validated by an entity external to the assessment team.", "Rates only from high or medium effectiveness inspection — not spot UT.", "Initial RBI interval may exceed 10 but not 20 (no RPB) / 30 (RPB) years, except for viscous products solidifying below 43 °C or non-hazardous products.", "Remove from service when risk exceeds the owner's criteria; API does not recommend running bottoms to failure."] },
  ] },
  { id: "deferral", number: 8, title: "Internal inspection deferral", clauses: "6.4.3 · pp.6-7 to 6-8", blocks: [
    { kind: "formula", text: "Standard deferral ≤ min(10% of interval, 12 months)" },
    { kind: "list", items: ["All ten conditions of 6.4.3.1 (a)–(j) must be met, including an external inspection within 12 months before the due date, written inspector and owner agreement, CP operating per RP 651 and records updated before the due date.", "Risk-based deferral revisits the RBI for the extension (6.4.3.2).", "Applies to calendar-based internal due dates; check regulatory requirements."] },
    { kind: "note", text: "API 510 and API 570 simplified deferrals are limited to 6 months; API 653 allows up to 12 months." },
  ] },
  { id: "alternatives", number: 9, title: "In-service and external alternatives for the bottom", clauses: "6.4.1.2 · 6.5", blocks: [
    { kind: "list", items: ["Where the internal inspection is only for bottom condition, robotic UT and other on-stream methods with integrity methods of 4.4.1 may be used; electromagnetic methods may supplement (6.4.1.2).", "Where construction allows, bottom thickness may be measured from outside; other maintenance needs may still require internal inspection. Document in the permanent record (6.5)."] },
  ] },
  { id: "roof", number: 10, title: "Roofs", clauses: "4.2 · p.4-1", blocks: [
    { kind: "list", items: ["Repair or replace roof plates averaging under 2.2 mm in any 250 × 250 mm area, or with holes (4.2.1.2).", "No separate roof interval: roof condition is covered by the monthly and external inspections.", "Floating roofs: seals, drains, legs and supports; regulatory seal inspection intervals apply."] },
  ] },
  { id: "similar-service", number: 11, title: "Change of service and similar service (Annex H)", clauses: "6.2.1(l) · 6.4.2.2.1 · Annex H", blocks: [
    { kind: "list", items: ["Re-establish intervals when service, water bottoms or operating mode change.", "Annex H similar-service data can set rates for a new or changed service and the Table 6.1 thickness credit.", "Review shell t min (specific gravity), brittle fracture and venting for the new product."] },
  ] },
  { id: "records", number: 12, title: "Records, reports and other limits", clauses: "6.8 · 6.9 · 4.5 · 5 · Annex B", blocks: [
    { kind: "list", items: ["Keep construction, inspection history and repair/alteration records (6.8).", "Reports give thickness, rates, remaining life, recommended intervals and repairs (6.9).", "Settlement (Annex B), foundation (4.5) and brittle fracture (Section 5) can require action irrespective of calculated life."] },
  ] },
  { id: "discrepancies", number: 13, title: "Review notes on the 2025 copy", clauses: "Review notes", blocks: [
    { kind: "list", items: ["The 2025 document is the 5th Edition (2014) with Addenda 1–4 and Errata 1–2, not a new edition.", "Table 6.1 example SI credit printed 5.2 yr; (8 − 6) ÷ 0.375 = 5.33 yr.", "4.4.5.4 refers to the critical zone in 3.10; the definition is in 3.11.", "Table 4.4a uses 2.54 mm while the critical-zone floor is 2.5 mm; evaluate both.", "Annex G is intentionally blank but the contents still list Tables G.1–G.5."] },
  ] },
] as const;
