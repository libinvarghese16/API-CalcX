import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (relativePath: string) => readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
const calculators = ["Api653ShellCourseCalculator", "Api653BottomPlateCalculator", "Api653NozzleCalculator", "Api653RoofPlateCalculator"];

test("API 653 interval findings are mounted once, after the repair/interval additions, in each calculator", () => {
  for (const name of calculators) {
    const source = read(`src/api653/${name}.tsx`);
    assert.equal(source.split("<Api653IntervalFindings").length, 2, `${name} mounts once`);
    const additions = source.lastIndexOf("RemainingLifeAdditions value={repairAdditions}");
    assert.ok(additions > 0 && source.indexOf("<Api653IntervalFindings") > additions, `${name} places findings last`);
    assert.match(source, /normalizeApi653IntervalSelections\(/);
  }
  assert.doesNotMatch(read("src/api653/Api653Other432Calculator.tsx"), /Api653IntervalFindings/);
});

test("engine inputs do not read the findings selections", () => {
  for (const name of calculators) {
    const source = read(`src/api653/${name}.tsx`);
    for (const match of source.matchAll(/const (?:input|bottomInput|annularInput) = useMemo[\s\S]*?\]\);/g)) assert.doesNotMatch(match[0], /intervalFindings/);
  }
});

test("detail cards start hidden; reference is original writing with citations", () => {
  const source = read("src/api653/Api653IntervalFindings.tsx");
  for (const name of ["derivationOpen", "findingsOpen", "referenceOpen"]) assert.match(source, new RegExp(`\\[${name}, set\\w+\\] = useState\\(false\\)`));
  const reference = read("src/api653/api653-interval-reference.ts");
  assert.match(reference, /Addenda 1–4/);
  assert.ok((reference.match(/clauses: "/g) ?? []).length >= 13);
});
