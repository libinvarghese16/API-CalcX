import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lifeToneClass } from "../src/components/life-tone.ts";

test("remaining life: ≤ 5 yr red, > 5 to ≤ 10 yr orange, otherwise unchanged", () => {
  assert.equal(lifeToneClass(0.5), " life-red");
  assert.equal(lifeToneClass(5), " life-red");
  assert.equal(lifeToneClass(5.01), " life-orange");
  assert.equal(lifeToneClass(10), " life-orange");
  assert.equal(lifeToneClass(10.01), "");
  assert.equal(lifeToneClass(Number.POSITIVE_INFINITY), "");
  assert.equal(lifeToneClass(null), "");
  assert.equal(lifeToneClass(0, 0), "", "0 yr with no corrosion rate is not coloured");
  assert.equal(lifeToneClass(0, 0.2), " life-red");
});

test("the calculation results card scrolls with the page instead of floating", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const rule = css.match(/\.result-card \{[^}]*\}/)?.[0] ?? "";
  assert.doesNotMatch(rule, /position:\s*sticky/);
});
