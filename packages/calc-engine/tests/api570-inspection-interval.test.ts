import assert from "node:assert/strict";
import test from "node:test";

import { addMonthsToYearMonth, normalizeApi570IntervalSelections, createApi570IntervalSelections, evaluateApi570InspectionInterval, evaluateApi570IntervalMawp } from "../src/index.ts";
import type { Api570IntervalContext, Api570IntervalSelections, Api570PipingInputSI } from "../src/index.ts";

/** Context built from remaining-life inputs: RL = (t − tmin) / CR, as the piping engine computes it. */
function context(actual: number, minimum: number, rate: number, extra: Partial<Api570IntervalContext> = {}): Api570IntervalContext {
  return {
    ok: true, actualThicknessMm: actual, previousThicknessMm: 0, minimumThicknessMm: minimum, minimumIsAlertBasis: false,
    pressureDesignThicknessMm: minimum, remainingLifeYears: rate > 0 ? (actual - minimum) / rate : 0,
    longTermRateMmPerYear: rate, shortTermRateMmPerYear: 0, governingRateMmPerYear: rate,
    longRateAvailable: true, shortRateAvailable: false, designPressureMpa: 2, designTemperatureC: 40, ...extra,
  };
}
const selections = (patch: Partial<Api570IntervalSelections> = {}): Api570IntervalSelections => ({ ...createApi570IntervalSelections(), ...patch });
const close = (actual: number | null, expected: number, tolerance = 1e-9) => {
  assert.ok(actual !== null, "value expected");
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
};

test("source document 5.6 example: Class 2, RL 39 yr → class maximum 10 yr, external 5 yr", () => {
  const result = evaluateApi570InspectionInterval(context(6.9, 3.0, 0.1), selections({ pipingClass: 2 }));
  close(result.remainingLifeYears, 39, 1e-9);
  close(result.thicknessIntervalYears, 10);
  assert.equal(result.governingTerm, "class-maximum");
  assert.equal(result.externalIntervalYears, 5);
  assert.equal(result.state, "acceptable");
});

test("half-life rule: lesser of RL/2 and Table 1 maximum (6.3.3)", () => {
  const cases: Array<[number, 1 | 2 | 3, number]> = [
    [30, 1, 5], [30, 2, 10], [30, 3, 10], [15, 1, 5], [15, 2, 7.5], [15, 3, 7.5], [10, 1, 5], [10, 2, 5], [8, 2, 4], [6, 3, 3], [5, 1, 2.5], [4, 2, 2],
  ];
  for (const [rl, pipingClass, expected] of cases) {
    const result = evaluateApi570InspectionInterval(context(3 + (rl * 0.1), 3, 0.1), selections({ pipingClass }));
    close(result.thicknessIntervalYears, expected, 1e-9);
  }
});

test("external visual maximum by class (Table 1)", () => {
  assert.equal(evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ pipingClass: 1 })).externalIntervalYears, 5);
  assert.equal(evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ pipingClass: 2 })).externalIntervalYears, 5);
  assert.equal(evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ pipingClass: 3 })).externalIntervalYears, 10);
});

test("remaining life under 4 years: half-life by default, min(RL, 2) only when the exception is applied", () => {
  for (const [rl, half, exception] of [[3.9, 1.95, 2], [3, 1.5, 2], [2, 1, 2], [1.5, 0.75, 1.5], [1, 0.5, 1], [0.5, 0.25, 0.5]] as const) {
    const ctx = context(3 + (rl * 0.1), 3, 0.1);
    const off = evaluateApi570InspectionInterval(ctx, selections());
    const on = evaluateApi570InspectionInterval(ctx, selections({ applyShortLifeException: true }));
    close(off.thicknessIntervalYears, half, 1e-9);
    close(on.thicknessIntervalYears, exception, 1e-9);
    assert.equal(on.governingTerm, "short-life-exception");
    assert.equal(on.state, "short-life");
  }
});

test("injection point circuit limited to 3 years", () => {
  const result = evaluateApi570InspectionInterval(context(5, 3, 0.1), selections({ circuitType: "injection" }));
  close(result.thicknessIntervalYears, 3);
  assert.equal(result.governingTerm, "injection-limit");
});

test("at or below minimum thickness: no interval, stop finding", () => {
  const result = evaluateApi570InspectionInterval(context(3, 3.2, 0.1), selections());
  assert.equal(result.state, "below-minimum");
  assert.equal(result.thicknessIntervalYears, null);
  assert.ok(result.findings.some((finding) => finding.id === "below-minimum" && finding.severity === "stop"));
});

test("Class 4 and RBI do not set a Table 1 interval", () => {
  const class4 = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ pipingClass: 4, serviceId: "c4-steam" }));
  assert.equal(class4.state, "owner-defined");
  assert.equal(class4.thicknessIntervalYears, null);
  assert.equal(class4.externalIntervalYears, null);
  const rbi = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ basis: "rbi" }));
  assert.equal(rbi.state, "rbi");
  assert.equal(rbi.thicknessIntervalYears, null);
});

test("zero corrosion rate uses class maximum and raises a review item", () => {
  const result = evaluateApi570InspectionInterval(context(6, 3, 0), selections({ pipingClass: 2 }));
  close(result.thicknessIntervalYears, 10);
  assert.equal(result.governingTerm, "no-rate-class-maximum");
  assert.equal(result.state, "acceptable-review");
});

test("new service with uncertain rate sets a 6-month first check (7.3)", () => {
  const result = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ newServiceUncertainRate: true }));
  close(result.thicknessIntervalYears, 0.5);
  assert.equal(result.governingTerm, "new-service");
});

test("simplified deferral = min(10% of interval, 6 months) (7.13.2)", () => {
  for (const [rl, months] of [[1, 0.6], [2, 1.2], [4, 2.4], [6, 3.6], [8, 4.8], [10, 6], [40, 6]] as const) {
    const result = evaluateApi570InspectionInterval(context(3 + (rl * 0.1), 3, 0.1), selections());
    close(result.maxSimplifiedDeferralMonths, months, 1e-9);
  }
});

test("CUI: susceptible ranges, Table 2 targets and the RL > 10 yr exclusion note", () => {
  const cs = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ insulated: true, cuiMaterial: "carbon-low-alloy", operatingTemperatureC: "120" }));
  assert.equal(cs.cuiSusceptible, true);
  assert.deepEqual(cs.cuiTargets, { damagedPercent: 50, undamagedPercent: 33 });
  assert.match(cs.findings.find((finding) => finding.id === "cui")!.detail, /over 10 years/);
  const ss = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ insulated: true, cuiMaterial: "austenitic-ss", operatingTemperatureC: "40" }));
  assert.equal(ss.cuiSusceptible, false);
  const intermittent = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ insulated: true, cuiMaterial: "duplex-ss", operatingTemperatureC: "250", intermittentService: true }));
  assert.equal(intermittent.cuiSusceptible, true);
  const class1 = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ pipingClass: 1, serviceId: "c1-hf", insulated: true, operatingTemperatureC: "50" }));
  assert.deepEqual(class1.cuiTargets, { damagedPercent: 75, undamagedPercent: 50 });
});

test("buried piping Table 4 intervals", () => {
  const noCp = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ circuitType: "buried", soilResistivity: "below-2000", effectiveCathodicProtection: false }));
  assert.deepEqual(noCp.buriedIntervals, { inspectionYears: 5, leakTestYears: 2.5 });
  const cp = evaluateApi570InspectionInterval(context(6, 3, 0.1), selections({ circuitType: "buried", soilResistivity: "above-10000", effectiveCathodicProtection: true }));
  assert.deepEqual(cp.buriedIntervals, { inspectionYears: 15, leakTestYears: 15 });
});

test("rate difference and 10% thickness anomaly raise review items", () => {
  const result = evaluateApi570InspectionInterval(context(6.2, 3.2, 0.2, { longTermRateMmPerYear: 0.15, shortTermRateMmPerYear: 0.2, shortRateAvailable: true, previousThicknessMm: 7.0 }), selections());
  assert.ok(result.findings.some((finding) => finding.id === "rate-difference"));
  assert.ok(result.findings.some((finding) => finding.id === "anomaly"));
  assert.equal(result.state, "acceptable-review");
});

test("Annex C MAWP examples through the unchanged piping engine (2SEt/D route)", () => {
  const input: Api570PipingInputSI = {
    pipingCode: "b31.3", outsideDiameterMm: 406.4, designPressureMpa: 3.447, allowableStressMpa: 137.9,
    longitudinalQualityFactor: 1, weldStrengthReductionFactor: 1, yCoefficient: 0, allowanceMm: 0,
    originalThicknessMm: 8.13, previousThicknessMm: 8.13, actualThicknessMm: 8.13, yearsInService: 1, yearsSincePreviousInspection: 1, nextInspectionYears: 5,
  };
  const five = evaluateApi570IntervalMawp(input, 0.254, 5)!;
  close(five.effectiveThicknessMm, 5.59, 1e-9);
  close(five.mawpMpa, 3.7937, 5e-4); // 550 psi
  assert.equal(five.ok, true);
  const seven = evaluateApi570IntervalMawp(input, 0.254, 7)!;
  close(seven.effectiveThicknessMm, 4.574, 1e-9);
  assert.ok(seven.mawpMpa < 3.447);
  assert.equal(seven.ok, false);
});

test("due month arithmetic", () => {
  assert.deepEqual(addMonthsToYearMonth(2026, 12, 90), { year: 2034, month: 6 });
  assert.deepEqual(addMonthsToYearMonth(2026, 12, 60), { year: 2031, month: 12 });
  assert.deepEqual(addMonthsToYearMonth(2026, 1, 6), { year: 2026, month: 7 });
});

test("saved selections are normalized; unknown values fall back to defaults", () => {
  assert.equal(normalizeApi570IntervalSelections(undefined), undefined);
  const normalized = normalizeApi570IntervalSelections({ pipingClass: 9, serviceId: "x", circuitType: "deadleg", insulated: "yes", applyShortLifeException: true })!;
  assert.equal(normalized.pipingClass, 2);
  assert.equal(normalized.serviceId, "c2-hydrocarbon");
  assert.equal(normalized.circuitType, "deadleg");
  assert.equal(normalized.insulated, false);
  assert.equal(normalized.applyShortLifeException, true);
});

test("carbon-steel CUI limit: 177 °C (5.8) is used and the 5.8/6.4 wording difference is noted between 175 and 177 °C", () => {
  const run = (temperatureC: string) => evaluateApi570InspectionInterval(
    { ok: true, actualThicknessMm: 10, previousThicknessMm: 10.5, minimumThicknessMm: 5, minimumIsAlertBasis: false, pressureDesignThicknessMm: 3, remainingLifeYears: 20, longTermRateMmPerYear: 0.25, shortTermRateMmPerYear: 0.25, governingRateMmPerYear: 0.25, longRateAvailable: true, shortRateAvailable: true, designPressureMpa: 2, designTemperatureC: 100 },
    { ...createApi570IntervalSelections(), insulated: true, cuiMaterial: "carbon-low-alloy", operatingTemperatureC: temperatureC },
  );
  const at176 = run("176");
  assert.equal(at176.cuiSusceptible, true);
  assert.match(at176.findings.find((finding) => finding.id === "cui")?.detail ?? "", /between 175 and 177/);
  const at170 = run("170");
  assert.equal(at170.cuiSusceptible, true);
  assert.doesNotMatch(at170.findings.find((finding) => finding.id === "cui")?.detail ?? "", /between 175 and 177/);
  const at178 = run("178");
  assert.equal(at178.cuiSusceptible, false);
  const at177 = run("177");
  assert.equal(at177.cuiSusceptible, true);
});
