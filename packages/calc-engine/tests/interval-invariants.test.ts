import assert from "node:assert/strict";
import test from "node:test";
import * as E from "../src/index.ts";

test("interval engines respect code-required invariants across random combinations (653, 510, 570)", () => {
let seed = 4242; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!;
const fails: string[] = []; const eps = 1e-9;
const check = (ok: boolean, msg: string) => { if (!ok && fails.length < 25) fails.push(msg); };
let n653 = 0, n510 = 0, n570 = 0;
// ---------- API 653 bottom / annular / shell
for (let i = 0; i < 4000; i++) {
  const component = pick(["bottom", "annular", "shell", "nozzle", "roof"] as const);
  const min = component === "shell" || component === "nozzle" ? 2 + rnd() * 10 : 1.27 + rnd() * 3;
  const actual = min + (rnd() - 0.15) * 8; const rate = pick([0, rnd() * 0.5, rnd() * 0.05]);
  const rl = rate > 0 ? Math.max(actual - min, 0) / rate : Number.POSITIVE_INFINITY;
  const cz = component === "bottom" && rnd() < 0.7 ? { actualMm: 2 + rnd() * 6, minimumMm: 2.5 + rnd() * 0.5 } : null;
  const s = { ...E.createApi653IntervalSelections(), basis: pick(["conventional", "conventional", "rbi"] as const), internalStage: pick(["initial", "subsequent"] as const),
    releasePreventionBarrier: rnd() < 0.5, lining: pick(["none", "thin-film", "reinforced"] as const), cathodicProtection: rnd() < 0.5, stainlessBottom: rnd() < 0.2, thicknessCredit: rnd() < 0.5,
    shellRateUnknown: rnd() < 0.2, newBottomWithHistory: rnd() < 0.2 };
  const ctx = { ok: true, component, componentLabel: component, governingLabel: "x", actualThicknessMm: actual, minimumThicknessMm: min, originalThicknessMm: 5 + rnd() * 10, previousThicknessMm: actual + 0.5,
    remainingLifeYears: rl, governingRateMmPerYear: rate, longTermRateMmPerYear: rate, shortTermRateMmPerYear: rate, longRateAvailable: true, shortRateAvailable: true, inServiceHistory: rnd() < 0.5, criticalZone: cz };
  const r = E.evaluateApi653InspectionInterval(ctx as never, s as never); n653++;
  const tag = `653 ${component} a=${actual.toFixed(2)} m=${min.toFixed(2)} cr=${rate.toFixed(3)} ${s.basis}/${s.internalStage}`;
  if (actual - min <= 0) { check(r.state === "below-minimum" && r.internalIntervalYears === null, `${tag}: below-min not stopped`); continue; }
  const I = r.internalIntervalYears;
  if (I !== null) {
    check(I <= (s.releasePreventionBarrier ? 30 : 20) + eps, `${tag}: internal ${I} over cap`);
    if (rate > 0) check(I <= rl + eps, `${tag}: internal ${I} > life ${rl}`);
    check(r.projectedMrtMm === null || r.projectedMrtMm >= min - 1e-6, `${tag}: MRT ${r.projectedMrtMm} < min`);
    if (cz && rate > 0) check(I <= Math.max((cz.actualMm - cz.minimumMm) / rate, 0) + eps, `${tag}: internal ${I} > critical zone life`);
    check(r.maxStandardDeferralMonths === null || (r.maxStandardDeferralMonths <= 12 + eps && r.maxStandardDeferralMonths <= I * 1.2 + eps), `${tag}: deferral`);
  }
  if (cz && cz.actualMm <= cz.minimumMm && (component === "bottom") && s.basis !== "rbi") check(r.state === "action-required", `${tag}: CZ below min not stopped (state ${r.state})`);
  if ((component === "shell" || component === "nozzle") && r.externalIntervalYears !== null) {
    check(r.externalIntervalYears <= 5 + eps, `${tag}: external > 5`);
    if (rate > 0 && !s.shellRateUnknown) { check(r.externalIntervalYears <= rl / 4 + eps, `${tag}: external > RCA/4N`); check((r.utIntervalYears ?? 99) <= Math.min(15, rl / 2) + eps, `${tag}: UT > min(15, RCA/2N)`); }
    else check(r.utIntervalYears === 5, `${tag}: unknown-rate UT not 5`);
  }
  if (component !== "bottom" && component !== "annular") check(I === null, `${tag}: internal on non-bottom`);
}
// ---------- API 510
const shell = (t: number) => (138 * t) / (1000 + 0.6 * t);
for (let i = 0; i < 4000; i++) {
  const min = 3 + rnd() * 8, actual = min + (rnd() - 0.1) * 10, rate = pick([0, rnd() * 0.6, rnd() * 0.05]);
  const rl = rate > 0 ? Math.max(actual - min, 0) / rate : 0;
  const s = { ...E.createApi510IntervalSelections(), basis: pick(["conventional", "conventional", "projected-mawp", "rbi", "ep"] as const), applyShortLifeException: rnd() < 0.5, newServiceUncertainRate: rnd() < 0.2,
    epRiskClass: pick(["higher", "lower"] as const), epVesselType: pick(["standard", "standard", "air-receiver", "portable-test"] as const), nameplateMawpMpa: String(0.5 + rnd()) };
  const ctx = { ok: true, componentLabel: "Shell", actualThicknessMm: actual, previousThicknessMm: 0, minimumThicknessMm: min, remainingLifeYears: rl, longTermRateMmPerYear: rate, shortTermRateMmPerYear: 0, governingRateMmPerYear: rate, longRateAvailable: true, shortRateAvailable: false, designPressureMpa: 1, designTemperatureC: 40 };
  const r = E.evaluateApi510InspectionInterval(ctx, s as never, shell); n510++;
  const tag = `510 a=${actual.toFixed(2)} m=${min.toFixed(2)} cr=${rate.toFixed(3)} ${s.basis}`;
  if (actual - min <= 0) { check(r.state === "below-minimum", `${tag}: below-min`); continue; }
  const I = r.internalIntervalYears;
  if (I === null) continue;
  if (s.basis === "conventional" && rate > 0) check(I <= Math.min(rl / 2, 10) + eps || (rl < 4 && s.applyShortLifeException && I <= Math.min(rl, 2) + eps), `${tag}: internal ${I} vs RL ${rl}`);
  if (s.basis === "projected-mawp") { check(I <= 10 + eps, `${tag}: projected > 10`); if (I > 0) check(r.mawpCheck?.ok === true, `${tag}: projected interval fails MAWP`); }
  if (s.basis === "ep" && s.epVesselType === "standard" && rate > 0) check(I <= (s.epRiskClass === "lower" ? Math.min(0.75 * rl, 15) : Math.max(Math.min(rl / 2, 10), rl < 4 && s.applyShortLifeException ? Math.min(rl, 2) : 0)) + eps, `${tag}: E&P interval`);
  if (s.basis !== "ep") check((r.externalIntervalYears ?? 0) <= Math.min(5, I) + eps, `${tag}: external > min(5, internal)`);
  check((r.thicknessIntervalYears ?? 0) <= I + eps, `${tag}: thickness > internal`);
  if (s.newServiceUncertainRate && s.basis !== "ep") check((r.thicknessIntervalYears ?? 9) <= 0.5 + eps, `${tag}: new service thickness`);
}
// ---------- API 570
for (let i = 0; i < 4000; i++) {
  const min = 1 + rnd() * 6, actual = min + (rnd() - 0.1) * 8, rate = pick([0, rnd() * 0.6, rnd() * 0.05]);
  const rl = rate > 0 ? Math.max(actual - min, 0) / rate : 0;
  const s = { ...E.createApi570IntervalSelections(), pipingClass: pick([1, 2, 3, 4] as const), circuitType: pick(["normal", "injection", "deadleg", "buried"] as const), basis: pick(["table1", "table1", "rbi"] as const), applyShortLifeException: rnd() < 0.5, newServiceUncertainRate: rnd() < 0.2 };
  const ctx = { ok: true, actualThicknessMm: actual, previousThicknessMm: 0, minimumThicknessMm: min, minimumIsAlertBasis: false, pressureDesignThicknessMm: min, remainingLifeYears: rl, longTermRateMmPerYear: rate, shortTermRateMmPerYear: 0, governingRateMmPerYear: rate, longRateAvailable: true, shortRateAvailable: false, designPressureMpa: 2, designTemperatureC: 40 };
  const r = E.evaluateApi570InspectionInterval(ctx, s as never); n570++;
  const tag = `570 c${s.pipingClass} ${s.circuitType} a=${actual.toFixed(2)} m=${min.toFixed(2)} cr=${rate.toFixed(3)}`;
  if (actual - min <= 0) { check(r.state === "below-minimum", `${tag}: below-min`); continue; }
  const I = r.thicknessIntervalYears; if (I === null) continue;
  const cap = { 1: 5, 2: 10, 3: 10, 4: 99 }[s.pipingClass];
  check(I <= cap + eps, `${tag}: over class max`);
  if (s.circuitType === "injection") check(I <= 3 + eps, `${tag}: injection > 3`);
  if (rate > 0) check(I <= rl / 2 + eps || (rl < 4 && s.applyShortLifeException && I <= Math.min(rl, 2) + eps), `${tag}: ${I} vs RL ${rl}`);
  if (s.newServiceUncertainRate) check(I <= 0.5 + eps, `${tag}: new service`);
}
assert.ok(n653 > 0 && n510 > 0 && n570 > 0);
  assert.deepEqual(fails, []);
});
