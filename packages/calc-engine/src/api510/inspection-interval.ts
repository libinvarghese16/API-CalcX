/**
 * API 510 inspection interval findings (11th Edition, October 2022).
 *
 * Additive, read-only evaluation layer. It consumes the existing API 510
 * component result (remaining life, corrosion rates, thicknesses) and never
 * changes a value produced by the component calculators. All text is original
 * explanatory wording with clause citations; no standards text is reproduced.
 */

export type Api510IntervalBasis = "conventional" | "projected-mawp" | "rbi" | "ep";
export type Api510PlannedInspection = "internal" | "on-stream";
export type Api510Lining = "none" | "integral" | "non-integral" | "nonmetallic";
export type Api510CuiMaterial = "carbon-low-alloy" | "austenitic-ss" | "duplex-ss";
export type Api510PrdService = "typical" | "clean" | "none";
export type Api510EpRiskClass = "higher" | "lower";
export type Api510EpVesselType = "standard" | "air-receiver" | "portable-test";
export type Api510FindingSeverity = "pass" | "review" | "cui" | "info" | "record" | "stop";

export interface Api510IntervalSelections {
  basis: Api510IntervalBasis;
  plannedInspection: Api510PlannedInspection;
  epRiskClass: Api510EpRiskClass;
  epVesselType: Api510EpVesselType;
  lining: Api510Lining;
  insulated: boolean;
  fireproofed: boolean;
  cuiMaterial: Api510CuiMaterial;
  /** Blank uses the calculator design temperature. */
  operatingTemperatureC: string;
  intermittentService: boolean;
  /** Blank uses the calculator design pressure. In MPa. */
  nameplateMawpMpa: string;
  /** Static head at the component, MPa. Blank = 0. */
  staticHeadMpa: string;
  prdService: Api510PrdService;
  applyShortLifeException: boolean;
  newServiceUncertainRate: boolean;
  noncontinuousService: boolean;
  thinningMonitoredExternally: boolean;
  noCredibleInternalDamage: boolean;
  cyclicService: boolean;
  hfAlkylation: boolean;
  buried: boolean;
  /** On-stream in lieu of internal (6.5.2.1). */
  entryImpossible: boolean;
  fiveYearsSameService: boolean;
  noQuestionableExternal: boolean;
  belowCreepRange: boolean;
  noEnvironmentalCracking: boolean;
}

export function createApi510IntervalSelections(): Api510IntervalSelections {
  return {
    basis: "conventional",
    plannedInspection: "internal",
    epRiskClass: "higher",
    epVesselType: "standard",
    lining: "none",
    insulated: false,
    fireproofed: false,
    cuiMaterial: "carbon-low-alloy",
    operatingTemperatureC: "",
    intermittentService: false,
    nameplateMawpMpa: "",
    staticHeadMpa: "",
    prdService: "typical",
    applyShortLifeException: false,
    newServiceUncertainRate: false,
    noncontinuousService: false,
    thinningMonitoredExternally: false,
    noCredibleInternalDamage: false,
    cyclicService: false,
    hfAlkylation: false,
    buried: false,
    entryImpossible: false,
    fiveYearsSameService: false,
    noQuestionableExternal: false,
    belowCreepRange: false,
    noEnvironmentalCracking: false,
  };
}

const BASES: readonly Api510IntervalBasis[] = ["conventional", "projected-mawp", "rbi", "ep"];

/** Rebuilds saved or imported selections, keeping only known values. */
export function normalizeApi510IntervalSelections(raw: unknown): Api510IntervalSelections | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const source = raw as Record<string, unknown>;
  const base = createApi510IntervalSelections();
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? value as T : fallback);
  const flag = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
  const text = (value: unknown, fallback: string): string => (typeof value === "string" && value.length <= 16 ? value : fallback);
  return {
    basis: pick(source.basis, BASES, base.basis),
    plannedInspection: pick(source.plannedInspection, ["internal", "on-stream"] as const, base.plannedInspection),
    epRiskClass: pick(source.epRiskClass, ["higher", "lower"] as const, base.epRiskClass),
    epVesselType: pick(source.epVesselType, ["standard", "air-receiver", "portable-test"] as const, base.epVesselType),
    lining: pick(source.lining, ["none", "integral", "non-integral", "nonmetallic"] as const, base.lining),
    insulated: flag(source.insulated, base.insulated),
    fireproofed: flag(source.fireproofed, base.fireproofed),
    cuiMaterial: pick(source.cuiMaterial, ["carbon-low-alloy", "austenitic-ss", "duplex-ss"] as const, base.cuiMaterial),
    operatingTemperatureC: text(source.operatingTemperatureC, base.operatingTemperatureC),
    intermittentService: flag(source.intermittentService, base.intermittentService),
    nameplateMawpMpa: text(source.nameplateMawpMpa, base.nameplateMawpMpa),
    staticHeadMpa: text(source.staticHeadMpa, base.staticHeadMpa),
    prdService: pick(source.prdService, ["typical", "clean", "none"] as const, base.prdService),
    applyShortLifeException: flag(source.applyShortLifeException, base.applyShortLifeException),
    newServiceUncertainRate: flag(source.newServiceUncertainRate, base.newServiceUncertainRate),
    noncontinuousService: flag(source.noncontinuousService, base.noncontinuousService),
    thinningMonitoredExternally: flag(source.thinningMonitoredExternally, base.thinningMonitoredExternally),
    noCredibleInternalDamage: flag(source.noCredibleInternalDamage, base.noCredibleInternalDamage),
    cyclicService: flag(source.cyclicService, base.cyclicService),
    hfAlkylation: flag(source.hfAlkylation, base.hfAlkylation),
    buried: flag(source.buried, base.buried),
    entryImpossible: flag(source.entryImpossible, base.entryImpossible),
    fiveYearsSameService: flag(source.fiveYearsSameService, base.fiveYearsSameService),
    noQuestionableExternal: flag(source.noQuestionableExternal, base.noQuestionableExternal),
    belowCreepRange: flag(source.belowCreepRange, base.belowCreepRange),
    noEnvironmentalCracking: flag(source.noEnvironmentalCracking, base.noEnvironmentalCracking),
  };
}

/** Values read from the existing API 510 component result. Nothing here is recalculated. */
export interface Api510IntervalContext {
  ok: boolean;
  componentLabel: string;
  actualThicknessMm: number;
  previousThicknessMm: number;
  minimumThicknessMm: number;
  remainingLifeYears: number;
  longTermRateMmPerYear: number;
  shortTermRateMmPerYear: number;
  governingRateMmPerYear: number;
  longRateAvailable: boolean;
  shortRateAvailable: boolean;
  designPressureMpa: number;
  designTemperatureC: number;
}

/**
 * MAWP of the same component at a given thickness, from the unchanged
 * component calculator (supplied by the caller so every geometry uses its
 * own construction-code equation).
 */
export type Api510MawpAtThickness = (thicknessMm: number) => number;

export type Api510IntervalState = "incomplete" | "below-minimum" | "short-life" | "acceptable" | "acceptable-review" | "rbi" | "exempt-internal";
export type Api510GoverningTerm = "half-life" | "ten-year" | "short-life-exception" | "half-life-short" | "new-service" | "projected-mawp" | "ep-higher" | "ep-lower" | "ep-air-receiver" | "ep-portable" | "no-rate-ten-year" | "none";

export interface Api510IntervalFinding { id: string; severity: Api510FindingSeverity; title: string; detail: string; clauses: string }
export interface Api510IntervalDerivationRow { label: string; rule: string; value: string; clause: string; governing?: boolean }
export interface Api510MawpCheck { intervalYears: number; effectiveThicknessMm: number; mawpMpa: number; requiredMpa: number; ok: boolean; borderline: boolean }
export interface Api510OnStreamCheck { id: string; label: string; clause: string; met: boolean; automatic: boolean }

export interface Api510IntervalEvaluation {
  state: Api510IntervalState;
  remainingLifeYears: number | null;
  halfLifeYears: number | null;
  internalIntervalYears: number | null;
  thicknessIntervalYears: number | null;
  externalIntervalYears: number | null;
  prdIntervalYears: number | null;
  governingTerm: Api510GoverningTerm;
  maxSimplifiedDeferralMonths: number | null;
  operatingTemperatureC: number;
  cuiSusceptible: boolean;
  mawpCheck: Api510MawpCheck | null;
  onStreamChecks: Api510OnStreamCheck[];
  onStreamEligible: boolean;
  derivation: Api510IntervalDerivationRow[];
  findings: Api510IntervalFinding[];
  notApplicable: string[];
  relevantReferenceIds: string[];
}

export const API510_RATE_DIFFERENCE_SCREEN = 0.25;
const CUI_RANGE_C: Record<Api510CuiMaterial, { low: number; high: number; label: string }> = {
  "carbon-low-alloy": { low: -12, high: 177, label: "carbon / low-alloy steel −12 °C to 177 °C" },
  "austenitic-ss": { low: 60, high: 177, label: "austenitic stainless steel 60 °C to 177 °C" },
  "duplex-ss": { low: 138, high: 177, label: "duplex stainless steel 138 °C to 177 °C" },
};
const fmt = (value: number, digits = 2): string => (Number.isFinite(value) ? Number(value.toFixed(digits)).toString() : "—");
const finite = (value: number): number => (Number.isFinite(value) ? value : 0);
const parse = (value: string): number | null => (value.trim() && Number.isFinite(Number(value)) ? Number(value) : null);

/** 7.3.3: measured thickness minus twice the loss expected before the next internal/on-stream inspection. */
export function evaluateApi510MawpAtInterval(actualThicknessMm: number, governingRateMmPerYear: number, intervalYears: number, requiredMpa: number, mawpAt: Api510MawpAtThickness): Api510MawpCheck | null {
  if (!(intervalYears > 0) || !(actualThicknessMm > 0)) return null;
  const effectiveThicknessMm = actualThicknessMm - (2 * Math.max(finite(governingRateMmPerYear), 0) * intervalYears);
  const mawpMpa = effectiveThicknessMm > 0 ? finite(mawpAt(effectiveThicknessMm)) : 0;
  const ok = mawpMpa > 0 && mawpMpa >= requiredMpa - 1e-9;
  const borderline = ok && requiredMpa > 0 && (mawpMpa - requiredMpa) / requiredMpa < 0.01;
  return { intervalYears, effectiveThicknessMm, mawpMpa, requiredMpa, ok, borderline };
}

/**
 * 6.5.1.5 alternative: the longest interval (max 10 yr without RBI) for which
 * the projected MAWP stays at or above the required value. Resolution 0.1 yr.
 */
export function solveApi510ProjectedMawpInterval(actualThicknessMm: number, governingRateMmPerYear: number, requiredMpa: number, mawpAt: Api510MawpAtThickness): number | null {
  const passes = (years: number) => evaluateApi510MawpAtInterval(actualThicknessMm, governingRateMmPerYear, years, requiredMpa, mawpAt)?.ok === true;
  if (!passes(0.1)) return null;
  if (passes(10)) return 10;
  let low = 0.1;
  let high = 10;
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;
    if (passes(mid)) low = mid; else high = mid;
  }
  return Math.floor(low * 10 + 1e-9) / 10;
}

export function addMonthsToYearMonth510(year: number, month: number, monthsToAdd: number): { year: number; month: number } {
  const index = (year * 12) + (month - 1) + Math.round(monthsToAdd);
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function evaluateApi510InspectionInterval(context: Api510IntervalContext, selections: Api510IntervalSelections, mawpAt?: Api510MawpAtThickness): Api510IntervalEvaluation {
  const findings: Api510IntervalFinding[] = [];
  const notApplicable: string[] = [];
  const derivation: Api510IntervalDerivationRow[] = [];
  const references = new Set<string>(["intervals", "half-life", "rates", "records"]);
  const operatingTemperatureC = parse(selections.operatingTemperatureC) ?? finite(context.designTemperatureC);
  const rate = Math.max(finite(context.governingRateMmPerYear), 0);
  const ready = context.ok && context.actualThicknessMm > 0 && context.minimumThicknessMm > 0;
  const belowMinimum = ready && context.actualThicknessMm - context.minimumThicknessMm <= 0;
  const remainingLifeYears = ready && !belowMinimum && rate > 0 ? Math.max(finite(context.remainingLifeYears), 0) : null;
  const halfLifeYears = remainingLifeYears === null ? null : remainingLifeYears / 2;
  const requiredMpa = (parse(selections.nameplateMawpMpa) ?? finite(context.designPressureMpa)) + Math.max(parse(selections.staticHeadMpa) ?? 0, 0);
  const basis = selections.basis;

  let internal: number | null = null;
  let governingTerm: Api510GoverningTerm = "none";
  let state: Api510IntervalState = "acceptable";

  if (!ready) state = "incomplete";
  else if (belowMinimum) state = "below-minimum";
  else if (basis === "rbi") state = "rbi";
  else if (basis === "ep") {
    if (selections.epVesselType === "air-receiver") { internal = 5; governingTerm = "ep-air-receiver"; }
    else if (selections.epVesselType === "portable-test") { internal = 3; governingTerm = "ep-portable"; }
    else if (selections.epRiskClass === "lower") {
      internal = remainingLifeYears === null ? 15 : Math.min(remainingLifeYears * 0.75, 15);
      governingTerm = "ep-lower";
    } else {
      internal = remainingLifeYears === null ? 10 : Math.min(remainingLifeYears / 2, 10);
      governingTerm = "ep-higher";
      if (remainingLifeYears !== null && remainingLifeYears < 4 && selections.applyShortLifeException) { internal = Math.min(remainingLifeYears, 2); governingTerm = "short-life-exception"; }
    }
  } else if (basis === "projected-mawp") {
    if (mawpAt) {
      // With a zero rate the projected MAWP equals today's MAWP: 10 yr if it passes, no interval if it does not.
      const solved = solveApi510ProjectedMawpInterval(context.actualThicknessMm, rate, requiredMpa, mawpAt);
      internal = solved ?? 0;
      governingTerm = rate > 0 || solved === null ? "projected-mawp" : "no-rate-ten-year";
    } else {
      internal = 10;
      governingTerm = rate > 0 ? "projected-mawp" : "no-rate-ten-year";
    }
  } else if (rate <= 0) {
    internal = 10; governingTerm = "no-rate-ten-year";
  } else if (remainingLifeYears !== null) {
    if (remainingLifeYears < 4 && selections.applyShortLifeException) { internal = Math.min(remainingLifeYears, 2); governingTerm = "short-life-exception"; }
    else if (remainingLifeYears / 2 < 10) { internal = remainingLifeYears / 2; governingTerm = remainingLifeYears < 4 ? "half-life-short" : "half-life"; }
    else { internal = 10; governingTerm = "ten-year"; }
  }
  // 7.1.2: the 6-month check is an on-stream wall-loss measurement — it shortens the thickness interval only.
  const newServiceThickness = internal !== null && selections.newServiceUncertainRate && basis !== "ep";
  if (state === "acceptable" && remainingLifeYears !== null && remainingLifeYears < 4) state = "short-life";
  if (state === "acceptable" && selections.noCredibleInternalDamage && basis === "conventional") state = "exempt-internal";

  const thicknessInterval = newServiceThickness ? Math.min(internal ?? 0.5, 0.5) : internal;
  const external = state === "rbi" ? 10 : internal === null ? null : basis === "ep" ? internal : Math.min(5, internal);
  const prdIntervalYears = selections.prdService === "none" ? null : selections.prdService === "clean" ? 10 : 5;
  const maxSimplifiedDeferralMonths = internal === null || internal <= 0 ? null : Math.min(internal * 12 * 0.1, 6);

  // On-stream in lieu of internal (6.5.2.1).
  const onStreamChecks: Api510OnStreamCheck[] = [
    { id: "rate", label: "General corrosion rate below 0.125 mm/yr", clause: "6.5.2.1(b)(1)", met: ready && rate < 0.125, automatic: true },
    { id: "life", label: "Remaining life greater than 10 years", clause: "6.5.2.1(b)(2)", met: ready && !belowMinimum && (rate <= 0 || (remainingLifeYears ?? 0) > 10), automatic: true },
    { id: "history", label: "Corrosive character set by ≥ 5 years of same or similar service", clause: "6.5.2.1(b)(3)", met: selections.fiveYearsSameService, automatic: false },
    { id: "external", label: "No questionable condition at the external inspection", clause: "6.5.2.1(b)(4)", met: selections.noQuestionableExternal, automatic: false },
    { id: "creep", label: "Shell temperature below the creep-rupture range", clause: "6.5.2.1(b)(5)", met: selections.belowCreepRange, automatic: false },
    { id: "cracking", label: "Not subject to environmental cracking or hydrogen damage", clause: "6.5.2.1(b)(6)", met: selections.noEnvironmentalCracking, automatic: false },
    { id: "liner", label: "No nonintegrally bonded liner (strip or plate lining)", clause: "6.5.2.1(b)(7)", met: selections.lining !== "non-integral", automatic: true },
  ];
  const onStreamEligible = selections.entryImpossible || onStreamChecks.every((check) => check.met);

  // Derivation.
  if (internal !== null) {
    if (basis === "conventional" || basis === "projected-mawp") {
      derivation.push({ label: "Half remaining life", rule: remainingLifeYears === null ? "No measurable rate — RL not finite" : `RL ÷ 2 = ${fmt(remainingLifeYears)} ÷ 2`, value: halfLifeYears === null ? "—" : `${fmt(halfLifeYears)} yr`, clause: "6.5.1.1", governing: governingTerm === "half-life" || governingTerm === "half-life-short" });
      derivation.push({ label: "Code maximum", rule: "Without RBI", value: "10 yr", clause: "6.5.1.1 · 6.5.1.2", governing: governingTerm === "ten-year" || governingTerm === "no-rate-ten-year" });
      derivation.push({ label: "Remaining life below 4 years", rule: remainingLifeYears !== null && remainingLifeYears < 4 ? (selections.applyShortLifeException ? `Exception applied: min(RL, 2) = min(${fmt(remainingLifeYears)}, 2)` : "Exception available, not applied") : "Not applicable", value: governingTerm === "short-life-exception" ? `${fmt(internal)} yr` : "—", clause: "6.5.1.1", governing: governingTerm === "short-life-exception" });
      if (basis === "projected-mawp") derivation.push({ label: "Projected MAWP method", rule: `Longest I ≤ 10 yr with MAWP(t − 2·CR·I) ≥ ${fmt(requiredMpa, 3)} MPa`, value: `${fmt(internal, 1)} yr`, clause: "6.5.1.5 · 7.3.3", governing: governingTerm === "projected-mawp" });
    } else {
      const epRule = governingTerm === "ep-lower" ? "Lower risk: min(¾ RL, 15)" : governingTerm === "ep-air-receiver" ? "Air receiver: at least every 5 yr" : governingTerm === "ep-portable" ? "Portable well-test vessel: once per 3 yr of use" : "Higher risk: min(½ RL, 10)";
      derivation.push({ label: "E&P inspection interval", rule: epRule, value: `${fmt(internal)} yr`, clause: governingTerm === "ep-air-receiver" ? "9.2.6(c)" : governingTerm === "ep-portable" ? "9.2.6(d)" : "9.2.5.3", governing: true });
    }
    derivation.push({ label: "Internal / on-stream", rule: "Governing limit", value: `${fmt(internal)} yr`, clause: basis === "ep" ? "9.2.5" : "6.5.1.1", governing: true });
    if (newServiceThickness) derivation.push({ label: "Thickness (new service, uncertain rate)", rule: "On-stream wall-loss check after 6 months", value: "0.5 yr", clause: "7.1.2", governing: true });
    else derivation.push({ label: "Thickness measurement", rule: "Same limit as internal / on-stream", value: `${fmt(internal)} yr`, clause: basis === "ep" ? "9.2.5" : "6.5.1.2" });
    derivation.push({ label: "External visual", rule: basis === "ep" ? "With each on-stream / internal inspection" : `min(5, internal) = min(5, ${fmt(internal)})`, value: `${fmt(external ?? 0)} yr`, clause: basis === "ep" ? "9.2.5.3(b)(2), (c)(1)" : "6.4.1" });
  }

  // MAWP at the interval (7.3.3, 6.5.1.5).
  const mawpCheck = mawpAt && internal !== null && internal > 0 ? evaluateApi510MawpAtInterval(context.actualThicknessMm, rate, internal, requiredMpa, mawpAt) : null;
  if (mawpCheck) {
    derivation.push({ label: "Projected MAWP at this interval", rule: `t = ${fmt(context.actualThicknessMm)} − 2 × ${fmt(rate, 3)} × ${fmt(internal ?? 0)} = ${fmt(mawpCheck.effectiveThicknessMm)} mm`, value: `${fmt(mawpCheck.mawpMpa, 3)} vs ${fmt(requiredMpa, 3)} MPa ${mawpCheck.ok ? "✓" : "✗"}`, clause: "7.3.3 · 6.5.1.5" });
    findings.push(mawpCheck.ok
      ? { id: "mawp", severity: mawpCheck.borderline ? "review" : "pass", title: mawpCheck.borderline ? "Projected MAWP is just at the required value" : "Projected MAWP supported for the full interval", detail: `With twice the expected loss deducted (${fmt(mawpCheck.effectiveThicknessMm)} mm), MAWP is ${fmt(mawpCheck.mawpMpa, 3)} MPa against ${fmt(requiredMpa, 3)} MPa (nameplate/rerated MAWP plus static head; blank uses design pressure). Same component equation as the calculator; the Future MAWP above is unchanged.`, clauses: "7.3.3 · 6.5.1.5" }
      : { id: "mawp", severity: "stop", title: "Projected MAWP falls below the required value", detail: `With twice the expected loss deducted (${fmt(mawpCheck.effectiveThicknessMm)} mm), MAWP is ${fmt(mawpCheck.mawpMpa, 3)} MPa against ${fmt(requiredMpa, 3)} MPa. Shorten the interval (try the projected MAWP basis), rerate, or repair before the due date.`, clauses: "7.3.3 · 6.5.1.5 · 8.9" });
    references.add("mawp");
  }

  // State findings.
  if (state === "incomplete") findings.push({ id: "incomplete", severity: "info", title: "Complete the calculation above", detail: "Interval findings appear once the component has a valid current thickness and governing minimum thickness.", clauses: "6.5.1" });
  if (state === "below-minimum") { findings.push({ id: "below-minimum", severity: "stop", title: "At or below the governing minimum thickness", detail: "No interval is set. Evaluate the corroded region (7.4) or by FFS (7.5), or repair, before continued operation.", clauses: "7.4 · 7.5 · 6.8" }); references.add("ffs"); }
  if (basis === "projected-mawp" && internal === 0) findings.push({ id: "projected-none", severity: "stop", title: "No interval satisfies the projected MAWP", detail: "Even a short interval gives a projected MAWP below the required value. Rerate, repair or evaluate by FFS.", clauses: "6.5.1.5 · 7.3 · 8.9" });
  if (ready && !belowMinimum && rate <= 0) findings.push({ id: "zero-rate", severity: "review", title: "No measurable corrosion rate", detail: "A zero rate does not give unlimited life. The 10-year maximum is used; confirm the rate with additional readings or a corrosion specialist and record the basis.", clauses: "7.1.1.2 · 7.2.3" });
  if (state === "rbi") { findings.push({ id: "rbi", severity: "info", title: "Intervals set by RBI (API 580)", detail: "RBI may exceed the half-life and 10-year internal/on-stream limits and the 5-year external limit, but the RBI external interval shall not exceed 10 years. Where the internal/on-stream interval exceeds 10 years, the engineer and inspector review and approve the RBI at least every 10 years. Include PRD history and fouling when extending.", clauses: "5.2 · 6.3.1 · 6.3.2 · 6.3.3" }); references.add("rbi"); }
  else notApplicable.push("RBI interval rules · 6.3");
  if ((state === "acceptable" || state === "short-life" || state === "exempt-internal") && (governingTerm === "half-life" || governingTerm === "ten-year")) {
    findings.push({ id: "within-limits", severity: "pass", title: "Interval within the half-life and 10-year limits", detail: `Internal/on-stream and thickness intervals are the lesser of half the remaining life and 10 years; external visual is the lesser of 5 years and that interval. Review after each inspection and after any IOW exceedance.`, clauses: "6.4.1 · 6.5.1.1 · 6.5.1.2 · 4.1.4" });
  }
  if (remainingLifeYears !== null && remainingLifeYears < 4) {
    findings.push({ id: "short-life", severity: "review", title: "Remaining life below 4 years", detail: selections.applyShortLifeException ? `Permitted exception applied: full remaining life up to 2 years (${fmt(Math.min(remainingLifeYears, 2))} yr). Permitted, not mandatory — plan repair or replacement.` : `Interval uses half the remaining life (${fmt(remainingLifeYears / 2)} yr). The code permits the full remaining life up to 2 years; plan repair or replacement.`, clauses: basis === "ep" ? "9.2.5.3(c)(3)" : "6.5.1.1 · 6.5.1.2" });
  } else notApplicable.push("Remaining life < 4 yr exception · 6.5.1.1");

  // Basis-specific notes.
  if (basis === "projected-mawp") { findings.push({ id: "projected-basis", severity: "info", title: "Projected MAWP interval method", detail: "Interval chosen so the limiting component's projected MAWP (thickness minus twice the interval loss) stays at or above the lower of nameplate or rerated MAWP plus static head. Check every component (shell, heads, nozzles); this calculator checks the component above only. Maximum 10 years without RBI.", clauses: "6.5.1.5 · 7.3.3" }); references.add("mawp"); }
  if (basis === "ep") { findings.push({ id: "ep", severity: "info", title: `Section 9 — E&P ${selections.epVesselType === "standard" ? `${selections.epRiskClass}-risk class` : selections.epVesselType === "air-receiver" ? "air receiver" : "portable well-test vessel"}`, detail: "Section 9 replaces Section 6 for E&P vessels at the owner-operator's option. Risk classes must be defined and documented (failure potential, history and consequence). Without classification, higher-risk rules apply. Any leak or deterioration between inspections requires an on-stream or internal inspection and a class interval review.", clauses: "1.2.1 · 9.1 · 9.2.5 · 9.2.6" }); references.add("ep"); }
  else notApplicable.push("E&P alternative rules · Section 9");

  // Planned inspection type and on-stream substitution.
  if (state !== "incomplete" && state !== "below-minimum" && basis !== "ep") {
    if (selections.plannedInspection === "on-stream") {
      references.add("on-stream");
      if (selections.entryImpossible) findings.push({ id: "on-stream", severity: "pass", title: "On-stream in lieu of internal — entry not possible", detail: "Size or configuration prevents entry, so an on-stream inspection may replace the internal inspection at the inspector's discretion. Specify NDE type and extent and give access to heads, shell and nozzles.", clauses: "6.5.2.1(a) · 6.5.2.3" });
      else if (onStreamEligible) findings.push({ id: "on-stream", severity: "pass", title: "On-stream in lieu of internal — all seven conditions met", detail: "At the inspector's discretion an on-stream inspection may replace the internal inspection. Specify NDE type and extent in the plan.", clauses: "6.5.2.1(b) · 6.5.2.3" });
      else findings.push({ id: "on-stream", severity: "stop", title: `On-stream substitution not demonstrated (${onStreamChecks.filter((c) => !c.met).length} of 7 conditions open)`, detail: "The next inspection shall be internal, unless an RBI assessment shows acceptable risk and effective external NDE for the expected damage.", clauses: "6.5.2.1(b) · 6.5.2.2" });
    } else notApplicable.push("On-stream substitution checklist · 6.5.2");
  }
  if (selections.thinningMonitoredExternally && basis === "conventional") findings.push({ id: "external-monitoring", severity: "info", title: "Thinning monitored externally", detail: "Where the extent of thinning can be detected or monitored externally, an internal inspection is not required at half the remaining life. Thickness intervals still apply, and other credible internal damage still needs an inspection plan.", clauses: "6.5.1.1" });
  if (selections.noCredibleInternalDamage) findings.push({ id: "no-internal-damage", severity: "review", title: "Exemption from internal inspection claimed", detail: "Allowed only where a qualified corrosion SME documents no credible internal degradation. Zero measured corrosion alone is not enough. External inspection is still required.", clauses: "6.5.1.6" });

  // Rates and data.
  if (context.longRateAvailable && context.shortRateAvailable && context.longTermRateMmPerYear > 0 && context.shortTermRateMmPerYear > 0) {
    const ratio = context.shortTermRateMmPerYear / context.longTermRateMmPerYear;
    if (Math.abs(ratio - 1) > API510_RATE_DIFFERENCE_SCREEN) findings.push({ id: "rate-difference", severity: "review", title: `Short-term and long-term rates differ by ${fmt(Math.abs(ratio - 1) * 100, 0)}%`, detail: `ST ${fmt(context.shortTermRateMmPerYear, 3)} vs LT ${fmt(context.longTermRateMmPerYear, 3)} mm/yr; the calculator uses the higher rate. The inspector, with a corrosion specialist, selects the rate that reflects current conditions and investigates significant changes. Screening flag at ±25% is an app setting, not a code value.`, clauses: "5.5.5.3 · 6.5.1.3 · 7.1.1.2" });
  }
  if (selections.newServiceUncertainRate) { findings.push({ id: "new-service", severity: "review", title: "New or changed service — rate not established", detail: "If same-service data, UT sensors, a specialist estimate or published data cannot be applied with confidence, measure wall loss on-stream after 6 months, then at suitable intervals until a credible rate exists.", clauses: "6.2.2 · 7.1.2" }); references.add("new-service"); }
  else notApplicable.push("New-service 6-month check · 7.1.2");
  if (selections.noncontinuousService) findings.push({ id: "noncontinuous", severity: "info", title: "Noncontinuous service", detail: "Internal/on-stream intervals may count years of actual operation only if, while idle, the vessel is isolated and not exposed to a corrosive internal environment. External intervals stay calendar-based.", clauses: "6.5.1.4 · 6.4.2" });

  // Damage and construction details.
  if (selections.lining === "non-integral") { findings.push({ id: "liner", severity: "review", title: "Strip or plate lining", detail: "A nonintegrally bonded liner prevents the conventional on-stream substitution. Inspect the lining and investigate behind any damaged, bulged or cracked areas.", clauses: "5.5.2.3 · 6.5.2.1(b)(7)" }); references.add("linings"); }
  else if (selections.lining === "nonmetallic") { findings.push({ id: "nonmetallic-lining", severity: "info", title: "Nonmetallic lining or coating (e.g. rubber)", detail: "No separate fixed interval. Thoroughly examine the lining; remove locally where damaged or bulged to check the substrate. Establish the bonding arrangement before claiming on-stream substitution; external NDE is limited by linings.", clauses: "5.5.2.3 · 5.5.3.2(f) · 6.5.2.2" }); references.add("linings"); }
  else if (selections.lining === "integral") { findings.push({ id: "clad", severity: "info", title: "Cladding or weld overlay", detail: "External NDE is limited by cladding. Repairs to clad or overlay need an approved procedure.", clauses: "5.5.3.2(f) · 8.3.4" }); references.add("linings"); }
  if (selections.cyclicService) { findings.push({ id: "cyclic", severity: "review", title: "Cyclic service — fatigue", detail: "Evaluate for fatigue cracking: original fatigue design, attachments and nozzles, weld peaking, dents, corrosion effects; plan suitable crack detection (angle-beam UT, WFMT, TOFD) and out-of-roundness checks.", clauses: "5.4.4" }); references.add("damage"); }
  if (selections.hfAlkylation) { findings.push({ id: "hf", severity: "review", title: "HF alkylation service", detail: "Inspection planning follows API RP 751.", clauses: "5.4.5" }); references.add("damage"); }
  if (context.actualThicknessMm > 50) findings.push({ id: "heavy-wall", severity: "info", title: "Heavy-wall vessel (over 50 mm)", detail: "Establish a minimum allowable temperature and start-up/shutdown procedures to limit brittle fracture risk; pressure-test metal temperature at least MDMT/MAT + 17 °C.", clauses: "5.4.6 · 5.8.7.2" });
  if (selections.buried) { findings.push({ id: "buried", severity: "review", title: "Buried vessel", detail: "Interval set from CP effectiveness and corrosion data from connected piping, buried coupons, the vessel itself or a similar vessel. API 570 buried piping intervals do not apply. Consider internal scanning UT for external corrosion.", clauses: "5.5.4.2" }); references.add("buried"); }
  else notApplicable.push("Buried vessel · 5.5.4.2");

  // CUI / CUF.
  const range = CUI_RANGE_C[selections.cuiMaterial];
  const inRange = operatingTemperatureC >= range.low && operatingTemperatureC <= range.high;
  const cuiSusceptible = selections.insulated && (inRange || selections.intermittentService);
  if (cuiSusceptible) { findings.push({ id: "cui", severity: "cui", title: `CUI susceptible — ${range.label}${!inRange && selections.intermittentService ? " (intermittent service)" : ""}`, detail: "Plan CUI inspection at stiffening/insulation rings, nozzles and manways, clips and supports, damaged insulation or failed caulking, and top and bottom heads. Penetrations can sit in the range even when the shell does not. API 510 sets no percentage table (unlike API 570 Table 2); extent depends on consequence, history and insulation condition. If CUI is found, inspect the other susceptible areas.", clauses: "5.5.6.1 · 5.5.6.2 · 5.5.6.3" }); references.add("cui"); }
  else if (selections.insulated) findings.push({ id: "cui-outside", severity: "info", title: "Insulated, outside the CUI range", detail: `Operating at ${fmt(operatingTemperatureC, 0)} °C (${range.label}). Check nozzles, supports and other penetrations that may run inside the range, and intermittent operation.`, clauses: "5.5.6.1" });
  else notApplicable.push("CUI · 5.5.6");
  if (selections.fireproofed) { findings.push({ id: "cuf", severity: "info", title: "Fireproofing — CUF", detail: "External inspections check fireproofing for spalling, cracking, bulging and rust staining; investigate and schedule maintenance when damaged.", clauses: "5.5.6.4" }); references.add("cui"); }

  // PRD, deferral, records.
  if (prdIntervalYears !== null) { findings.push({ id: "prd", severity: "info", title: `PRD test and inspection — up to ${prdIntervalYears} years`, detail: `${selections.prdService === "clean" ? "Clean, nonfouling and noncorrosive service" : "Typical process service"}, unless documented experience or RBI supports longer. Pop-test as received before cleaning; re-evaluate the interval if a device is fouled, stuck or fails; full visual on-stream check after reinstallation.`, clauses: "6.6.3.2 · 6.6.3.3 · 6.6.3.4 · 6.6.3.5" }); references.add("prd"); }
  if (maxSimplifiedDeferralMonths !== null) { findings.push({ id: "deferral", severity: "info", title: "If the due date cannot be met", detail: `Simplified deferral up to ${fmt(maxSimplifiedDeferralMonths, 1)} months (10% of the interval or 6 months, whichever is less), once, with history support, inspector and operations consent, and records updated before the due date. Otherwise the documented risk-based deferral applies. Operating past the due date without a valid deferral is not permitted.`, clauses: "6.7.1 · 6.7.2 · 6.7.3" }); references.add("deferral"); }
  findings.push({ id: "records", severity: "record", title: "Records to update", detail: "Inspection date, next scheduled date, inspector, equipment ID, scope and results; rate and remaining life of the limiting component. Approved results posted to the inspection data system within 90 days.", clauses: "7.8.2(b) · 7.8.4" });
  findings.push({ id: "damage-mechanisms", severity: "info", title: "Wall-loss life is not the only basis", detail: "Cracking, HTHA, creep, embrittlement, blistering and localized damage can need shorter intervals or other methods; evaluate such damage by FFS.", clauses: "5.1.2.2 · 5.4 · 7.5" });

  const shownState = state === "acceptable" && findings.some((f) => f.severity === "review" || f.severity === "stop") ? "acceptable-review" : state;
  return {
    state: shownState,
    remainingLifeYears, halfLifeYears,
    internalIntervalYears: state === "exempt-internal" ? null : internal,
    thicknessIntervalYears: state === "exempt-internal" ? null : thicknessInterval,
    externalIntervalYears: state === "exempt-internal" ? 5 : external,
    prdIntervalYears, governingTerm, maxSimplifiedDeferralMonths, operatingTemperatureC, cuiSusceptible, mawpCheck,
    onStreamChecks, onStreamEligible, derivation, findings, notApplicable, relevantReferenceIds: [...references],
  };
}
