/**
 * API 653 inspection interval findings (5th Edition, November 2014, through
 * Addendum 4, July 2025).
 *
 * Additive, read-only evaluation layer. It consumes the existing API 653
 * component results (remaining corrosion allowance, rates, remaining life) and
 * never changes a value produced by the component calculators. All text is
 * original explanatory wording with clause citations.
 */

export type Api653IntervalComponent = "shell" | "nozzle" | "bottom" | "annular" | "roof";
export type Api653IntervalBasis = "conventional" | "rbi";
export type Api653InternalStage = "initial" | "subsequent";
export type Api653BottomLining = "none" | "thin-film" | "reinforced";
export type Api653FindingSeverity = "pass" | "review" | "info" | "record" | "stop";

export const API653_DEFERRAL_CONDITIONS: readonly { id: string; clause: string; label: string }[] = [
  { id: "a", clause: "6.4.3.1(a)", label: "Current internal due date not previously deferred" },
  { id: "b", clause: "6.4.3.1(b)", label: "Extension within 10% of the interval or 12 months, whichever is less" },
  { id: "c", clause: "6.4.3.1(c)", label: "Previous internal inspection and repairs to API 653 (or built to API 650 for the initial interval)" },
  { id: "d", clause: "6.4.3.1(d)", label: "Operating conditions and internal, external and monthly inspections support deferral" },
  { id: "e", clause: "6.4.3.1(e)", label: "Written agreement of the authorized inspector and owner/operator" },
  { id: "f", clause: "6.4.3.1(f)", label: "Regulatory floating-roof seal inspection intervals met" },
  { id: "g", clause: "6.4.3.1(g)", label: "Cathodic protection (if present) operating per API RP 651" },
  { id: "h", clause: "6.4.3.1(h)", label: "API 653 external inspection done within 12 months before the internal due date" },
  { id: "i", clause: "6.4.3.1(i)", label: "Valid reason and assessment of alternatives documented" },
  { id: "j", clause: "6.4.3.1(j)", label: "Tank records updated before operating past the due date" },
] as const;

export interface Api653IntervalSelections {
  basis: Api653IntervalBasis;
  internalStage: Api653InternalStage;
  releasePreventionBarrier: boolean;
  lining: Api653BottomLining;
  cathodicProtection: boolean;
  stainlessBottom: boolean;
  /** Corrosion rate for the Table 6.1 thickness credit, mm/yr. Blank = 0.375. */
  creditRateMmPerYear: string;
  /** Initial bottom thickness for the Table 6.1 credit, mm. Blank = original thickness from the calculator. */
  initialBottomThicknessMm: string;
  /** Table 6.1 (v) initial-thickness credit is applied only when selected. */
  thicknessCredit: boolean;
  newBottomWithHistory: boolean;
  productExemptFromCap: boolean;
  shellRateUnknown: boolean;
  inServiceBottomInspection: boolean;
  externalBottomAccess: boolean;
  insulated: boolean;
  changeOfService: boolean;
  floatingRoof: boolean;
  deferralChecks: string[];
}

export function createApi653IntervalSelections(): Api653IntervalSelections {
  return {
    basis: "conventional",
    internalStage: "subsequent",
    releasePreventionBarrier: false,
    lining: "none",
    cathodicProtection: false,
    stainlessBottom: false,
    creditRateMmPerYear: "",
    initialBottomThicknessMm: "",
    thicknessCredit: false,
    newBottomWithHistory: false,
    productExemptFromCap: false,
    shellRateUnknown: false,
    inServiceBottomInspection: false,
    externalBottomAccess: false,
    insulated: false,
    changeOfService: false,
    floatingRoof: false,
    deferralChecks: [],
  };
}

/** Rebuilds saved or imported selections, keeping only known values. */
export function normalizeApi653IntervalSelections(raw: unknown): Api653IntervalSelections | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const source = raw as Record<string, unknown>;
  const base = createApi653IntervalSelections();
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? value as T : fallback);
  const flag = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
  const text = (value: unknown, fallback: string): string => (typeof value === "string" && value.length <= 16 ? value : fallback);
  const ids = new Set(API653_DEFERRAL_CONDITIONS.map((condition) => condition.id));
  return {
    basis: pick(source.basis, ["conventional", "rbi"] as const, base.basis),
    internalStage: pick(source.internalStage, ["initial", "subsequent"] as const, base.internalStage),
    releasePreventionBarrier: flag(source.releasePreventionBarrier, base.releasePreventionBarrier),
    lining: pick(source.lining, ["none", "thin-film", "reinforced"] as const, base.lining),
    cathodicProtection: flag(source.cathodicProtection, base.cathodicProtection),
    stainlessBottom: flag(source.stainlessBottom, base.stainlessBottom),
    creditRateMmPerYear: text(source.creditRateMmPerYear, base.creditRateMmPerYear),
    initialBottomThicknessMm: text(source.initialBottomThicknessMm, base.initialBottomThicknessMm),
    thicknessCredit: flag(source.thicknessCredit, base.thicknessCredit),
    newBottomWithHistory: flag(source.newBottomWithHistory, base.newBottomWithHistory),
    productExemptFromCap: flag(source.productExemptFromCap, base.productExemptFromCap),
    shellRateUnknown: flag(source.shellRateUnknown, base.shellRateUnknown),
    inServiceBottomInspection: flag(source.inServiceBottomInspection, base.inServiceBottomInspection),
    externalBottomAccess: flag(source.externalBottomAccess, base.externalBottomAccess),
    insulated: flag(source.insulated, base.insulated),
    changeOfService: flag(source.changeOfService, base.changeOfService),
    floatingRoof: flag(source.floatingRoof, base.floatingRoof),
    deferralChecks: Array.isArray(source.deferralChecks) ? source.deferralChecks.filter((id): id is string => typeof id === "string" && ids.has(id)) : [],
  };
}

/** Values read from the existing API 653 component result. Nothing here is recalculated. */
export interface Api653IntervalContext {
  ok: boolean;
  component: Api653IntervalComponent;
  componentLabel: string;
  /** Governing element (course / nozzle) wording for messages, e.g. "Course 1". */
  governingLabel: string;
  actualThicknessMm: number;
  minimumThicknessMm: number;
  originalThicknessMm: number;
  previousThicknessMm: number;
  /** Remaining life to the governing minimum; Infinity when open-ended (no measurable rate). */
  remainingLifeYears: number;
  governingRateMmPerYear: number;
  longTermRateMmPerYear: number;
  shortTermRateMmPerYear: number;
  longRateAvailable: boolean;
  shortRateAvailable: boolean;
  /** True when the record has a previous inspection (the component is not at its first service interval). */
  inServiceHistory?: boolean;
  /** Bottom critical zone (4.4.5.4): measured thickness and minimum at the next inspection, mm. */
  criticalZone?: { actualMm: number; minimumMm: number } | null;
}

/** Life of the critical zone at the bottom rate (app assumption: same combined rate as the general bottom). */
function criticalZoneLife(context: Api653IntervalContext, rate: number): number | null {
  const zone = context.criticalZone;
  if (!zone || !(zone.actualMm > 0) || !(zone.minimumMm > 0)) return null;
  const margin = zone.actualMm - zone.minimumMm;
  if (margin <= 0) return 0;
  return rate > 0 ? margin / rate : null;
}


export type Api653IntervalState = "incomplete" | "below-minimum" | "acceptable" | "acceptable-review" | "action-required" | "rbi";
export type Api653GoverningTerm = "rca-4n" | "five-year" | "rca-2n" | "fifteen-year" | "rate-unknown" | "initial-table-6-1" | "initial-cap" | "initial-bottom-life" | "bottom-life" | "critical-zone" | "subsequent-cap" | "rbi" | "none";

export interface Api653IntervalFinding { id: string; severity: Api653FindingSeverity; title: string; detail: string; clauses: string }
export interface Api653IntervalDerivationRow { label: string; rule: string; value: string; clause: string; governing?: boolean }
export interface Api653InitialCredit { label: string; years: number; clause: string }

export interface Api653IntervalEvaluation {
  state: Api653IntervalState;
  remainingLifeYears: number | null;
  remainingLifeOpenEnded: boolean;
  routineMonths: number;
  externalIntervalYears: number | null;
  externalGoverning: Api653GoverningTerm;
  utIntervalYears: number | null;
  utGoverning: Api653GoverningTerm;
  internalIntervalYears: number | null;
  internalGoverning: Api653GoverningTerm;
  internalCapYears: number;
  initialCredits: Api653InitialCredit[];
  projectedMrtMm: number | null;
  maxStandardDeferralMonths: number | null;
  deferralEligible: boolean;
  derivation: Api653IntervalDerivationRow[];
  findings: Api653IntervalFinding[];
  notApplicable: string[];
  relevantReferenceIds: string[];
}

export const API653_RATE_DIFFERENCE_SCREEN = 0.25;
const DEFAULT_CREDIT_RATE = 0.375;
const fmt = (value: number, digits = 2): string => (Number.isFinite(value) ? Number(value.toFixed(digits)).toString() : "—");
const finite = (value: number): number => (Number.isFinite(value) ? value : 0);
const parse = (value: string): number | null => (value.trim() && Number.isFinite(Number(value)) ? Number(value) : null);

export function addMonthsToYearMonth653(year: number, month: number, monthsToAdd: number): { year: number; month: number } {
  const index = (year * 12) + (month - 1) + Math.round(monthsToAdd);
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Table 6.1 initial internal inspection credits (cumulative). */
export function api653InitialCredits(selections: Api653IntervalSelections, initialThicknessMm: number): Api653InitialCredit[] {
  const credits: Api653InitialCredit[] = [];
  if (selections.lining === "reinforced") credits.push({ label: "Thick-film reinforced lining (API RP 652)", years: 5, clause: "Table 6.1 (i)" });
  if (selections.lining === "thin-film") credits.push({ label: "Thin-film or unreinforced thick-film lining (API RP 652)", years: 2, clause: "Table 6.1 (ii)" });
  if (selections.cathodicProtection) credits.push({ label: "Soil-side cathodic protection (API RP 651)", years: 5, clause: "Table 6.1 (iii)" });
  if (selections.releasePreventionBarrier) credits.push({ label: "Release prevention barrier (API 650 Annex I)", years: 10, clause: "Table 6.1 (iv)" });
  const rate = parse(selections.creditRateMmPerYear) ?? DEFAULT_CREDIT_RATE;
  if (selections.thicknessCredit && initialThicknessMm > 6 && rate > 0) credits.push({ label: `Initial bottom thickness credit (${fmt(initialThicknessMm)} − 6.0) ÷ ${fmt(rate, 3)}`, years: (initialThicknessMm - 6) / rate, clause: "Table 6.1 (v)" });
  if (selections.stainlessBottom) credits.push({ label: "Stainless steel bottom (Annex SC with S or X), low-risk environments", years: 10, clause: "Table 6.1 (vi)" });
  return credits;
}

export function evaluateApi653InspectionInterval(context: Api653IntervalContext, selections: Api653IntervalSelections): Api653IntervalEvaluation {
  const findings: Api653IntervalFinding[] = [];
  const notApplicable: string[] = [];
  const derivation: Api653IntervalDerivationRow[] = [];
  const references = new Set<string>(["intervals", "routine-external", "records"]);
  const { component } = context;
  const isShellType = component === "shell" || component === "nozzle";
  const isBottomType = component === "bottom" || component === "annular";
  const rate = Math.max(finite(context.governingRateMmPerYear), 0);
  const ready = context.ok && context.actualThicknessMm > 0 && context.minimumThicknessMm > 0;
  const rca = ready ? context.actualThicknessMm - context.minimumThicknessMm : 0;
  const belowMinimum = ready && rca <= 0;
  const openEnded = ready && !belowMinimum && (rate <= 0 || context.remainingLifeYears === Number.POSITIVE_INFINITY);
  const remainingLifeYears = ready && !belowMinimum && !openEnded ? Math.max(finite(context.remainingLifeYears), 0) : null;
  const rbi = selections.basis === "rbi";
  const internalCapYears = selections.releasePreventionBarrier ? 30 : 20;

  let state: Api653IntervalState = !ready ? "incomplete" : belowMinimum ? "below-minimum" : "acceptable";

  // External visual (6.3.2.1): min(5, RCA/4N) from the shell; other components carry 5 yr and a pointer to the shell.
  let externalIntervalYears: number | null = null;
  let externalGoverning: Api653GoverningTerm = "none";
  let utIntervalYears: number | null = null;
  let utGoverning: Api653GoverningTerm = "none";
  if (state === "acceptable") {
    if (isShellType && rate > 0 && !selections.shellRateUnknown) {
      const quarter = rca / (4 * rate);
      externalIntervalYears = Math.min(5, quarter);
      externalGoverning = quarter < 5 ? "rca-4n" : "five-year";
      const half = rca / (2 * rate);
      utIntervalYears = Math.min(15, half);
      utGoverning = half < 15 ? "rca-2n" : "fifteen-year";
    } else {
      externalIntervalYears = 5;
      externalGoverning = "five-year";
      if (isShellType) { utIntervalYears = 5; utGoverning = "rate-unknown"; }
    }
  }

  // Internal inspection (6.4.2) — bottom and annular plates.
  let internalIntervalYears: number | null = null;
  let internalGoverning: Api653GoverningTerm = "none";
  const initialThickness = parse(selections.initialBottomThicknessMm) ?? finite(context.originalThicknessMm);
  const initialCredits = isBottomType ? api653InitialCredits(selections, initialThickness) : [];
  const useInitial = isBottomType && selections.internalStage === "initial" && !selections.newBottomWithHistory;
  if (isBottomType && state === "acceptable") {
    if (rbi) {
      internalGoverning = "rbi";
      state = "rbi";
    } else if (useInitial) {
      const table = 10 + initialCredits.reduce((sum, credit) => sum + credit.years, 0);
      internalIntervalYears = Math.min(table, internalCapYears);
      internalGoverning = table > internalCapYears ? "initial-cap" : "initial-table-6-1";
      // App safety rule: Table 6.1 does not use Table 4.4, but where a measured
      // rate shows the bottom reaching its minimum sooner, the measured life governs.
      if (remainingLifeYears !== null && remainingLifeYears < internalIntervalYears) {
        internalIntervalYears = remainingLifeYears;
        internalGoverning = "initial-bottom-life";
      }
    } else {
      const life = remainingLifeYears ?? Number.POSITIVE_INFINITY;
      internalIntervalYears = Math.min(life, internalCapYears);
      internalGoverning = life < internalCapYears ? "bottom-life" : "subsequent-cap";
    }
  }
  // 4.4.5.4: the critical-zone minimum applies at the next inspection, so it can limit the internal interval.
  const zoneLife = isBottomType ? criticalZoneLife(context, rate) : null;
  const generalInterval = internalIntervalYears;
  if (internalIntervalYears !== null && zoneLife !== null && zoneLife < internalIntervalYears) {
    internalIntervalYears = zoneLife;
    internalGoverning = "critical-zone";
  }
  const projectedMrtMm = internalIntervalYears !== null ? context.actualThicknessMm - internalIntervalYears * rate : null;
  const maxStandardDeferralMonths = internalIntervalYears !== null && internalIntervalYears > 0 ? Math.min(internalIntervalYears * 12 * 0.1, 12) : null;
  const deferralEligible = API653_DEFERRAL_CONDITIONS.every((condition) => selections.deferralChecks.includes(condition.id));

  // Derivation.
  if (externalIntervalYears !== null) {
    if (isShellType && rate > 0 && !selections.shellRateUnknown) {
      derivation.push({ label: "Remaining corrosion allowance (RCA)", rule: `t act − t min = ${fmt(context.actualThicknessMm)} − ${fmt(context.minimumThicknessMm)} (${context.governingLabel})`, value: `${fmt(rca)} mm`, clause: "6.3.2.1" });
      derivation.push({ label: "External visual", rule: `min(5, RCA/4N) = min(5, ${fmt(rca)} ÷ (4 × ${fmt(rate, 3)}))`, value: `${fmt(externalIntervalYears)} yr`, clause: "6.3.2.1", governing: true });
      derivation.push({ label: "Shell UT thickness", rule: `min(15, RCA/2N) = min(15, ${fmt(rca)} ÷ (2 × ${fmt(rate, 3)}))`, value: `${fmt(utIntervalYears ?? 0)} yr`, clause: "6.3.3.2(b)", governing: true });
    } else if (isShellType) {
      derivation.push({ label: "External visual", rule: "Rate unknown or zero — 5-year maximum", value: "5 yr", clause: "6.3.2.1", governing: true });
      derivation.push({ label: "Shell UT thickness", rule: "Rate unknown — 5-year maximum", value: "5 yr", clause: "6.3.3.2(a)", governing: true });
    } else {
      derivation.push({ label: "External visual", rule: "5-year maximum (shell RCA/4N may govern — see shell calculator)", value: "5 yr", clause: "6.3.2.1" });
    }
  }
  if (isBottomType && (internalIntervalYears !== null || internalGoverning === "rbi")) {
    if (internalGoverning === "rbi") {
      derivation.push({ label: "Internal inspection", rule: "Risk-based inspection (API RP 580)", value: "RBI", clause: "6.4.2.1.2 · 6.4.2.2.2", governing: true });
    } else if (useInitial) {
      derivation.push({ label: "Initial internal — base", rule: "From initial service", value: "10 yr", clause: "6.4.2.1.1" });
      for (const credit of initialCredits) derivation.push({ label: "Table 6.1 credit", rule: credit.label, value: `+${fmt(credit.years)} yr`, clause: credit.clause });
      derivation.push({ label: "Maximum without / with RPB", rule: selections.releasePreventionBarrier ? "Release prevention barrier fitted" : "No release prevention barrier", value: `${internalCapYears} yr`, clause: "6.4.2.1.1", governing: internalGoverning === "initial-cap" });
      if (internalGoverning === "initial-bottom-life") derivation.push({ label: "Measured bottom life (app safety rule)", rule: `(${fmt(context.actualThicknessMm)} − ${fmt(context.minimumThicknessMm)}) ÷ ${fmt(rate, 3)}`, value: `${fmt(remainingLifeYears ?? 0)} yr`, clause: "4.4.5.1", governing: true });
      derivation.push({ label: "Initial internal interval", rule: internalGoverning === "initial-bottom-life" ? "min(10 + credits, cap, measured bottom life)" : "min(10 + credits, cap)", value: `${fmt(generalInterval ?? 0)} yr`, clause: "6.4.2.1.1 · Table 6.1", governing: internalGoverning !== "critical-zone" });
    } else {
      derivation.push({ label: "Bottom life to Table 4.4 minimum", rule: openEnded ? "No measurable rate — open-ended" : `(t gov − MRT min) ÷ (StPr + UPr) = (${fmt(context.actualThicknessMm)} − ${fmt(context.minimumThicknessMm)}) ÷ ${fmt(rate, 3)}`, value: remainingLifeYears === null ? "—" : `${fmt(remainingLifeYears)} yr`, clause: "4.4.5.1 · 6.4.2.2.1", governing: internalGoverning === "bottom-life" });
      derivation.push({ label: "Maximum without / with RPB", rule: selections.releasePreventionBarrier ? "Release prevention barrier fitted" : "No release prevention barrier", value: `${internalCapYears} yr`, clause: "6.4.2.2.1", governing: internalGoverning === "subsequent-cap" });
      derivation.push({ label: "Subsequent internal interval", rule: "min(bottom life, cap)", value: `${fmt(generalInterval ?? 0)} yr`, clause: "6.4.2.2.1", governing: internalGoverning !== "critical-zone" });
    }
    if (context.criticalZone && zoneLife !== null) {
      derivation.push({ label: "Critical zone life", rule: `(${fmt(context.criticalZone.actualMm)} − ${fmt(context.criticalZone.minimumMm)}) ÷ ${fmt(rate, 3)} (bottom rate)`, value: `${fmt(zoneLife)} yr`, clause: "4.4.5.4", governing: internalGoverning === "critical-zone" });
      if (internalGoverning === "critical-zone") derivation.push({ label: "Internal interval (critical zone governs)", rule: `min(${fmt(generalInterval ?? 0)} general, ${fmt(zoneLife)} critical zone)`, value: `${fmt(internalIntervalYears ?? 0)} yr`, clause: "4.4.5.4 · 6.4.2", governing: true });
    }
    if (projectedMrtMm !== null) derivation.push({ label: "Projected MRT at this interval", rule: `${fmt(context.actualThicknessMm)} − ${fmt(internalIntervalYears ?? 0)} × ${fmt(rate, 3)}`, value: `${fmt(projectedMrtMm)} vs ${fmt(context.minimumThicknessMm)} mm ${projectedMrtMm >= context.minimumThicknessMm - 1e-9 ? "✓" : "✗"}`, clause: "4.4.5.1 · 4.4.5.3" });
  }

  // State findings.
  if (state === "incomplete") findings.push({ id: "incomplete", severity: "info", title: "Complete the calculation above", detail: "Interval findings appear once the component has a valid thickness and governing minimum thickness.", clauses: "6.3 · 6.4" });
  if (state === "below-minimum") {
    findings.push({ id: "below-minimum", severity: "stop", title: `At or below the governing minimum thickness${context.governingLabel ? ` (${context.governingLabel})` : ""}`, detail: isBottomType ? "The bottom must be lined, repaired or replaced, or evaluated (RBI per 6.4.2.2.2) before continued service." : component === "roof" ? "Repair or replace roof plates below the minimum." : "Evaluate (4.3.2 local thin areas, 4.3.3 minimum thickness) or repair before continued operation.", clauses: isBottomType ? "4.4.5.3 · 4.4.7" : component === "roof" ? "4.2.1.2" : "4.3.2 · 4.3.3 · 9" });
    references.add(isBottomType ? "bottom" : "shell");
  }

  // Shell / nozzle.
  if (isShellType && state === "acceptable") {
    references.add("shell");
    if (selections.shellRateUnknown || rate <= 0) findings.push({ id: "rate-unknown", severity: "review", title: "Shell corrosion rate unknown or zero", detail: "UT thickness intervals are limited to 5 years until a rate is known; a rate may be estimated from similar service tanks measured at intervals of 5 years or less. External visual stays at the 5-year maximum.", clauses: "6.3.3.2(a) · Annex H" });
    else findings.push({ id: "shell-intervals", severity: "pass", title: "External and UT intervals from the shell RCA", detail: `External visual: lesser of 5 years and RCA/4N (${fmt(externalIntervalYears ?? 0)} yr). Shell UT: lesser of 15 years and RCA/2N (${fmt(utIntervalYears ?? 0)} yr), based on ${context.governingLabel}. An out-of-service internal shell inspection may replace the UT programme when its interval is no longer than RCA/2N.`, clauses: "6.3.2.1 · 6.3.3.2(b) · 6.3.3.3" });
    if (component === "nozzle") findings.push({ id: "nozzle-basis", severity: "info", title: "Nozzle used as the limiting shell element", detail: "API 653 sets external and UT intervals from the shell. Here the least-life nozzle is used as a conservative check; confirm against the shell course calculator.", clauses: "6.3.2.1 · 6.3.3.2" });
  } else if (!isShellType) notApplicable.push("Shell RCA/4N and RCA/2N · 6.3.2.1, 6.3.3.2");

  // Bottom / annular.
  if (isBottomType && (state === "acceptable" || state === "rbi")) {
    references.add("bottom");
    references.add(state === "rbi" ? "rbi" : useInitial ? "initial" : "subsequent");
    if (selections.inServiceBottomInspection || selections.externalBottomAccess) references.add("alternatives");
    if (state === "rbi") {
      findings.push({ id: "rbi", severity: "info", title: "Internal interval set by RBI (API RP 580)", detail: `Likelihood and consequence factors of 6.4.2.2.2.1–.2 apply; corrosion rates from low-effectiveness inspection (e.g. spot UT) may not be used. RBI is reviewed and approved at least every 10 years and the methodology needs an external validation review. Initial RBI intervals may exceed 10 years but not ${internalCapYears}${selections.productExemptFromCap ? " — cap does not apply to the exempt product selected" : ""}. Remove the tank from service when risk exceeds the owner's criteria.`, clauses: "6.4.2.1.2 · 6.4.2.2.2" });
      references.add("rbi");
    } else if (useInitial) {
      findings.push({ id: "initial", severity: "pass", title: `Initial internal interval ${fmt(internalIntervalYears ?? 0)} years (Table 6.1)`, detail: `10 years plus cumulative safeguard credits, capped at ${internalCapYears} years${selections.releasePreventionBarrier ? " with a release prevention barrier" : " without a release prevention barrier"}. Table 4.4 limits do not apply when setting the initial interval this way.`, clauses: "6.4.2.1.1 · Table 6.1" });
      if (internalGoverning === "initial-bottom-life") findings.push({ id: "initial-vs-life", severity: "review", title: "Measured bottom life is shorter than the Table 6.1 interval — measured life used", detail: `The measured rate takes the bottom to its minimum (${fmt(context.minimumThicknessMm)} mm) in ${fmt(remainingLifeYears ?? 0)} yr, before the Table 6.1 interval. Table 6.1 itself does not apply Table 4.4, so this is an app safety rule: the shorter, measured life is used.`, clauses: "6.4.2.1.1 · 4.4.5.1" });
      if (context.inServiceHistory) findings.push({ id: "initial-not-applicable", severity: "stop", title: "Initial interval does not fit this record", detail: "Table 6.1 applies from the first service of a new tank or a newly installed bottom. This record has a previous inspection and a measured corrosion rate, so the next internal interval is a subsequent interval (6.4.2.2.1). Select Subsequent, or tick the new-bottom option if the bottom was replaced.", clauses: "6.4.2.1 · 6.4.2.2.1" });
      if (!parse(selections.creditRateMmPerYear)) findings.push({ id: "credit-rate", severity: "info", title: "Thickness credit uses 0.375 mm/yr", detail: "The default rate for the initial-thickness credit; a similar-service rate per Annex H may be used instead.", clauses: "Table 6.1 note · Annex H" });
    } else {
      findings.push({ id: "subsequent", severity: internalGoverning === "bottom-life" && (remainingLifeYears ?? 99) < 5 ? "review" : "pass", title: `Subsequent internal interval ${fmt(internalIntervalYears ?? 0)} years`, detail: `Set so the minimum remaining thickness at the next inspection (MRT) stays at or above the governing minimum (${fmt(context.minimumThicknessMm)} mm), capped at ${internalCapYears} years. Unlike API 510/570 there is no half-life rule here — Or runs to the MRT limit.`, clauses: "4.4.5.1 · 6.4.2.2.1" });
      if (selections.newBottomWithHistory) findings.push({ id: "new-bottom", severity: "info", title: "New bottom using previous bottom data", detail: "Allowed only if previous-bottom data exists and applies (rates not expected higher), a storage tank engineer or specialist verifies it, and the owner follows 6.4.2.2.", clauses: "6.4.2.1(a)–(d)" });
    }
    if (selections.inServiceBottomInspection) findings.push({ id: "in-service", severity: "info", title: "In-service bottom inspection", detail: "Robotic UT and other on-stream methods may satisfy an internal inspection made solely for bottom condition, with integrity methods of 4.4.1; electromagnetic methods may supplement. Data must support thickness, rate and integrity.", clauses: "6.4.1.2" });
    if (selections.externalBottomAccess) findings.push({ id: "external-access", severity: "info", title: "Bottom thickness from external access", detail: "Allowed where construction or size gives external access; other maintenance items may still drive internal inspection. Document in the permanent record.", clauses: "6.5" });
    if (component === "annular") findings.push({ id: "annular", severity: "info", title: "Annular plate ring", detail: "Minimum annular thickness from Table 4.5 (SG < 1.0) or API 650 Table 5.1 (SG ≥ 1.0) plus corrosion allowance; projection beyond the shell at least 10 mm and 2.5 mm thick at the weld toe.", clauses: "4.4.6 · 4.4.5.7" });
    else findings.push({ id: "critical-zone", severity: "info", title: "Critical zone and projection", detail: "Within 75 mm of the shell the minimum is the smaller of 3 mm or 50% of the lower course t min, but not below 2.5 mm, with no averaging. Projection beyond the shell at least 10 mm and 2.5 mm thick.", clauses: "3.11 · 4.4.5.4 · 4.4.5.7" });
  } else if (!isBottomType) notApplicable.push("Internal bottom interval · 6.4.2");

  // Roof.
  if (component === "roof" && state === "acceptable") {
    references.add("roof");
    findings.push({ id: "roof", severity: remainingLifeYears !== null && remainingLifeYears < 5 ? "review" : "info", title: "Roof plates — checked at each external inspection", detail: `API 653 sets no separate roof interval; roof condition is part of the external (≤ 5 yr) and routine monthly inspections. Repair or replace plates averaging under 2.2 mm in any 250 × 250 mm area, or with any hole. ${remainingLifeYears !== null ? `Projected roof life ${fmt(remainingLifeYears)} yr.` : ""}`, clauses: "4.2.1.2 · 6.3.1 · 6.3.2" });
    if (selections.floatingRoof) findings.push({ id: "floating-roof", severity: "info", title: "Floating roof", detail: "Check seals, drains, supports and legs; frequent grounding of support legs is a change in operating mode that affects inspection frequency. Regulatory seal inspection intervals apply.", clauses: "4.2.4 · 6.2.1(j)" });
  }

  // Common findings.
  if (context.longRateAvailable && context.shortRateAvailable && context.longTermRateMmPerYear > 0 && context.shortTermRateMmPerYear > 0) {
    const ratio = context.shortTermRateMmPerYear / context.longTermRateMmPerYear;
    if (Math.abs(ratio - 1) > API653_RATE_DIFFERENCE_SCREEN) findings.push({ id: "rate-difference", severity: "review", title: `Short-term and long-term rates differ by ${fmt(Math.abs(ratio - 1) * 100, 0)}%`, detail: `ST ${fmt(context.shortTermRateMmPerYear, 3)} vs LT ${fmt(context.longTermRateMmPerYear, 3)} mm/yr; the calculator uses the higher rate. Interval should follow service history; investigate the change. Screening flag at ±25% is an app setting, not a code value.`, clauses: "6.2.2 · 3.10" });
  }
  if (maxStandardDeferralMonths !== null) {
    findings.push({ id: "deferral", severity: deferralEligible ? "pass" : "info", title: deferralEligible ? `Standard deferral available — up to ${fmt(maxStandardDeferralMonths, 1)} months` : `Internal deferral — up to ${fmt(maxStandardDeferralMonths, 1)} months if all ten conditions are met`, detail: `Standard deferral is 10% of the internal interval or 12 months, whichever is less (API 510/570 use 6 months). ${API653_DEFERRAL_CONDITIONS.length - selections.deferralChecks.length} of 10 conditions open. A risk-based deferral needs the RBI revisited.`, clauses: "6.4.3 · 6.4.3.1 · 6.4.3.2" });
    references.add("deferral");
  }
  if (selections.changeOfService) { findings.push({ id: "change-of-service", severity: "review", title: "Change of service", detail: "Reassess intervals for the new product; internal corrosion rates may come from a similar service assessment (Annex H). Review brittle fracture, shell t min (specific gravity, temperature) and venting.", clauses: "6.2.1(l) · 6.4.2.2.1 · Annex H" }); references.add("similar-service"); }
  if (selections.insulated) findings.push({ id: "insulated", severity: "info", title: "Insulated tank", detail: "Remove insulation only to the extent needed to assess the shell or roof at the external inspection.", clauses: "6.3.2.2" });
  if (selections.cathodicProtection) { findings.push({ id: "cp", severity: "info", title: "Cathodic protection surveys", detail: "Periodic surveys per API RP 651, reviewed by the owner/operator, by competent personnel. Effective CP allows UPr = 0 in the MRT calculation.", clauses: "6.3.4 · 4.4.5.1" }); }
  if (isBottomType && context.criticalZone && zoneLife !== null && state !== "incomplete" && state !== "below-minimum") {
    if (zoneLife <= 0) findings.push({ id: "critical-zone-below", severity: "stop", title: "Critical zone at or below its minimum", detail: `Measured ${fmt(context.criticalZone.actualMm)} mm against ${fmt(context.criticalZone.minimumMm)} mm (4.4.5.4). Repair, or have the storage tank engineer evaluate isolated pitting or corroded areas, before the tank continues in service.`, clauses: "4.4.5.4 · 9.11.1.2" });
    else if (internalGoverning === "critical-zone") findings.push({ id: "critical-zone-governs", severity: "review", title: `Critical zone governs the internal interval — ${fmt(zoneLife)} years`, detail: `The critical zone (${fmt(context.criticalZone.actualMm)} mm) reaches its ${fmt(context.criticalZone.minimumMm)} mm minimum before the general bottom reaches MRT (${fmt(generalInterval ?? 0)} yr). The bottom rate (${fmt(rate, 3)} mm/yr) is assumed for the critical zone; if the zone has its own measured rate, the engineer should use it. Isolated pitting there may be judged against Table 4.4 instead (4.4.5.4).`, clauses: "4.4.5.4" });
  } else if (isBottomType && component === "bottom" && !context.criticalZone && state !== "incomplete" && state !== "below-minimum") {
    findings.push({ id: "critical-zone-missing", severity: "review", title: "Critical zone not assessed", detail: "Enter the lower-shell t min and measured critical-zone thickness above; the critical-zone minimum applies at the next inspection and can shorten the internal interval.", clauses: "4.4.5.4" });
  }
  if (projectedMrtMm !== null && projectedMrtMm < context.minimumThicknessMm - 1e-9) findings.push({ id: "mrt-below", severity: "stop", title: "Projected MRT falls below the minimum at this interval", detail: `At ${fmt(internalIntervalYears ?? 0)} yr the bottom would be ${fmt(projectedMrtMm)} mm against ${fmt(context.minimumThicknessMm)} mm. Line, repair or replace the bottom, or shorten the interval.`, clauses: "4.4.5.1 · 4.4.5.3" });
  findings.push({ id: "routine", severity: "info", title: "Routine in-service inspection — monthly", detail: "Close visual from the ground by owner/operator personnel at least monthly: leaks, distortion, settlement, corrosion, foundation, coatings, insulation and appurtenances.", clauses: "6.3.1.1 · 6.3.1.2 · 6.3.1.3" });
  findings.push({ id: "records", severity: "record", title: "Records to update", detail: "Construction, inspection history and repair/alteration records; reports include shell and bottom thickness, corrosion rates, remaining life and next inspection dates with recommended intervals.", clauses: "6.8 · 6.9" });
  findings.push({ id: "other-damage", severity: "info", title: "Thickness life is not the only basis", detail: "Settlement (Annex B), brittle fracture (Section 5), foundation, weld defects and leakage can need earlier action regardless of calculated life.", clauses: "4.5 · 5 · Annex B" });

  if (state === "acceptable" && findings.some((f) => f.severity === "stop")) state = "action-required";
  else if (state === "acceptable" && findings.some((f) => f.severity === "review")) state = "acceptable-review";
  return {
    state, remainingLifeYears, remainingLifeOpenEnded: openEnded, routineMonths: 1,
    externalIntervalYears, externalGoverning, utIntervalYears, utGoverning,
    internalIntervalYears, internalGoverning, internalCapYears, initialCredits,
    projectedMrtMm, maxStandardDeferralMonths, deferralEligible,
    derivation, findings, notApplicable, relevantReferenceIds: [...references],
  };
}
