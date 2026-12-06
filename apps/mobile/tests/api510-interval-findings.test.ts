import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (relativePath: string) => readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

test("API 510 interval findings render below the operating-interval check of the API 510 calculator", () => {
  const app = read("src/App.tsx");
  const additions = app.indexOf("<RemainingLifeAdditions showMfl={false}");
  const findings = app.indexOf("<Api510IntervalFindings");
  assert.ok(additions > 0 && findings > additions);
  assert.equal(app.split("<Api510IntervalFindings").length, 2, "mounted once");
});

test("the existing API 510 result block is unchanged and does not read the findings selections", () => {
  const app = read("src/App.tsx");
  const resultBlock = app.slice(app.indexOf("  const result = useMemo(() => {"), app.indexOf("  // Read-only inputs for the API 510 interval findings section."));
  assert.doesNotMatch(resultBlock, /intervalFindings|intervalMawpAt/);
  assert.match(app, /normalizeApi510IntervalSelections\(initialInputs\?\.intervalFindings\)/);
});

test("detail cards start hidden; reference is original writing with citations", () => {
  const source = read("src/api510/Api510IntervalFindings.tsx");
  for (const name of ["derivationOpen", "findingsOpen", "referenceOpen"]) assert.match(source, new RegExp(`\\[${name}, set\\w+\\] = useState\\(false\\)`));
  const reference = read("src/api510/api510-interval-reference.ts");
  assert.match(reference, /11th Edition \(October 2022\)/);
  assert.ok((reference.match(/clauses: "/g) ?? []).length >= 18);
});
