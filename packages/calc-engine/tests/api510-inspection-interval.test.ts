import assert from "node:assert/strict";
import test from "node:test";

import { calculateCylindricalShell, createApi510IntervalSelections, evaluateApi510InspectionInterval, evaluateApi510MawpAtInterval, normalizeApi510IntervalSelections, solveApi510ProjectedMawpInterval } from "../src/index.ts";
import type { Api510IntervalContext, Api510IntervalSelections } from "../src/index.ts";

function context(actual: number, minimum: number, rate: number, extra: Partial<Api510IntervalContext> = {}): Api510IntervalContext {
  return { ok: true, componentLabel: "Cylindrical shell", actualThicknessMm: actual, previousThicknessMm: 0, minimumThicknessMm: minimum,
    remainingLifeYears: rate > 0 ? (actual - minimum) / rate : 0, longTermRateMmPerYear: rate, shortTermRateMmPerYear: 0, governingRateMmPerYear: rate,
    longRateAvailable: true, shortRateAvailable: false, designPressureMpa: 1.2, designTemperatureC: 40, ...extra };
}
const sel = (patch: Partial<Api510IntervalSelections> = {}): Api510IntervalSelections => ({ ...createApi510IntervalSelections(), ...patch });
const close = (actual: number | null, expected: number, tolerance = 1e-9) => { assert.ok(actual !== null, "value expected"); assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`); };
const shellMawp = (t: number) => (138 * 1 * t) / (1000 + 0.6 * t); // UG-27 circumferential, R = 1000 mm, S = 138 MPa, E = 1

test("source document example table: internal = min(RL/2, 10), external = min(5, internal) (6.4.1, 6.5.1.1)", () => {
  for (const [rl, internal, external] of [[40, 10, 5], [30, 10, 5], [20, 10, 5], [18, 9, 5], [15, 7.5, 5], [12, 6, 5], [10, 5, 5], [8, 4, 4], [6, 3, 3], [5, 2.5, 2.5], [4, 2, 2]] as const) {
    const r = evaluateApi510InspectionInterval(context(3 + rl * 0.1, 3, 0.1), sel());
    close(r.internalIntervalYears, internal); close(r.thicknessIntervalYears, internal); close(r.externalIntervalYears, external);
  }
});

test("source document example 6: t 12.00, treq 7.50, CR 0.30 → RL 15, 7.5 / 7.5 / 5", () => {
  const r = evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel());
  close(r.remainingLifeYears, 15, 1e-9); close(r.internalIntervalYears, 7.5, 1e-9); close(r.externalIntervalYears, 5);
  assert.equal(r.governingTerm, "half-life");
});

test("remaining life under 4 years: exception min(RL, 2) only when applied", () => {
  for (const [rl, half, exc] of [[3.9, 1.95, 2], [3, 1.5, 2], [2.5, 1.25, 2], [2, 1, 2], [1.5, 0.75, 1.5], [1, 0.5, 1], [0.5, 0.25, 0.5]] as const) {
    const ctx = context(3 + rl * 0.1, 3, 0.1);
    close(evaluateApi510InspectionInterval(ctx, sel()).internalIntervalYears, half, 1e-9);
    const on = evaluateApi510InspectionInterval(ctx, sel({ applyShortLifeException: true }));
    close(on.internalIntervalYears, exc, 1e-9); close(on.externalIntervalYears, Math.min(5, exc), 1e-9);
    assert.equal(on.state, "short-life");
  }
});

test("projected MAWP: source example 19.3 — 5 yr gives 1.372 MPa ≥ 1.200 (7.3.3)", () => {
  const check = evaluateApi510MawpAtInterval(12, 0.2, 5, 1.2, shellMawp)!;
  close(check.effectiveThicknessMm, 10, 1e-9); close(check.mawpMpa, 1.372, 5e-4); assert.equal(check.ok, true);
});

test("projected MAWP method finds the longest passing interval, capped at 10 yr (6.5.1.5)", () => {
  // MAWP(t) ≥ 1.2 needs t ≥ 8.74 mm → 12 − 0.4·I ≥ 8.74 → I ≤ 8.15 → 8.1 yr
  close(solveApi510ProjectedMawpInterval(12, 0.2, 1.2, shellMawp), 8.1, 1e-9);
  close(solveApi510ProjectedMawpInterval(20, 0.05, 1.2, shellMawp), 10);
  assert.equal(solveApi510ProjectedMawpInterval(8, 0.2, 1.2, shellMawp), null);
  const r = evaluateApi510InspectionInterval(context(12, 7.5, 0.2), sel({ basis: "projected-mawp", nameplateMawpMpa: "1.2" }), shellMawp);
  close(r.internalIntervalYears, 8.1, 1e-9); close(r.externalIntervalYears, 5); assert.equal(r.governingTerm, "projected-mawp");
});

test("projected MAWP check through the unchanged cylindrical shell engine", () => {
  const input = { insideDiameterMm: 2000, designPressureMpa: 1.2, allowableStressMpa: 138, jointEfficiency: 1, originalThicknessMm: 14, previousThicknessMm: 13, actualThicknessMm: 12, yearsInService: 10, yearsSincePreviousInspection: 5, nextInspectionYears: 5 };
  const mawpAt = (t: number) => calculateCylindricalShell({ ...input, actualThicknessMm: t }).governingMawpMpa;
  const check = evaluateApi510MawpAtInterval(12, 0.2, 5, 1.2, mawpAt)!;
  close(check.mawpMpa, calculateCylindricalShell({ ...input, actualThicknessMm: 10 }).governingMawpMpa, 1e-12);
  // The engine's own future MAWP at its 5-year interval uses the same 2× rule.
  const engine = calculateCylindricalShell({ ...input, longTermCorrosionRateMmPerYear: undefined } as never);
  assert.ok(engine.futureMawpThicknessMm <= 12);
});

test("RBI: no conventional interval, external capped at 10 yr (6.3.1)", () => {
  const r = evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ basis: "rbi" }));
  assert.equal(r.state, "rbi"); assert.equal(r.internalIntervalYears, null); assert.equal(r.externalIntervalYears, 10);
});

test("E&P Section 9: higher risk min(½RL,10); lower risk min(¾RL,15); air receiver 5; portable 3", () => {
  close(evaluateApi510InspectionInterval(context(5, 3, 0.1), sel({ basis: "ep", epRiskClass: "higher" })).internalIntervalYears, 10);
  close(evaluateApi510InspectionInterval(context(4, 3, 0.1), sel({ basis: "ep", epRiskClass: "higher" })).internalIntervalYears, 5);
  close(evaluateApi510InspectionInterval(context(4, 3, 0.1), sel({ basis: "ep", epRiskClass: "lower" })).internalIntervalYears, 7.5, 1e-9);
  close(evaluateApi510InspectionInterval(context(6, 3, 0.1), sel({ basis: "ep", epRiskClass: "lower" })).internalIntervalYears, 15);
  close(evaluateApi510InspectionInterval(context(6, 3, 0.1), sel({ basis: "ep", epVesselType: "air-receiver" })).internalIntervalYears, 5);
  close(evaluateApi510InspectionInterval(context(6, 3, 0.1), sel({ basis: "ep", epVesselType: "portable-test" })).internalIntervalYears, 3);
});

test("on-stream substitution: seven conditions, rate and life automatic (6.5.2.1)", () => {
  const all = { plannedInspection: "on-stream" as const, fiveYearsSameService: true, noQuestionableExternal: true, belowCreepRange: true, noEnvironmentalCracking: true };
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.1), sel(all)).onStreamEligible, true); // RL 45, CR 0.1
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.13), sel(all)).onStreamEligible, false); // CR ≥ 0.125
  assert.equal(evaluateApi510InspectionInterval(context(8.5, 7.5, 0.1), sel(all)).onStreamEligible, false); // RL 10
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.1), sel({ ...all, lining: "non-integral" })).onStreamEligible, false);
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ plannedInspection: "on-stream", entryImpossible: true })).onStreamEligible, true);
  const notMet = evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ plannedInspection: "on-stream" }));
  assert.ok(notMet.findings.some((f) => f.id === "on-stream" && f.severity === "stop"));
});

test("below minimum, zero rate, new service, deferral, CUI and PRD", () => {
  assert.equal(evaluateApi510InspectionInterval(context(7, 7.5, 0.3), sel()).state, "below-minimum");
  const zero = evaluateApi510InspectionInterval(context(12, 7.5, 0), sel());
  close(zero.internalIntervalYears, 10); assert.equal(zero.state, "acceptable-review");
  const ns = evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ newServiceUncertainRate: true }));
  close(ns.thicknessIntervalYears, 0.5); close(ns.internalIntervalYears, 7.5, 1e-9); close(ns.externalIntervalYears, 5); // 7.1.2 is a thickness check only
  for (const [rl, months] of [[2, 1.2], [6, 3.6], [10, 6], [40, 6]] as const) close(evaluateApi510InspectionInterval(context(3 + rl * 0.1, 3, 0.1), sel()).maxSimplifiedDeferralMonths, months, 1e-9);
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ insulated: true, operatingTemperatureC: "120" })).cuiSusceptible, true);
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ insulated: true, cuiMaterial: "duplex-ss", operatingTemperatureC: "120" })).cuiSusceptible, false);
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ prdService: "clean" })).prdIntervalYears, 10);
  assert.equal(evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel()).prdIntervalYears, 5);
});

test("no credible internal damage: internal and thickness exempt, external 5 yr (6.5.1.6)", () => {
  const r = evaluateApi510InspectionInterval(context(12, 7.5, 0.3), sel({ noCredibleInternalDamage: true }));
  assert.equal(r.internalIntervalYears, null); assert.equal(r.thicknessIntervalYears, null); assert.equal(r.externalIntervalYears, 5);
});

test("saved selections are normalized", () => {
  assert.equal(normalizeApi510IntervalSelections(null), undefined);
  const n = normalizeApi510IntervalSelections({ basis: "x", lining: "nonmetallic", insulated: "yes", cyclicService: true })!;
  assert.equal(n.basis, "conventional"); assert.equal(n.lining, "nonmetallic"); assert.equal(n.insulated, false); assert.equal(n.cyclicService, true);
});
