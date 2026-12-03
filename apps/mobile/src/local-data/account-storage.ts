import { WORKSPACE_STORAGE_KEY, parseWorkspace } from "./project-repository.ts";
import type { StoragePort } from "./project-repository.ts";
import type { LocalProject } from "./models.ts";

/** Records which account received the projects saved before per-account storage existed. */
export const LEGACY_WORKSPACE_MIGRATION_KEY = "api-calc-pro.local-workspace.migrated-to";
export const GUEST_STORAGE_SCOPE = "guest";

export function accountScopedKey(key: string, scope: string): string {
  return `${key}::account::${scope}`;
}

/**
 * A storage view where every key belongs to one account (or the guest scope), so projects
 * saved under one sign-in are never shown to another account on the same device.
 */
export function createAccountStorage(base: StoragePort, scope: string, onWorkspaceWrite?: () => void): StoragePort {
  return {
    getItem: (key) => base.getItem(accountScopedKey(key, scope)),
    setItem: (key, value) => {
      base.setItem(accountScopedKey(key, scope), value);
      if (key === WORKSPACE_STORAGE_KEY) onWorkspaceWrite?.();
    },
    removeItem: (key) => base.removeItem(accountScopedKey(key, scope)),
  };
}

/**
 * Moves projects saved before per-account storage (one shared device workspace) into the
 * first account that signs in on this device. Projects already in that account win on id clashes.
 * Returns the number of projects moved.
 */
/** Removes everything this device stored for one account (used after the account is deleted). */
export function clearAccountLocalData(storage: Pick<Storage, "length" | "key" | "removeItem">, uid: string): number {
  const suffix = `::account::${uid}`;
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.endsWith(suffix)) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
  return keys.length;
}

export function migrateLegacyWorkspace(base: StoragePort, uid: string): number {
  const legacyRaw = base.getItem(WORKSPACE_STORAGE_KEY);
  if (!legacyRaw || base.getItem(LEGACY_WORKSPACE_MIGRATION_KEY)) return 0;
  const legacy = parseWorkspace(legacyRaw);
  if (!legacy) return 0;
  const scopedKey = accountScopedKey(WORKSPACE_STORAGE_KEY, uid);
  const existing = parseWorkspace(base.getItem(scopedKey) ?? "") ?? { schemaVersion: 1 as const, projects: [] as LocalProject[] };
  const existingIds = new Set(existing.projects.map((project) => project.id));
  const moved = legacy.projects.filter((project) => !existingIds.has(project.id));
  base.setItem(scopedKey, JSON.stringify({ schemaVersion: 1, projects: [...existing.projects, ...moved] }));
  base.setItem(LEGACY_WORKSPACE_MIGRATION_KEY, uid);
  base.removeItem(WORKSPACE_STORAGE_KEY);
  return moved.length;
}
