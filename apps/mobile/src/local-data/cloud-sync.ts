import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { collection, doc, getFirestore, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import type { Unsubscribe } from "firebase/firestore";
import { WORKSPACE_STORAGE_KEY, parseWorkspace } from "./project-repository.ts";
import type { StoragePort } from "./project-repository.ts";
import type { LocalProject } from "./models.ts";
import { DELETED_MARKER, MAX_SYNCED_PROJECT_CHARACTERS, mergeRemoteIntoLocal, parseRemoteProject, pendingUploads } from "./cloud-merge.ts";
import type { RemoteProjectRecord } from "./cloud-merge.ts";

export type CloudSyncStatus = "off" | "connecting" | "syncing" | "synced" | "offline" | "error";

export interface CloudSyncHandle {
  notifyLocalChange: () => void;
  stop: () => void;
}

interface StartCloudSyncOptions {
  uid: string;
  /** The signed-in account's scoped storage (see account-storage.ts). */
  storage: StoragePort;
  onProjectsChanged: () => void;
  onStatus: (status: CloudSyncStatus, message?: string) => void;
}

/**
 * Keeps this account's local projects and its online copy (Firestore users/{uid}/projects) in step.
 * Local storage stays the working copy, so calculations keep working offline.
 */
export async function startCloudSync({ uid, storage, onProjectsChanged, onStatus }: StartCloudSyncOptions): Promise<CloudSyncHandle> {
  const app = getApp();
  const user = getAuth(app).currentUser;
  if (!user || user.uid !== uid) throw new Error("Online sync needs the signed-in account.");
  // Pick up a paid-access grant made since the last token refresh; the security rules read it.
  await user.getIdToken(true);

  const database = getFirestore(app);
  const projectsCollection = collection(database, "users", uid, "projects");
  const lastSynced = new Map<string, string>();
  let loaded = false;
  let stopped = false;
  let timer: number | undefined;

  const readLocal = (): LocalProject[] => parseWorkspace(storage.getItem(WORKSPACE_STORAGE_KEY) ?? "")?.projects ?? [];
  const writeLocalSilently = (projects: LocalProject[]) => {
    // Written straight to the scoped key so the write is not echoed back as a local change.
    storage.setItem(`${WORKSPACE_STORAGE_KEY}.sync-incoming`, "1");
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, projects }));
    storage.removeItem(`${WORKSPACE_STORAGE_KEY}.sync-incoming`);
  };

  const upload = async (upserts: LocalProject[], deletions: string[]) => {
    if (!upserts.length && !deletions.length) return;
    onStatus("syncing");
    let tooLarge = 0;
    const writes: Promise<void>[] = [];
    for (const project of upserts) {
      const data = JSON.stringify(project);
      if (data.length > MAX_SYNCED_PROJECT_CHARACTERS) { tooLarge += 1; continue; }
      lastSynced.set(project.id, data);
      writes.push(setDoc(doc(projectsCollection, project.id), { data, updatedAt: project.updatedAt, deleted: false, schemaVersion: 1, savedAt: serverTimestamp() }));
    }
    for (const id of deletions) {
      lastSynced.set(id, DELETED_MARKER);
      writes.push(setDoc(doc(projectsCollection, id), { data: "", updatedAt: new Date().toISOString(), deleted: true, schemaVersion: 1, savedAt: serverTimestamp() }));
    }
    try {
      await Promise.all(writes);
      if (!stopped) onStatus(tooLarge ? "error" : "synced", tooLarge ? `${tooLarge} project${tooLarge === 1 ? " is" : "s are"} too large to save online; kept on this device.` : undefined);
    } catch (error) {
      if (!stopped) onStatus("error", describeSyncError(error));
    }
  };

  const unsubscribe: Unsubscribe = onSnapshot(projectsCollection, (snapshot) => {
    if (stopped) return;
    const remote: RemoteProjectRecord[] = snapshot.docs.map((entry) => ({
      id: entry.id,
      data: typeof entry.get("data") === "string" ? entry.get("data") as string : "",
      updatedAt: typeof entry.get("updatedAt") === "string" ? entry.get("updatedAt") as string : "",
      deleted: entry.get("deleted") === true,
    }));
    for (const record of remote) {
      const project = parseRemoteProject(record);
      lastSynced.set(record.id, project ? JSON.stringify(project) : DELETED_MARKER);
    }
    const merge = mergeRemoteIntoLocal(readLocal(), remote);
    if (merge.changed) { writeLocalSilently(merge.projects); onProjectsChanged(); }
    loaded = true;
    if (merge.toUpload.length) void upload(merge.toUpload, []);
    else if (!snapshot.metadata.hasPendingWrites) onStatus(snapshot.metadata.fromCache ? "offline" : "synced");
  }, (error) => {
    if (!stopped) onStatus("error", describeSyncError(error));
  });

  onStatus("connecting");
  return {
    notifyLocalChange: () => {
      if (stopped || storage.getItem(`${WORKSPACE_STORAGE_KEY}.sync-incoming`)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (stopped || !loaded) return;
        const pending = pendingUploads(lastSynced, readLocal());
        void upload(pending.upserts, pending.deletions);
      }, 700);
    },
    stop: () => {
      stopped = true;
      window.clearTimeout(timer);
      unsubscribe();
    },
  };
}

function describeSyncError(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : "";
  if (code.includes("permission-denied")) return "Online saving is not available for this account yet.";
  if (code.includes("unavailable")) return "Offline. Projects are saved on this device and will sync when online.";
  return "Online sync failed. Projects are still saved on this device.";
}
