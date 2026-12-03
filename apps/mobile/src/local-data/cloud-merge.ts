import { parseWorkspace } from "./project-repository.ts";
import type { LocalProject } from "./models.ts";

/** One project document as stored online under users/{uid}/projects/{projectId}. */
export interface RemoteProjectRecord {
  id: string;
  /** The project as JSON; empty for a deleted project. */
  data: string;
  updatedAt: string;
  deleted: boolean;
}

/** Firestore documents are limited to 1 MiB; keep a margin for the other fields. */
export const MAX_SYNCED_PROJECT_CHARACTERS = 900_000;

export function parseRemoteProject(record: RemoteProjectRecord): LocalProject | null {
  if (record.deleted || !record.data) return null;
  const workspace = parseWorkspace(`{"schemaVersion":1,"projects":[${record.data}]}`);
  const project = workspace?.projects[0];
  return project && project.id === record.id ? project : null;
}

export interface MergeResult {
  projects: LocalProject[];
  /** True when the local workspace must be rewritten. */
  changed: boolean;
  /** Local projects that are newer than (or missing from) the online copy. */
  toUpload: LocalProject[];
}

/**
 * Merges the online projects into this device, project by project; the newer `updatedAt` wins.
 * A deletion made online removes the local project unless the local copy was edited later.
 */
export function mergeRemoteIntoLocal(localProjects: readonly LocalProject[], remote: readonly RemoteProjectRecord[]): MergeResult {
  const remoteById = new Map(remote.map((record) => [record.id, record]));
  const projects: LocalProject[] = [];
  const toUpload: LocalProject[] = [];
  let changed = false;

  for (const local of localProjects) {
    const record = remoteById.get(local.id);
    remoteById.delete(local.id);
    if (!record) { projects.push(local); toUpload.push(local); continue; }
    if (record.deleted) {
      if (record.updatedAt >= local.updatedAt) { changed = true; continue; }
      projects.push(local); toUpload.push(local); continue;
    }
    const online = parseRemoteProject(record);
    if (!online) { projects.push(local); toUpload.push(local); continue; }
    if (online.updatedAt > local.updatedAt) { projects.push(online); changed = true; continue; }
    projects.push(local);
    if (online.updatedAt < local.updatedAt || JSON.stringify(online) !== JSON.stringify(local)) toUpload.push(local);
  }

  for (const record of remoteById.values()) {
    const online = parseRemoteProject(record);
    if (online) { projects.push(online); changed = true; }
  }
  return { projects, changed, toUpload };
}

/** Works out what to send online after a local save: changed projects and deleted ones. */
export function pendingUploads(lastSynced: ReadonlyMap<string, string>, current: readonly LocalProject[]): { upserts: LocalProject[]; deletions: string[] } {
  const currentIds = new Set(current.map((project) => project.id));
  return {
    upserts: current.filter((project) => lastSynced.get(project.id) !== JSON.stringify(project)),
    deletions: [...lastSynced.entries()].filter(([id, value]) => value !== DELETED_MARKER && !currentIds.has(id)).map(([id]) => id),
  };
}

export const DELETED_MARKER = "__deleted__";
