import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lastSeenLabel } from "../src/account/presence.ts";

const directory = dirname(fileURLToPath(import.meta.url));
const management = readFileSync(resolve(directory, "../src/account/AccountManagement.tsx"), "utf8");
const app = readFileSync(resolve(directory, "../src/App.tsx"), "utf8");

test("describes when an account was last online", () => {
  const now = Date.UTC(2026, 11, 3, 12, 0);
  assert.equal(lastSeenLabel({ online: true, lastSeenAt: now }, now), "Online now");
  assert.equal(lastSeenLabel({ online: false, lastSeenAt: null }, now), "Not seen yet");
  assert.equal(lastSeenLabel({ online: false, lastSeenAt: now - 5 * 60000 }, now), "Last seen 5 min ago");
  assert.equal(lastSeenLabel({ online: false, lastSeenAt: now - 3 * 3600000 }, now), "Last seen 3 h ago");
});

test("shows green dots for online accounts and a synced workspace", () => {
  assert.match(management, /account\.online \? "presence-dot is-online" : "presence-dot"/);
  assert.match(management, /online now/);
  assert.match(app, /syncStatus\.status === "synced" \? <span className="presence-dot is-online sync-dot"/);
});
