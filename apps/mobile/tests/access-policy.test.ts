import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  FREE_MODULE_CODE,
  GUEST_MODULE_CODE,
  accessTierFor,
  api570WorkspacesForTier,
  freeTierCanAccessPage,
  guestCanAccessPage,
  modulesForFreeAccess,
} from "../src/account/access-policy.ts";
import { API570_MOBILE_WORKSPACES } from "../src/calculators/api570-mobile-scope.ts";

const testDirectory = dirname(fileURLToPath(import.meta.url));
const appSource = readFileSync(resolve(testDirectory, "../src/App.tsx"), "utf8");
const accessGateSource = readFileSync(resolve(testDirectory, "../src/account/AccessGate.tsx"), "utf8");
const gateSource = readFileSync(resolve(testDirectory, "../src/account/AccountSecurityGate.tsx"), "utf8");

test("only the owner or confirmed paid access gets the full tier", () => {
  assert.equal(accessTierFor({ owner: true, paidAccess: null }), "full");
  assert.equal(accessTierFor({ owner: false, paidAccess: true }), "full");
  assert.equal(accessTierFor({ owner: false, paidAccess: null }), "free");
  assert.equal(accessTierFor({ owner: false, paidAccess: false }), "free");
  assert.equal(accessTierFor(null), "free");
  assert.equal(accessTierFor(undefined), "free");
});

test("free tier opens only the calculator library and the Piping calculator", () => {
  for (const page of ["home", "calculators", "api570-piping"]) {
    assert.equal(freeTierCanAccessPage(page, false), true, page);
    assert.equal(guestCanAccessPage(page), true, page);
  }
  for (const page of ["calculator", "projects", "reports", "account", "api570-tube", "api570-header", "api570-support", "api570-pressure-design", "api570-hydro-test", "api653-shell", "api571-damage-mechanisms"]) {
    assert.equal(guestCanAccessPage(page), false, page);
  }
  assert.equal(freeTierCanAccessPage("account", true), true);
  for (const page of ["projects", "reports", "api570-tube", "api653-bottom"]) assert.equal(freeTierCanAccessPage(page, true), false, page);
  assert.equal(freeTierCanAccessPage("home", true), true);
});

test("free tier lists only the API 570 module and only its Piping calculator", () => {
  assert.equal(GUEST_MODULE_CODE, FREE_MODULE_CODE);
  assert.deepEqual(modulesForFreeAccess([{ code: "API 510" }, { code: "API 570" }, { code: "API 653" }, { code: "API 571" }]), [{ code: "API 570" }]);
  assert.deepEqual(api570WorkspacesForTier(API570_MOBILE_WORKSPACES, "free").map((workspace) => workspace.id), ["piping"]);
  assert.equal(api570WorkspacesForTier(API570_MOBILE_WORKSPACES, "full").length, API570_MOBILE_WORKSPACES.length);
});

test("the app applies the free tier, hides saving and keeps a sign-in choice", () => {
  assert.match(appSource, /accessGateVisible \? <AccessGate/);
  assert.match(appSource, /guestMode=\{freeTier\}/);
  assert.match(appSource, /projects=\{accessibleProjects\}/);
  assert.match(appSource, /const accessibleProjects = freeTier \? \[\] : projects;/);
  assert.match(appSource, /canSave=\{!freeTier\}/);
  assert.match(appSource, /accountAccess\.status !== "checking" && accountAccess\.status !== "guest"/);
  assert.match(accessGateSource, /Continue with Google/);
  assert.match(accessGateSource, /Continue with Apple/);
  assert.match(accessGateSource, /<EmailPasswordForm/);
  assert.match(accessGateSource, /Continue without sign in/);
  assert.match(accessGateSource, /Piping calculator only/);
});

test("signed-in users are no longer blocked or PIN-locked; only disabled accounts are", () => {
  assert.doesNotMatch(gateSource, /OwnerPinForm/);
  assert.match(gateSource, /status === "blocked"/);
  assert.match(gateSource, /error\.status === 403/);
});
