/**
 * API 570 inspection interval findings (5th Edition, February 2024).
 *
 * Additive, read-only evaluation layer. It consumes the existing API 570 piping
 * result (remaining life, corrosion rates, thicknesses) and never changes any
 * value produced by calculateApi570Piping. All text is original explanatory
 * wording with clause citations; no standards tables are reproduced.
 */
import type { Api570PipingInputSI } from "../contracts.ts";
import { calculateApi570Piping } from "./piping.ts";

export type Api570PipingClass = 1 | 2 | 3 | 4;
export type Api570IntervalBasis = "table1" | "rbi";
export type Api570CircuitType = "normal" | "injection" | "mixing" | "deadleg" | "sai" | "sbp-primary" | "sbp-secondary" | "buried";
export type Api570CuiMaterial = "carbon-low-alloy" | "austenitic-ss" | "duplex-ss";
export type Api570SoilResistivityBand = "below-2000" | "2000-10000" | "above-10000";
export type Api570FindingSeverity = "pass" | "review" | "cui" | "info" | "record" | "stop";

export interface Api570ServiceOption {
  id: string;
  label: string;
  suggestedClass: Api570PipingClass;
  clause: string;
  /** Listed as optional under API 570 1.2.2. */
  optionalUnderApi570?: boolean;
}

/** Service descriptions are paraphrased from API 570 6.3.4.2 to 6.3.4.5 and 1.2.2. */
export const API570_SERVICE_OPTIONS: readonly Api570ServiceOption[] = [
  { id: "c1-light-hc", label: "Rapidly vaporizing hydrocarbons (e.g. C2–C4 / LPG)", suggestedClass: 1, clause: "6.3.4.2(b)" },
  { id: "c1-autorefrigerate", label: "Flammable service that can autorefrigerate (brittle fracture)", suggestedClass: 1, clause: "6.3.4.2(a)" },
  { id: "c1-h2s", label: "Gas stream with H₂S above 3 wt%", suggestedClass: 1, clause: "6.3.4.2(c)" },
  { id: "c1-hcl", label: "Anhydrous hydrogen chloride", suggestedClass: 1, clause: "6.3.4.2(d)" },
  { id: "c1-hf", label: "HF acid", suggestedClass: 1, clause: "6.3.4.2(e)" },
  { id: "c1-over-water", label: "Piping over / adjacent to water or over public throughways", suggestedClass: 1, clause: "6.3.4.2(f)" },
  { id: "c1-autoignition", label: "Flammable service above autoignition temperature", suggestedClass: 1, clause: "6.3.4.2(g)" },
  { id: "c2-hydrocarbon", label: "On-site hydrocarbons between flash point and boiling point", suggestedClass: 2, clause: "6.3.4.3(a)" },
  { id: "c2-fuel-gas", label: "On-site hydrogen, fuel gas or natural gas", suggestedClass: 2, clause: "6.3.4.3(b)" },
  { id: "c2-acid-caustic", label: "On-site strong acids and caustics", suggestedClass: 2, clause: "6.3.4.3(c)" },
  { id: "c2-other", label: "Other process service not in Class 1, 3 or 4", suggestedClass: 2, clause: "6.3.4.3" },
  { id: "c3-hydrocarbon", label: "On-site hydrocarbons below flash point", suggestedClass: 3, clause: "6.3.4.4(a)" },
  { id: "c3-offsite-product", label: "Off-site distillate / product lines (storage, loading)", suggestedClass: 3, clause: "6.3.4.4(b)" },
  { id: "c3-tank-farm", label: "Tank farm piping", suggestedClass: 3, clause: "6.3.4.4(c)" },
  { id: "c3-acid-caustic", label: "Off-site acids and caustics", suggestedClass: 3, clause: "6.3.4.4(d)" },
  { id: "c3-fuel-gas", label: "Off-site hydrogen, fuel gas or natural gas", suggestedClass: 3, clause: "6.3.4.4(e)" },
  { id: "c4-steam", label: "Steam and steam condensate", suggestedClass: 4, clause: "6.3.4.5(a)", optionalUnderApi570: true },
  { id: "c4-water", label: "Water incl. boiler feed water / stripped sour water", suggestedClass: 4, clause: "6.3.4.5(d)", optionalUnderApi570: true },
  { id: "c4-air", label: "Air", suggestedClass: 4, clause: "6.3.4.5(b)" },
  { id: "c4-nitrogen", label: "Nitrogen", suggestedClass: 4, clause: "6.3.4.5(c)" },
  { id: "c4-lube-oil", label: "Lube oil and seal oil", suggestedClass: 4, clause: "6.3.4.5(e)" },
  { id: "c4-category-d", label: "ASME B31.3 Category D service", suggestedClass: 4, clause: "6.3.4.5(f)", optionalUnderApi570: true },
  { id: "c4-plumbing", label: "Plumbing and sewers", suggestedClass: 4, clause: "6.3.4.5(g)" },
] as const;

export function api570ServiceOptionFor(id: string): Api570ServiceOption {
  return API570_SERVICE_OPTIONS.find((option) => option.id === id) ?? API570_SERVICE_OPTIONS.find((option) => option.id === "c2-other")!;
}

export const API570_CIRCUIT_TYPE_LABELS: Record<Api570CircuitType, string> = {
  normal: "Normal process circuit",
  injection: "Injection point circuit",
  mixing: "Mixing point circuit",
  deadleg: "Deadleg",
  sai: "Soil-to-air interface",
  "sbp-primary": "Small-bore piping — primary",
  "sbp-secondary": "Small-bore piping — secondary",
  buried: "Buried piping",
};

export interface Api570IntervalSelections {
  pipingClass: Api570PipingClass;
  serviceId: string;
  circuitType: Api570CircuitType;
  basis: Api570IntervalBasis;
  insulated: boolean;
  cuiMaterial: Api570CuiMaterial;
  /** Blank uses the calculator design temperature. */
  operatingTemperatureC: string;
  intermittentService: boolean;
  applyShortLifeException: boolean;
  newServiceUncertainRate: boolean;
  noncontinuousService: boolean;
  recentlyReplaced: boolean;
  soilResistivity: Api570SoilResistivityBand;
  effectiveCathodicProtection: boolean;
}

export function createApi570IntervalSelections(): Api570IntervalSelections {
  return {
    pipingClass: 2,
    serviceId: "c2-hydrocarbon",
    circuitType: "normal",
    basis: "table1",
    insulated: false,
    cuiMaterial: "carbon-low-alloy",
    operatingTemperatureC: "",
    intermittentService: false,
    applyShortLifeException: false,
    newServiceUncertainRate: false,
    noncontinuousService: false,
    recentlyReplaced: false,
    soilResistivity: "2000-10000",
    effectiveCathodicProtection: false,
  };
}

/** Rebuilds saved or imported selections, keeping only known values. */
export function normalizeApi570IntervalSelections(raw: unknown): Api570IntervalSelections | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const source = raw as Record<string, unknown>;
  const base = createApi570IntervalSelections();
  const pick = <T extends string | number>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? value as T : fallback);
  const flag = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);
  return {
    pipingClass: pick(source.pipingClass, [1, 2, 3, 4] as const, base.pipingClass),
    serviceId: pick(source.serviceId, API570_SERVICE_OPTIONS.map((option) => option.id), base.serviceId),
    circuitType: pick(source.circuitType, Object.keys(API570_CIRCUIT_TYPE_LABELS) as Api570CircuitType[], base.circuitType),
    basis: pick(source.basis, ["table1", "rbi"] as const, base.basis),
    insulated: flag(source.insulated, base.insulated),
    cuiMaterial: pick(source.cuiMaterial, ["carbon-low-alloy", "austenitic-ss", "duplex-ss"] as const, base.cuiMaterial),
    operatingTemperatureC: typeof source.operatingTemperatureC === "string" && source.operatingTemperatureC.length <= 16 ? source.operatingTemperatureC : base.operatingTemperatureC,
    intermittentService: flag(source.intermittentService, base.intermittentService),
    applyShortLifeException: flag(source.applyShortLifeException, base.applyShortLifeException),
    newServiceUncertainRate: flag(source.newServiceUncertainRate, base.newServiceUncertainRate),
    noncontinuousService: flag(source.noncontinuousService, base.noncontinuousService),
    recentlyReplaced: flag(source.recentlyReplaced, base.recentlyReplaced),
    soilResistivity: pick(source.soilResistivity, ["below-2000", "2000-10000", "above-10000"] as const, base.soilResistivity),
    effectiveCathodicProtection: flag(source.effectiveCathodicProtection, base.effectiveCathodicProtection),
  };
}

/** Values read from the existing piping calculation. Nothing here is recalculated. */
export interface Api570IntervalContext {
  ok: boolean;
  actualThicknessMm: number;
  previousThicknessMm: number;
  minimumThicknessMm: number;
  minimumIsAlertBasis: boolean;
  pressureDesignThicknessMm: number;
  remainingLifeYears: number;
  longTermRateMmPerYear: number;
  shortTermRateMmPerYear: number;
  governingRateMmPerYear: number;
  longRateAvailable: boolean;
  shortRateAvailable: boolean;
  designPressureMpa: number;
  designTemperatureC: number;
}

export type Api570IntervalState = "incomplete" | "below-minimum" | "short-life" | "acceptable" | "acceptable-review" | "owner-defined" | "rbi";
export type Api570IntervalGoverningTerm = "half-life" | "class-maximum" | "injection-limit" | "short-life-exception" | "half-life-short" | "new-service" | "no-rate-class-maximum" | "none";

export interface Api570IntervalFinding {
  id: string;
  severity: Api570FindingSeverity;
  title: string;
  detail: string;
  clauses: string;
}

export interface Api570IntervalDerivationRow {
  label: string;
  rule: string;
  value: string;
  clause: string;
  governing?: boolean;
}

export interface Api570MawpIntervalCheck {
  effectiveThicknessMm: number;
  mawpMpa: number;
  designPressureMpa: number;
  ok: boolean;
  borderline: boolean;
}

export interface Api570IntervalEvaluation {
  state: Api570IntervalState;
  service: Api570ServiceOption;
  remainingLifeYears: number | null;
  halfLifeYears: number | null;
  classMaximumYears: number | null;
  circuitLimitYears: number | null;
  thicknessIntervalYears: number | null;
  governingTerm: Api570IntervalGoverningTerm;
  externalIntervalYears: number | null;
  maxSimplifiedDeferralMonths: number | null;
  operatingTemperatureC: number;
  cuiSusceptible: boolean;
  cuiTargets: { damagedPercent: number; undamagedPercent: number } | null;
  buriedIntervals: { inspectionYears: number; leakTestYears: number } | null;
  mawpCheck: Api570MawpIntervalCheck | null;
  derivation: Api570IntervalDerivationRow[];
  findings: Api570IntervalFinding[];
  notApplicable: string[];
  relevantReferenceIds: string[];
}

const THICKNESS_MAX: Record<Api570PipingClass, number | null> = { 1: 5, 2: 10, 3: 10, 4: null };
const EXTERNAL_MAX: Record<Api570PipingClass, number | null> = { 1: 5, 2: 5, 3: 10, 4: null };
const CUI_TARGETS: Record<Api570PipingClass, { damagedPercent: number; undamagedPercent: number } | null> = {
  1: { damagedPercent: 75, undamagedPercent: 50 },
  2: { damagedPercent: 50, undamagedPercent: 33 },
  3: { damagedPercent: 25, undamagedPercent: 10 },
  4: null,
};
const CUI_RANGE_C: Record<Api570CuiMaterial, { low: number; high: number; label: string }> = {
  "carbon-low-alloy": { low: -12, high: 177, label: "carbon / low-alloy steel −12 °C to 177 °C" },
  "austenitic-ss": { low: 60, high: 177, label: "austenitic stainless steel 60 °C to 177 °C" },
  "duplex-ss": { low: 138, high: 177, label: "duplex stainless steel 138 °C to 177 °C" },
};
const BURIED_INTERVALS: Record<Api570SoilResistivityBand, { inspection: number; leakWithCp: number; leakWithoutCp: number; label: string }> = {
  "below-2000": { inspection: 5, leakWithCp: 5, leakWithoutCp: 2.5, label: "< 2,000 Ω·cm" },
  "2000-10000": { inspection: 10, leakWithCp: 10, leakWithoutCp: 5, label: "2,000–10,000 Ω·cm" },
  "above-10000": { inspection: 15, leakWithCp: 15, leakWithoutCp: 7.5, label: "> 10,000 Ω·cm" },
};
/** App screening threshold for a "significant" short/long rate difference; not a code value. */
export const API570_RATE_DIFFERENCE_SCREEN = 0.25;
/** 150 psig in MPa, for API 570 1.2.1(f). */
const GAS_INCLUDED_PRESSURE_MPA = 1.0342;

const fmt = (value: number, digits = 2): string => (Number.isFinite(value) ? Number(value.toFixed(digits)).toString() : "—");
const finite = (value: number): number => (Number.isFinite(value) ? value : 0);

/**
 * Applies API 570 7.5 / Annex C: MAWP at the proposed interval uses the
 * measured thickness minus twice the corrosion loss expected before the next
 * inspection. The existing piping engine is called unchanged with that
 * thickness, so the same code route, allowance handling and equation apply.
 */
export function evaluateApi570IntervalMawp(engineInput: Api570PipingInputSI, governingRateMmPerYear: number, intervalYears: number): Api570MawpIntervalCheck | null {
  if (!(intervalYears > 0) || !(engineInput.actualThicknessMm > 0)) return null;
  const effectiveThicknessMm = engineInput.actualThicknessMm - (2 * Math.max(finite(governingRateMmPerYear), 0) * intervalYears);
  if (!(effectiveThicknessMm > 0)) return { effectiveThicknessMm, mawpMpa: 0, designPressureMpa: engineInput.designPressureMpa, ok: false, borderline: false };
  const mawpMpa = calculateApi570Piping({ ...engineInput, actualThicknessMm: effectiveThicknessMm }).governingMawpMpa;
  const designPressureMpa = engineInput.designPressureMpa;
  const ok = mawpMpa > 0 && mawpMpa >= designPressureMpa - 1e-9;
  const borderline = ok && designPressureMpa > 0 && (mawpMpa - designPressureMpa) / designPressureMpa < 0.01;
  return { effectiveThicknessMm, mawpMpa, designPressureMpa, ok, borderline };
}

/** Adds whole months to a year/month (month 1–12). */
export function addMonthsToYearMonth(year: number, month: number, monthsToAdd: number): { year: number; month: number } {
  const index = (year * 12) + (month - 1) + Math.round(monthsToAdd);
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function evaluateApi570InspectionInterval(context: Api570IntervalContext, selections: Api570IntervalSelections, engineInput?: Api570PipingInputSI): Api570IntervalEvaluation {
  const service = api570ServiceOptionFor(selections.serviceId);
  const pipingClass = selections.pipingClass;
  const findings: Api570IntervalFinding[] = [];
  const notApplicable: string[] = [];
  const references = new Set<string>(["table1", "half-life", "classes", "rates", "records"]);
  const derivation: Api570IntervalDerivationRow[] = [];
  const operatingTemperatureC = selections.operatingTemperatureC.trim() && Number.isFinite(Number(selections.operatingTemperatureC))
    ? Number(selections.operatingTemperatureC)
    : finite(context.designTemperatureC);

  const rate = Math.max(finite(context.governingRateMmPerYear), 0);
  const margin = finite(context.actualThicknessMm) - finite(context.minimumThicknessMm);
  const ready = context.ok && context.actualThicknessMm > 0 && context.minimumThicknessMm > 0;
  const belowMinimum = ready && margin <= 0;
  const remainingLifeYears = ready && !belowMinimum && rate > 0 ? Math.max(finite(context.remainingLifeYears), 0) : null;
  const halfLifeYears = remainingLifeYears === null ? null : remainingLifeYears / 2;
  const classMaximumYears = THICKNESS_MAX[pipingClass];
  const circuitLimitYears = selections.circuitType === "injection" ? 3 : null;
  const externalIntervalYears = EXTERNAL_MAX[pipingClass];

  let thicknessIntervalYears: number | null = null;
  let governingTerm: Api570IntervalGoverningTerm = "none";
  let state: Api570IntervalState = "acceptable";

  if (!ready) {
    state = "incomplete";
  } else if (belowMinimum) {
    state = "below-minimum";
  } else if (selections.basis === "rbi") {
    state = "rbi";
  } else if (pipingClass === 4) {
    state = "owner-defined";
  } else {
    const caps: Array<{ value: number; term: Api570IntervalGoverningTerm }> = [];
    if (classMaximumYears !== null) caps.push({ value: classMaximumYears, term: rate > 0 ? "class-maximum" : "no-rate-class-maximum" });
    if (circuitLimitYears !== null) caps.push({ value: circuitLimitYears, term: "injection-limit" });
    if (remainingLifeYears !== null && halfLifeYears !== null) {
      if (remainingLifeYears < 4 && selections.applyShortLifeException) {
        caps.push({ value: Math.min(remainingLifeYears, 2), term: "short-life-exception" });
      } else {
        caps.push({ value: halfLifeYears, term: remainingLifeYears < 4 ? "half-life-short" : "half-life" });
      }
    }
    const governing = caps.reduce((lowest, item) => (item.value < lowest.value - 1e-12 ? item : lowest), caps[0]!);
    thicknessIntervalYears = governing.value;
    governingTerm = governing.term;
    if (selections.newServiceUncertainRate && thicknessIntervalYears > 0.5) { thicknessIntervalYears = 0.5; governingTerm = "new-service"; }
    if (remainingLifeYears !== null && remainingLifeYears < 4) state = "short-life";
  }

  // Derivation table (only for the conventional route with an interval).
  if (thicknessIntervalYears !== null) {
    derivation.push({ label: "Half remaining life", rule: remainingLifeYears === null ? "No corrosion rate — remaining life not finite" : `RL ÷ 2 = ${fmt(remainingLifeYears)} ÷ 2`, value: halfLifeYears === null ? "—" : `${fmt(halfLifeYears)} yr`, clause: "6.3.3", governing: governingTerm === "half-life" || governingTerm === "half-life-short" });
    derivation.push({ label: "Class maximum (thickness)", rule: `Class ${pipingClass}`, value: classMaximumYears === null ? "Owner-defined" : `${classMaximumYears} yr`, clause: "Table 1", governing: governingTerm === "class-maximum" || governingTerm === "no-rate-class-maximum" });
    derivation.push({ label: "Circuit-type limit", rule: selections.circuitType === "injection" ? "Injection point" : `${API570_CIRCUIT_TYPE_LABELS[selections.circuitType]} — no fixed limit`, value: circuitLimitYears === null ? "—" : `${circuitLimitYears} yr`, clause: "Table 1 note a · 5.10", governing: governingTerm === "injection-limit" });
    derivation.push({ label: "Remaining life below 4 years", rule: remainingLifeYears !== null && remainingLifeYears < 4 ? (selections.applyShortLifeException ? `Exception applied: min(RL, 2) = min(${fmt(remainingLifeYears)}, 2)` : "Exception available but not applied") : "Not applicable", value: governingTerm === "short-life-exception" ? `${fmt(thicknessIntervalYears)} yr` : "—", clause: "6.3.3", governing: governingTerm === "short-life-exception" });
    if (selections.newServiceUncertainRate) derivation.push({ label: "New service, uncertain rate", rule: "First on-stream wall-loss check", value: "0.5 yr", clause: "7.3", governing: governingTerm === "new-service" });
    derivation.push({ label: "Thickness interval", rule: "Lowest of the applicable limits", value: `${fmt(thicknessIntervalYears)} yr`, clause: "6.3.3", governing: true });
  }

  const maxSimplifiedDeferralMonths = thicknessIntervalYears === null ? null : Math.min(thicknessIntervalYears * 12 * 0.1, 6);

  // ---- Findings ---------------------------------------------------------
  if (state === "incomplete") {
    findings.push({ id: "incomplete", severity: "info", title: "Complete the calculation above", detail: "Interval findings appear once the piping calculation has a valid current thickness and governing minimum thickness.", clauses: "6.3.3" });
  }
  if (state === "below-minimum") {
    findings.push(context.minimumIsAlertBasis
      ? { id: "below-minimum", severity: "stop", title: "At or below the API 574 alert thickness", detail: "The governing minimum here is the alert threshold, not the required thickness. Check against the required (pressure/structural) thickness, then evaluate, increase monitoring, or plan repair or replacement.", clauses: "7.6 · 3.1.62 · API 574" }
      : { id: "below-minimum", severity: "stop", title: "At or below the governing minimum thickness", detail: "No inspection interval is set. Evaluate for continued service (Fitness-For-Service) or remove from service until repair or replacement.", clauses: "7.7 · 7.14" });
    references.add("damage");
  }
  if (ready && !belowMinimum && rate <= 0) {
    findings.push({ id: "zero-rate", severity: "review", title: "No measurable corrosion rate", detail: "A zero rate does not give unlimited life. The class maximum is used; confirm the rate with additional readings or a corrosion specialist, and record the basis.", clauses: "7.1.2 · 7.3 · 7.4" });
  }
  if (state === "rbi") {
    findings.push({ id: "rbi", severity: "info", title: "Interval set by RBI (API 580)", detail: "The RBI due date may exceed the half-life rule and Table 1 limits. Update the assessment after each inspection, after significant process or component changes, and after any unexpected failure; review and approve at least every 10 years.", clauses: "5.2.3 · 6.1.1 · 6.3.2" });
    references.add("rbi");
  } else {
    notApplicable.push("RBI 10-year reassessment · 5.2.3");
  }
  if (state === "owner-defined") {
    findings.push({ id: "class4", severity: "info", title: "Class 4 — interval set by the owner-operator", detail: `Inspection of Class 4 piping is optional and based on reliability and business needs.${service.optionalUnderApi570 ? " This service is also listed as optional under API 570." : ""} Half remaining life (${halfLifeYears === null ? "—" : `${fmt(halfLifeYears)} yr`}) is shown for information.`, clauses: `6.3.3 · 6.3.4.5${service.optionalUnderApi570 ? " · 1.2.2" : ""}` });
  }
  if (state === "acceptable" || state === "short-life") {
    if (governingTerm === "half-life" || governingTerm === "class-maximum") {
      findings.push({ id: "within-table1", severity: "pass", title: "Thickness interval within Table 1 limits", detail: `Set at the lower of half the remaining life and the Class ${pipingClass} maximum. Review the interval after this and every inspection, and when an IOW limit is exceeded.`, clauses: "6.3.3 · Table 1" });
    }
  }
  if (remainingLifeYears !== null && remainingLifeYears < 4 && !belowMinimum) {
    findings.push({ id: "short-life", severity: "review", title: "Remaining life below 4 years", detail: selections.applyShortLifeException
      ? `Permitted exception applied: interval = full remaining life up to 2 years (${fmt(Math.min(remainingLifeYears, 2))} yr). This is permitted, not mandatory — plan repair or replacement.`
      : `Interval uses half the remaining life (${fmt(remainingLifeYears / 2)} yr). The code permits using the full remaining life up to 2 years; plan repair or replacement.`, clauses: "6.3.3" });
  } else {
    notApplicable.push("Remaining life < 4 yr exception · 6.3.3");
  }
  if (context.minimumIsAlertBasis) {
    findings.push({ id: "alert-basis", severity: "info", title: "Remaining life is time to the alert threshold", detail: "The governing minimum is the API 574 alert thickness, so the interval is planned to the alert threshold rather than to the required thickness.", clauses: "3.1.62 · 7.6" });
  }

  // Corrosion rates.
  if (context.longRateAvailable && context.shortRateAvailable && context.longTermRateMmPerYear > 0 && context.shortTermRateMmPerYear > 0) {
    const ratio = context.shortTermRateMmPerYear / context.longTermRateMmPerYear;
    if (Math.abs(ratio - 1) > API570_RATE_DIFFERENCE_SCREEN) {
      const higher = ratio > 1 ? "short-term" : "long-term";
      findings.push({ id: "rate-difference", severity: "review", title: `Short-term and long-term rates differ by ${fmt(Math.abs(ratio - 1) * 100, 0)}%`, detail: `ST ${fmt(context.shortTermRateMmPerYear, 3)} vs LT ${fmt(context.longTermRateMmPerYear, 3)} mm/yr; the calculator uses the higher (${higher}) rate. The inspector, with a corrosion specialist, should confirm the rate that reflects current process conditions and investigate the cause. Screening flag at ±25% is an app setting, not a code value.`, clauses: "7.1.2 · 6.5.4(b)" });
    }
  }
  if (context.previousThicknessMm > 0 && context.actualThicknessMm > 0) {
    const change = (context.actualThicknessMm - context.previousThicknessMm) / context.previousThicknessMm;
    if (Math.abs(change) >= 0.1) {
      findings.push({ id: "anomaly", severity: "review", title: `Thickness ${change > 0 ? "gain" : "loss"} of ${fmt(Math.abs(change) * 100, 0)}% since the previous reading`, detail: "A change of 10% or more is the code's example of a reading that may need verification: repeat the reading, use another technician or a different calibrated instrument, and review the UT accuracy factors. This is not an acceptance tolerance.", clauses: "6.5.5 · 5.7.1" });
    }
  }
  if (selections.newServiceUncertainRate) {
    findings.push({ id: "new-service", severity: "review", title: "New service — rate not yet established", detail: "If no similar-service data, sensors, specialist estimate or published data can be applied with confidence, measure on-stream wall loss after 6 months, then at suitable intervals until a credible rate is established.", clauses: "7.3 · 6.2.2" });
    references.add("new-service");
  } else {
    notApplicable.push("New-service 6-month check · 7.3");
  }
  if (selections.recentlyReplaced) {
    findings.push({ id: "replacement", severity: "info", title: "Repaired or in-kind replacement piping", detail: "Base the corrosion rate on the previous worst-case measured rate at that location or the circuit average rate — not on zero.", clauses: "7.4" });
  }
  if (selections.noncontinuousService) {
    findings.push({ id: "noncontinuous", severity: "info", title: "Noncontinuous service", detail: "The thickness interval may count years of actual operation instead of calendar years only if, while idle, the piping is isolated from process fluids and not exposed to a corrosive internal environment. Otherwise review the rates carefully.", clauses: "6.3.3" });
  }

  // MAWP at the proposed interval (7.5, Annex C), using the unchanged piping engine.
  const mawpCheck = engineInput && thicknessIntervalYears !== null ? evaluateApi570IntervalMawp(engineInput, rate, thicknessIntervalYears) : null;
  if (mawpCheck) {
    derivation.push({ label: "MAWP at proposed interval", rule: `t = ${fmt(context.actualThicknessMm)} − 2 × ${fmt(rate, 3)} × ${fmt(thicknessIntervalYears ?? 0)} = ${fmt(mawpCheck.effectiveThicknessMm)} mm`, value: `${fmt(mawpCheck.mawpMpa, 3)} vs design ${fmt(mawpCheck.designPressureMpa, 3)} MPa ${mawpCheck.ok ? "✓" : "✗"}`, clause: "7.5 · Annex C" });
    findings.push(mawpCheck.ok
      ? { id: "mawp", severity: mawpCheck.borderline ? "review" : "pass", title: mawpCheck.borderline ? "MAWP at the interval is just at design pressure" : "MAWP supported for the full interval", detail: `Thickness minus twice the loss expected before the next inspection (${fmt(mawpCheck.effectiveThicknessMm)} mm) gives MAWP ${fmt(mawpCheck.mawpMpa, 3)} MPa against design pressure ${fmt(mawpCheck.designPressureMpa, 3)} MPa, using the same code route as the calculator. The Future MAWP shown in the results above is unchanged.`, clauses: "7.5 · Annex C" }
      : { id: "mawp", severity: "stop", title: "MAWP at the interval falls below design pressure", detail: `With twice the expected loss deducted (${fmt(mawpCheck.effectiveThicknessMm)} mm), MAWP is ${fmt(mawpCheck.mawpMpa, 3)} MPa against design ${fmt(mawpCheck.designPressureMpa, 3)} MPa. Shorten the interval, confirm normal operating pressure stays below this MAWP for the period, or renew before the due date.`, clauses: "7.5 · Annex C" });
    references.add("mawp");
  }

  // Service / classification.
  if (service.suggestedClass !== pipingClass) {
    findings.push({ id: "class-mismatch", severity: "review", title: `Selected Class ${pipingClass} differs from the service suggestion (Class ${service.suggestedClass})`, detail: "Record the justification. Classification is based on consequence of a leak; review it when service conditions change.", clauses: `6.3.4.1 · ${service.clause}` });
  }
  if (service.id === "c4-nitrogen" && context.designPressureMpa > GAS_INCLUDED_PRESSURE_MPA) {
    findings.push({ id: "gas-150", severity: "review", title: "Gaseous nitrogen above 150 psig", detail: "Gaseous He, H₂, O₂ and N₂ above 150 psig are listed as included services. Confirm the class and inspection program.", clauses: "1.2.1(f)" });
  }
  if (service.suggestedClass === 1 || service.suggestedClass === 2 || service.suggestedClass === 3) {
    if (service.id.includes("hydrocarbon") || service.id === "c1-light-hc" || service.id === "c1-autoignition") {
      findings.push({ id: "temperature-class", severity: "info", title: "Confirm class against operating temperature", detail: "Operating temperature relative to flash point, boiling point and autoignition temperature changes the consequence of a release and can change the class.", clauses: "6.3.4.1 NOTE" });
    }
  }

  // Circuit type.
  switch (selections.circuitType) {
    case "injection":
      findings.push({ id: "injection", severity: "review", title: "Injection point circuit — 3-year thickness limit", detail: "Upstream limit: greater of 300 mm or 3 diameters. Downstream limit: second change in flow direction, or 7.6 m past the first change, whichever is less. Examine from 300 mm upstream to at least 10 diameters downstream using RT, UT scanning or close-grid UT; check the quill orientation. Longer intervals need corrosion specialist review or a valid RBI.", clauses: "5.10 · Table 1 note a" });
      references.add("special-circuits");
      break;
    case "mixing":
      findings.push({ id: "mixing", severity: "review", title: "Mixing point circuit", detail: "Review the degradation rate against the parent streams; may need a separate circuit, special techniques and shorter intervals. Review the plan when flow regime, composition or construction changes.", clauses: "5.9 · Table 1 note a" });
      references.add("special-circuits");
      break;
    case "deadleg":
      findings.push({ id: "deadleg", severity: "review", title: "Deadleg", detail: "Track potentially corrosive deadlegs as a separate circuit. Profile RT for NPS 8 and smaller; scanning UT or RT for larger. Horizontal deadlegs that may not run liquid-full need all four quadrants at each CML.", clauses: "6.6.2" });
      references.add("special-circuits");
      break;
    case "sai":
      findings.push({ id: "sai", severity: "info", title: "Soil-to-air interface", detail: "External visual interval follows the class; Table 1 gives no separate thickness interval. See API 574 for SAI practice.", clauses: "Table 1 note b · 3.1.99" });
      references.add("special-circuits");
      break;
    case "sbp-primary":
      findings.push({ id: "sbp-primary", severity: "info", title: "Primary small-bore piping", detail: "Inspect to all requirements for primary piping, including damage other than wall thinning and mechanical overload of vents, drains and bridles.", clauses: "6.6.1" });
      references.add("special-circuits");
      break;
    case "sbp-secondary":
      findings.push({ id: "sbp-secondary", severity: pipingClass <= 2 ? "review" : "info", title: "Secondary small-bore piping", detail: pipingClass <= 2 ? "Class 1 and 2 secondary SBP is inspected to the same requirements as primary piping when RBI is not used." : "Inspection of Class 3 and 4 secondary SBP is optional at the owner-operator's discretion.", clauses: "6.6.1" });
      references.add("special-circuits");
      break;
    case "buried":
      references.add("buried");
      break;
    default:
      break;
  }
  if (selections.circuitType !== "injection") notApplicable.push("Injection point 3-yr limit · 5.10");
  if (selections.circuitType !== "deadleg") notApplicable.push("Deadleg profile RT · 6.6.2");
  if (selections.circuitType !== "mixing") notApplicable.push("Mixing point review · 5.9");

  let buriedIntervals: Api570IntervalEvaluation["buriedIntervals"] = null;
  if (selections.circuitType === "buried") {
    const band = BURIED_INTERVALS[selections.soilResistivity];
    buriedIntervals = { inspectionYears: band.inspection, leakTestYears: selections.effectiveCathodicProtection ? band.leakWithCp : band.leakWithoutCp };
    findings.push({ id: "buried", severity: "review", title: `Buried piping — soil ${band.label}`, detail: `${selections.effectiveCathodicProtection ? "With effective CP: alternate leak test" : `Without effective CP: inspection every ${band.inspection} yr (in-line inspection or excavation), or alternate leak test`} every ${buriedIntervals.leakTestYears} yr. Leak test: liquid at ≥ 110% of maximum operating pressure for 8 h, re-check at 4 h; a drop over 5% needs inspection. Surface surveillance about every 6 months. Excavate 2.0–2.5 m lengths at the most susceptible locations.`, clauses: "9.2.1 · 9.2.5 · 9.2.6 · Table 4" });
  } else {
    notApplicable.push("Buried piping Table 4 · 9.2");
  }

  // CUI.
  const range = CUI_RANGE_C[selections.cuiMaterial];
  const inRange = operatingTemperatureC >= range.low && operatingTemperatureC <= range.high;
  const cuiSusceptible = selections.insulated && (inRange || selections.intermittentService);
  const cuiTargets = cuiSusceptible ? CUI_TARGETS[pipingClass] : null;
  if (cuiSusceptible) {
    references.add("cui");
    const excluded = remainingLifeYears !== null && remainingLifeYears > 10;
    // 5.8 prints the carbon-steel upper limit as 350 °F (177 °C); 6.4 prints it as 350 °F (175 °C). The wider 5.8 range is used.
    const edgeNote = selections.cuiMaterial === "carbon-low-alloy" && operatingTemperatureC > 175 && operatingTemperatureC <= 177
      ? " Note: the operating temperature is between 175 and 177 °C. API 570 5.8 sets the carbon-steel upper limit at 350 °F (177 °C) while 6.4 prints 350 °F (175 °C); this tool treats the piping as susceptible (5.8)."
      : "";
    const targetText = cuiTargets ? `If NDE is applied: about ${cuiTargets.damagedPercent}% of damaged-insulation locations and ${cuiTargets.undamagedPercent}% of locations without visible damage (separate, not cumulative).` : "Class 4: extent is optional.";
    findings.push({ id: "cui", severity: "cui", title: `CUI susceptible — ${range.label}${!inRange && selections.intermittentService ? " (intermittent service)" : ""}`, detail: `${excluded ? "Remaining life over 10 years: the circuit need not be included in the Table 2 NDE, but external visual inspection and periodic insulation/jacketing checks still apply. " : "Table 2 NDE targets apply after the external visual inspection. "}${targetText} Expand toward 100% if significant CUI is found. Reinstate removed insulation promptly.${edgeNote}`, clauses: "5.8 · 6.4 · Table 2" });
  } else if (selections.insulated) {
    findings.push({ id: "cui-outside", severity: "info", title: "Insulated, outside the CUI-susceptible range", detail: `Operating at ${fmt(operatingTemperatureC, 0)} °C (${range.label}). Consider cycling into the range, shutdowns, and deadlegs or attachments that run cooler.`, clauses: "5.8 · 6.4" });
  } else {
    notApplicable.push("CUI Table 2 extent · 6.4");
  }

  // Deferral and records.
  if (maxSimplifiedDeferralMonths !== null) {
    findings.push({ id: "deferral", severity: "info", title: "If the due date cannot be met", detail: `Simplified deferral up to ${fmt(maxSimplifiedDeferralMonths, 1)} months (10% of the interval or 6 months, whichever is less) — only if not previously deferred, history supports it, the inspector and operations agree, and records are updated before the original due date. Longer periods need the documented risk-based deferral process. Operating past the due date without a valid deferral is not permitted.`, clauses: "7.13.1 · 7.13.2 · 7.13.3" });
    references.add("deferral");
  }
  findings.push({ id: "records", severity: "record", title: "Records to update", detail: "Piping class, special circuit type, corrosion rate and remaining life of the limiting point, maximum external and thickness intervals, and next due dates. Post the approved report to the IDMS within 90 days.", clauses: "7.9.2(b) · 7.9.5 · 7.9.7" });
  findings.push({ id: "damage-mechanisms", severity: "info", title: "Wall-loss life is not the only basis", detail: "Cracking, creep, HTHA, fatigue, localized corrosion and other damage mechanisms can need shorter intervals or different methods than the half-life rule gives.", clauses: "5.1.2 · 5.4.2 · 6.3.3" });

  if (state === "acceptable" && findings.some((finding) => finding.severity === "review" || finding.severity === "stop")) state = "acceptable-review";

  return {
    state, service, remainingLifeYears, halfLifeYears, classMaximumYears, circuitLimitYears,
    thicknessIntervalYears, governingTerm, externalIntervalYears: state === "owner-defined" ? null : externalIntervalYears,
    maxSimplifiedDeferralMonths, operatingTemperatureC, cuiSusceptible, cuiTargets, buriedIntervals,
    mawpCheck, derivation, findings, notApplicable, relevantReferenceIds: [...references],
  };
}
