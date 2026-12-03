import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { dayPartFor, firstNameFor, greetingTitle, localMomentLabel, placeForTimeZone } from "../src/home-greeting.ts";

const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../src/App.tsx"), "utf8");
const at = (hour: number) => new Date(2026, 11, 3, hour, 15);

test("greets by the visitor's own time of day", () => {
  assert.equal(dayPartFor(at(5)), "morning");
  assert.equal(dayPartFor(at(11)), "morning");
  assert.equal(dayPartFor(at(12)), "afternoon");
  assert.equal(dayPartFor(at(16)), "afternoon");
  assert.equal(dayPartFor(at(17)), "evening");
  assert.equal(dayPartFor(at(2)), "evening");
});

test("uses the signed-in person's first name, or none", () => {
  assert.equal(firstNameFor({ displayName: "Priya Nair", email: "p@example.com" }), "Priya");
  assert.equal(firstNameFor({ displayName: "LIBIN VARGHESE", email: null }), "Libin");
  assert.equal(firstNameFor({ displayName: "libin", email: null }), "Libin");
  assert.equal(firstNameFor({ displayName: "lIBIN", email: null }), "Libin");
  assert.equal(firstNameFor({ displayName: null, email: "LIBINVARGHESE16@gmail.com" }), "Libinvarghese");
  assert.equal(firstNameFor({ displayName: null, email: "john.smith42@example.com" }), "John");
  assert.equal(firstNameFor({ displayName: "  ", email: null }), null);
  assert.equal(firstNameFor(null), null);
  assert.equal(greetingTitle(at(9), "Priya"), "Good morning, Priya.");
  assert.equal(greetingTitle(at(20), null), "Good evening.");
});

test("names the place from the device time zone", () => {
  assert.equal(placeForTimeZone("Asia/Dubai"), "Dubai");
  assert.equal(placeForTimeZone("Asia/Kolkata"), "Kolkata");
  assert.equal(placeForTimeZone("Asia/Calcutta"), "Kolkata");
  assert.equal(placeForTimeZone("Europe/Kiev"), "Kyiv");
  assert.equal(placeForTimeZone("America/Argentina/Buenos_Aires"), "Buenos Aires");
  assert.equal(placeForTimeZone("UTC"), null);
  assert.equal(placeForTimeZone("Etc/GMT+4"), null);
  const label = localMomentLabel(new Date(Date.UTC(2026, 11, 3, 11, 15)), "Asia/Dubai", "en-GB");
  assert.equal(label, "Thursday 3 December · 15:15 · Dubai");
});

test("the home page has no hard-coded name and new records use the signed-in name", () => {
  assert.doesNotMatch(app, /Good morning, Libin/);
  assert.doesNotMatch(app, /"Libin Varghese"/);
  assert.match(app, /greetingTitle\(clock, firstNameFor\(authentication\.user\)\)/);
  assert.match(app, /localMomentLabel\(clock, Intl\.DateTimeFormat\(\)\.resolvedOptions\(\)\.timeZone\)/);
});
