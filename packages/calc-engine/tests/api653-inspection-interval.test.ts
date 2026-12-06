import assert from "node:assert/strict";
import test from "node:test";

import { API653_DEFERRAL_CONDITIONS, api653InitialCredits, createApi653IntervalSelections, evaluateApi653InspectionInterval, normalizeApi653IntervalSelections } from "../src/index.ts";
import type { Api653IntervalComponent, Api653IntervalContext, Api653IntervalSelections } from "../src/index.ts";

function ctx(component: Api653IntervalComponent, actual: number, minimum: number, rate: number, extra: Partial<Api653IntervalContext> = {}): Api653IntervalContext {
  return { ok: true, component, componentLabel: component, governingLabel: "Course 1", actualThicknessMm: actual, minimumThicknessMm: minimum, originalThicknessMm: 0, previousThicknessMm: 0,
    remainingLifeYears: rate > 0 ? (actual - minimum) / rate : Number.POSITIVE_INFINITY, governingRateMmPerYear: rate, longTermRateMmPerYear: rate, shortTermRateMmPerYear: 0,
    longRateAvailable: true, shortRateAvailable: false, ...extra };
}
const sel = (patch: Partial<Api653IntervalSelections> = {}): Api653IntervalSelections => ({ ...createApi653IntervalSelections(), ...patch });
const close = (actual: number | null, expected: number, tol = 1e-9) => { assert.ok(actual !== null, "value expected"); assert.ok(Math.abs(actual - expected) <= tol, `${actual} ≠ ${expected}`); };

test("shell: external = min(5, RCA/4N); UT = min(15, RCA/2N) (6.3.2.1, 6.3.3.2 b)", () => {
  for (const [rca, n, ext, ut] of [[4, 0.1, 5, 15], [4, 0.2, 5, 10], [3, 0.25, 3, 6], [1, 0.25, 1, 2], [10, 0.1, 5, 15]] as const) {
    const r = evaluateApi653InspectionInterval(ctx("shell", 6 + rca, 6, n), sel());
    close(r.externalIntervalYears, ext); close(r.utIntervalYears, ut);
  }
});

test("shell: unknown rate → 5-yr UT and external (6.3.3.2 a)", () => {
  const r = evaluateApi653InspectionInterval(ctx("shell", 10, 6, 0.2), sel({ shellRateUnknown: true }));
  close(r.utIntervalYears, 5); close(r.externalIntervalYears, 5); assert.equal(r.utGoverning, "rate-unknown");
  const zero = evaluateApi653InspectionInterval(ctx("shell", 10, 6, 0), sel());
  close(zero.utIntervalYears, 5);
});

test("Table 6.1 credits: code example 8 mm + RPB + reinforced lining → 10 + 5 + 10 + 5.33 = 30 cap", () => {
  const credits = api653InitialCredits(sel({ releasePreventionBarrier: true, lining: "reinforced", thicknessCredit: true }), 8);
  close(credits.reduce((s, c) => s + c.years, 0), 5 + 10 + 2 / 0.375, 1e-9);
  const r = evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0.1, { originalThicknessMm: 8 }), sel({ internalStage: "initial", releasePreventionBarrier: true, lining: "reinforced", thicknessCredit: true }));
  close(r.internalIntervalYears, 30); assert.equal(r.internalGoverning, "initial-cap");
  // without RPB: 10 + 5 (CP) + 2 (thin film) = 17
  close(evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0.1, { originalThicknessMm: 6 }), sel({ internalStage: "initial", cathodicProtection: true, lining: "thin-film" })).internalIntervalYears, 17);
  // no safeguards, 6 mm bottom: 10
  close(evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0.1, { originalThicknessMm: 6 }), sel({ internalStage: "initial" })).internalIntervalYears, 10);
  // cap 20 without RPB
  close(evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0.1, { originalThicknessMm: 10 }), sel({ internalStage: "initial", cathodicProtection: true, lining: "reinforced", stainlessBottom: true })).internalIntervalYears, 20);
});

test("subsequent internal: Or to the MRT limit, capped 20 / 30 (4.4.5.1, 6.4.2.2.1)", () => {
  close(evaluateApi653InspectionInterval(ctx("bottom", 5.04, 2.54, 0.25), sel()).internalIntervalYears, 10, 1e-9);
  close(evaluateApi653InspectionInterval(ctx("bottom", 6.54, 2.54, 0.1), sel()).internalIntervalYears, 20);
  close(evaluateApi653InspectionInterval(ctx("bottom", 6.54, 2.54, 0.1), sel({ releasePreventionBarrier: true })).internalIntervalYears, 30, 1e-9);
  const r = evaluateApi653InspectionInterval(ctx("bottom", 5.04, 2.54, 0.25), sel());
  close(r.projectedMrtMm, 2.54, 1e-9);
  close(evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0), sel()).internalIntervalYears, 20);
});

test("standard deferral = min(10% × I, 12 months); ten conditions (6.4.3.1)", () => {
  for (const [rl, months] of [[1, 1.2], [5, 6], [8, 9.6], [10, 12], [15, 12]] as const) close(evaluateApi653InspectionInterval(ctx("bottom", 2.54 + rl * 0.1, 2.54, 0.1), sel()).maxStandardDeferralMonths, months, 1e-9);
  assert.equal(evaluateApi653InspectionInterval(ctx("bottom", 5, 2.54, 0.1), sel({ deferralChecks: API653_DEFERRAL_CONDITIONS.map((c) => c.id) })).deferralEligible, true);
  assert.equal(evaluateApi653InspectionInterval(ctx("bottom", 5, 2.54, 0.1), sel({ deferralChecks: ["a", "b"] })).deferralEligible, false);
  assert.equal(evaluateApi653InspectionInterval(ctx("shell", 10, 6, 0.1), sel()).maxStandardDeferralMonths, null);
});

test("RBI, below minimum, roof and normalization", () => {
  const rbi = evaluateApi653InspectionInterval(ctx("bottom", 6, 2.54, 0.1), sel({ basis: "rbi" }));
  assert.equal(rbi.state, "rbi"); assert.equal(rbi.internalIntervalYears, null);
  assert.equal(evaluateApi653InspectionInterval(ctx("bottom", 2.4, 2.54, 0.1), sel()).state, "below-minimum");
  const roof = evaluateApi653InspectionInterval(ctx("roof", 5, 2.2, 0.1), sel());
  close(roof.externalIntervalYears, 5); assert.equal(roof.internalIntervalYears, null); assert.equal(roof.utIntervalYears, null);
  const n = normalizeApi653IntervalSelections({ basis: "x", lining: "reinforced", deferralChecks: ["a", "zz", 3] })!;
  assert.equal(n.basis, "conventional"); assert.equal(n.lining, "reinforced"); assert.deepEqual(n.deferralChecks, ["a"]);
  assert.equal(normalizeApi653IntervalSelections(null), undefined);
});

test("thickness credit is opt-in: 8 mm bottom with nothing ticked stays at 10 years", () => {
  close(evaluateApi653InspectionInterval(ctx("bottom", 8, 2.54, 0.1, { originalThicknessMm: 8 }), sel({ internalStage: "initial" })).internalIntervalYears, 10);
  close(evaluateApi653InspectionInterval(ctx("bottom", 8, 2.54, 0.1, { originalThicknessMm: 8 }), sel({ internalStage: "initial", thicknessCredit: true })).internalIntervalYears, 10 + 2 / 0.375, 1e-9);
});

test("user screenshot case: 5.80 mm, min 2.54, 0.320 mm/yr, previous inspection → subsequent 10.19 yr; initial is limited and stopped", () => {
  const c = ctx("bottom", 5.8, 2.54, 0.32, { originalThicknessMm: 8, previousThicknessMm: 7.4, shortRateAvailable: true, shortTermRateMmPerYear: 0.32, longTermRateMmPerYear: 0.11, inServiceHistory: true });
  const sub = evaluateApi653InspectionInterval(c, sel());
  close(sub.remainingLifeYears, 3.26 / 0.32, 1e-9); close(sub.internalIntervalYears, 3.26 / 0.32, 1e-9); close(sub.projectedMrtMm, 2.54, 1e-9);
  assert.equal(sub.internalGoverning, "bottom-life");
  const init = evaluateApi653InspectionInterval(c, sel({ internalStage: "initial", thicknessCredit: true }));
  close(init.internalIntervalYears, 3.26 / 0.32, 1e-9); // never 15.33
  assert.equal(init.internalGoverning, "initial-bottom-life");
  assert.ok(init.findings.some((f) => f.id === "initial-not-applicable" && f.severity === "stop"));
  assert.equal(init.state, "action-required");
  assert.ok(!init.findings.some((f) => f.id === "mrt-below"));
});

test("critical zone limits the internal interval (4.4.5.4) — user case: CZ 4.00, min 3.00, 0.320 mm/yr → 3.125 yr", () => {
  const zone = { criticalZone: { actualMm: 4, minimumMm: 3 }, inServiceHistory: true };
  const r = evaluateApi653InspectionInterval(ctx("bottom", 5.8, 2.54, 0.32, zone), sel());
  close(r.remainingLifeYears, 3.26 / 0.32, 1e-9);           // general bottom life unchanged
  close(r.internalIntervalYears, 1 / 0.32, 1e-9);            // critical zone governs
  assert.equal(r.internalGoverning, "critical-zone");
  close(r.maxStandardDeferralMonths, (1 / 0.32) * 12 * 0.1, 1e-9);
  const below = evaluateApi653InspectionInterval(ctx("bottom", 5.8, 2.54, 0.32, { criticalZone: { actualMm: 2.9, minimumMm: 3 } }), sel());
  assert.ok(below.findings.some((f) => f.id === "critical-zone-below" && f.severity === "stop"));
  assert.equal(below.state, "action-required");
  const wide = evaluateApi653InspectionInterval(ctx("bottom", 5.8, 2.54, 0.32, { criticalZone: { actualMm: 9, minimumMm: 3 } }), sel());
  assert.equal(wide.internalGoverning, "bottom-life");
  const missing = evaluateApi653InspectionInterval(ctx("bottom", 5.8, 2.54, 0.32), sel());
  assert.ok(missing.findings.some((f) => f.id === "critical-zone-missing"));
});
