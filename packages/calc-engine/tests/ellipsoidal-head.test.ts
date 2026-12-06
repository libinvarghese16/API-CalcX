import assert from "node:assert/strict";
import test from "node:test";

import { calculateEllipsoidalHead } from "../src/index.ts";

const goldenInput = {
  insideDiameterMm: 2000,
  designPressureMpa: 1.5,
  allowableStressMpa: 138,
  jointEfficiency: 0.85,
  originalThicknessMm: 18,
  previousThicknessMm: 16.5,
  actualThicknessMm: 15.8,
  yearsInService: 20,
  yearsSincePreviousInspection: 5,
  nextInspectionYears: 5,
};

function approximately(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} to be close to ${expected}`);
}

test("matches the captured legacy API 510 ellipsoidal-head result", () => {
  const result = calculateEllipsoidalHead(goldenInput);

  assert.equal(result.ok, true);
  assert.ok(result.issues.some((issue) => issue.code === "test-pressure-basis-review" && issue.severity === "warning"));
  assert.equal(result.engineId, "api510.ellipsoidal-head");
  approximately(result.requiredThicknessMm, 12.804097311139566);
  approximately(result.governingMawpMpa, 1.8504163421793567);
  approximately(result.minimumThicknessUsedMm, 12.8);
  approximately(result.remainingLifeYears, 21.428571428571452);
  approximately(result.futureCorrosionAllowanceMm, 0.6999999999999993);
  approximately(result.remainingCorrosionAllowanceMm, 2.3000000000000007);
  approximately(result.futureMawpThicknessMm, 14.400000000000002, 1e-9);
  approximately(result.futureMawpMpa, 1.6866911647227991, 1e-9);
});

test("blocks invalid ellipsoidal-head pressure basis", () => {
  const result = calculateEllipsoidalHead({ ...goldenInput, allowableStressMpa: 0 });

  assert.equal(result.ok, false);
  assert.equal(result.requiredThicknessMm, 0);
  assert.equal(result.governingMawpMpa, 0);
});
