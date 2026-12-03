import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { normalizeDisplayName } from "../src/account/profile.ts";
import { clearAccountLocalData } from "../src/local-data/account-storage.ts";

const directory = dirname(fileURLToPath(import.meta.url));
const read = (path: string) => readFileSync(resolve(directory, path), "utf8");

test("display names are cleaned and limited the same way as on the server", () => {
  assert.equal(normalizeDisplayName("  Site\u0007   Inspector "), "Site Inspector");
  assert.equal(normalizeDisplayName("   "), null);
  assert.equal(normalizeDisplayName("x".repeat(81)), null);
  assert.equal(normalizeDisplayName("x".repeat(80)), "x".repeat(80));
});

test("deleting an account clears only that account's data on this device", () => {
  const values = new Map([["api-calc-pro.local-workspace.v1::account::abc", "1"], ["api-calc-pro.local-workspace.recovery::account::abc", "2"], ["api-calc-pro.local-workspace.v1::account::other", "3"], ["acp-preview-theme", "dark"]]);
  const storage = { get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null, removeItem: (k: string) => { values.delete(k); } };
  assert.equal(clearAccountLocalData(storage, "abc"), 2);
  assert.deepEqual([...values.keys()], ["api-calc-pro.local-workspace.v1::account::other", "acp-preview-theme"]);
});

test("users can edit their name and delete their own account; the owner account cannot be deleted", () => {
  const profile = read("../src/account/AccountProfileSettings.tsx");
  assert.match(profile, /updateDisplayName\(name\)/);
  assert.match(profile, /confirmation !== "DELETE"/);
  assert.match(profile, /owner account can't be deleted/);
  assert.match(read("../src/account/AccountSettingsDialog.tsx"), /<AccountProfileSettings/);
  assert.match(read("../src/account/use-auth-session.ts"), /adminRequest\("delete-self", \{ confirm: "DELETE" \}\)/);
});

test("the owner panel can rename and delete other accounts with a permanent-delete warning", () => {
  const management = read("../src/account/AccountManagement.tsx");
  assert.match(management, /adminRequest\("update-name"/);
  assert.match(management, /action: "delete-account"/);
  assert.match(management, /cannot be undone/);
  assert.match(management, /account\.uid !== user\?\.uid/);
});
