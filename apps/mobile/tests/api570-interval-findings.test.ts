import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("interval findings render only in the API 570 piping calculator, below the operating-interval check", () => {
  const piping = read("src/api570/Api570PipingCalculator.tsx");
  const additions = piping.indexOf("<RemainingLifeAdditions");
  const findings = piping.indexOf("<Api570IntervalFindings");
  assert.ok(additions > 0 && findings > additions, "findings must follow RemainingLifeAdditions");
  for (const other of ["Api570TubeCalculator.tsx", "Api570HeaderCalculator.tsx"]) {
    assert.doesNotMatch(read(`src/api570/${other}`), /Api570IntervalFindings/);
  }
  assert.doesNotMatch(read("src/App.tsx"), /Api570IntervalFindings/);
});

test("interval findings read the existing result and never feed back into the engine input", () => {
  const piping = read("src/api570/Api570PipingCalculator.tsx");
  const baseInputBlock = piping.slice(piping.indexOf("const baseInput = useMemo"), piping.indexOf("const automaticResult"));
  assert.doesNotMatch(baseInputBlock, /intervalFindings/);
  assert.match(piping, /normalizeApi570IntervalSelections\(initialInputs\?\.intervalFindings\)/);
});

test("reference content is original explanatory writing with citations", () => {
  const reference = read("src/api570/api570-interval-reference.ts");
  assert.match(reference, /5th Edition \(February 2024\)/);
  assert.match(reference, /no standards text or tables are\s+\* reproduced verbatim/);
  assert.ok((reference.match(/clauses: "/g) ?? []).length >= 19);
});

test("derivation, findings and reference cards start hidden with a red attention heading", () => {
  const source = read("src/api570/Api570IntervalFindings.tsx");
  for (const name of ["derivationOpen", "findingsOpen", "referenceOpen"]) {
    assert.match(source, new RegExp(`\\[${name}, set\\w+\\] = useState\\(false\\)`));
  }
  assert.match(source, /aria-expanded=\{open\}/);
  assert.match(read("src/styles.css"), /\.interval-collapse-toggle\.has-alert h2/);
});
