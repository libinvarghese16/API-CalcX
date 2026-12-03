import assert from "node:assert/strict";
import test from "node:test";
import { LocalProjectRepository, WORKSPACE_STORAGE_KEY } from "../src/local-data/project-repository.ts";
import type { StoragePort } from "../src/local-data/project-repository.ts";
import { LEGACY_WORKSPACE_MIGRATION_KEY, accountScopedKey, createAccountStorage, migrateLegacyWorkspace } from "../src/local-data/account-storage.ts";
import { DELETED_MARKER, mergeRemoteIntoLocal, parseRemoteProject, pendingUploads } from "../src/local-data/cloud-merge.ts";
import type { RemoteProjectRecord } from "../src/local-data/cloud-merge.ts";
import type { LocalProject } from "../src/local-data/models.ts";

class MemoryStorage implements StoragePort {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

let ids = 0;
const repositoryFor = (storage: StoragePort, time = "2026-12-01T00:00:00.000Z") => new LocalProjectRepository(storage, { now: () => time, createId: () => `id-${++ids}` });
const project = (id: string, updatedAt: string, name = id): LocalProject => ({ id, name, client: "", site: "", description: "", status: "active", equipment: [], api570Calculations: [], api653Calculations: [], createdAt: "2026-11-01T00:00:00.000Z", updatedAt });
const remote = (value: LocalProject, overrides: Partial<RemoteProjectRecord> = {}): RemoteProjectRecord => ({ id: value.id, data: JSON.stringify(value), updatedAt: value.updatedAt, deleted: false, ...overrides });

test("each account has its own local workspace on the same device", () => {
  const base = new MemoryStorage();
  const writes: string[] = [];
  const alice = repositoryFor(createAccountStorage(base, "alice", () => writes.push("alice")));
  const bob = repositoryFor(createAccountStorage(base, "bob"));
  alice.createProject({ name: "Alice unit" });
  assert.equal(alice.listProjects().length, 1);
  assert.equal(bob.listProjects().length, 0);
  assert.equal(repositoryFor(createAccountStorage(base, "guest")).listProjects().length, 0);
  assert.ok(base.getItem(accountScopedKey(WORKSPACE_STORAGE_KEY, "alice")));
  assert.equal(base.getItem(WORKSPACE_STORAGE_KEY), null);
  assert.deepEqual(writes, ["alice"]);
});

test("projects saved before per-account storage move to the first account that signs in, once", () => {
  const base = new MemoryStorage();
  repositoryFor(base).createProject({ name: "Old device project" });
  assert.ok(base.getItem(WORKSPACE_STORAGE_KEY));
  assert.equal(migrateLegacyWorkspace(base, "first"), 1);
  assert.equal(base.getItem(WORKSPACE_STORAGE_KEY), null);
  assert.equal(base.getItem(LEGACY_WORKSPACE_MIGRATION_KEY), "first");
  assert.deepEqual(repositoryFor(createAccountStorage(base, "first")).listProjects().map((value) => value.name), ["Old device project"]);
  assert.equal(migrateLegacyWorkspace(base, "second"), 0);
  assert.equal(repositoryFor(createAccountStorage(base, "second")).listProjects().length, 0);
});

test("online copy merges per project: newer wins, new ones are added, older local copies upload", () => {
  const local = [project("a", "2026-12-02T00:00:00.000Z", "local A"), project("b", "2026-12-01T00:00:00.000Z", "local B"), project("c", "2026-12-01T00:00:00.000Z")];
  const online = [remote(project("a", "2026-12-01T00:00:00.000Z", "old A")), remote(project("b", "2026-12-03T00:00:00.000Z", "new B")), remote(project("d", "2026-12-01T00:00:00.000Z", "from other device"))];
  const merge = mergeRemoteIntoLocal(local, online);
  assert.equal(merge.changed, true);
  assert.deepEqual(merge.projects.map((value) => `${value.id}:${value.name}`), ["a:local A", "b:new B", "c:c", "d:from other device"]);
  assert.deepEqual(merge.toUpload.map((value) => value.id), ["a", "c"]);
});

test("an online deletion removes the local project unless it was edited afterwards", () => {
  const deletedLater = { id: "x", data: "", updatedAt: "2026-12-05T00:00:00.000Z", deleted: true };
  const deletedEarlier = { id: "y", data: "", updatedAt: "2026-12-01T00:00:00.000Z", deleted: true };
  const merge = mergeRemoteIntoLocal([project("x", "2026-12-02T00:00:00.000Z"), project("y", "2026-12-03T00:00:00.000Z")], [deletedLater, deletedEarlier]);
  assert.deepEqual(merge.projects.map((value) => value.id), ["y"]);
  assert.deepEqual(merge.toUpload.map((value) => value.id), ["y"]);
});

test("invalid or mismatched online records are ignored and the local copy is kept", () => {
  assert.equal(parseRemoteProject({ id: "a", data: "{not json", updatedAt: "", deleted: false }), null);
  assert.equal(parseRemoteProject(remote(project("other", "2026-12-01T00:00:00.000Z"), { id: "a" })), null);
  assert.equal(parseRemoteProject({ id: "a", data: JSON.stringify({ id: "a" }), updatedAt: "", deleted: false }), null);
  const merge = mergeRemoteIntoLocal([project("a", "2026-12-01T00:00:00.000Z")], [{ id: "a", data: "{bad", updatedAt: "2026-12-09T00:00:00.000Z", deleted: false }, { id: "z", data: "[]", updatedAt: "", deleted: false }]);
  assert.deepEqual(merge.projects.map((value) => value.id), ["a"]);
  assert.equal(merge.changed, false);
});

test("local saves upload changed projects and record deletions", () => {
  const a = project("a", "2026-12-01T00:00:00.000Z");
  const b = project("b", "2026-12-01T00:00:00.000Z");
  const synced = new Map([["a", JSON.stringify(a)], ["b", JSON.stringify(b)], ["gone", DELETED_MARKER]]);
  const edited = { ...a, name: "renamed", updatedAt: "2026-12-02T00:00:00.000Z" };
  const pending = pendingUploads(synced, [edited, project("new", "2026-12-02T00:00:00.000Z")]);
  assert.deepEqual(pending.upserts.map((value) => value.id), ["a", "new"]);
  assert.deepEqual(pending.deletions, ["b"]);
});
