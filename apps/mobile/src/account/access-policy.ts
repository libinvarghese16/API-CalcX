/**
 * Access tiers.
 *
 * - free: guests (no sign-in) and signed-in accounts without paid access.
 *   Only the API 570 Piping calculator is available and nothing can be saved.
 * - full: the verified owner account, or an account granted paid access.
 *   Every calculator, projects, reports and online project sync.
 *
 * Paid access is decided on the server (Firebase custom claim `paidAccess`),
 * never from client state alone.
 */
export type AccessTier = "free" | "full";

export const FREE_MODULE_CODE = "API 570";
/** Kept for existing imports: the free tier shows only the API 570 module. */
export const GUEST_MODULE_CODE = FREE_MODULE_CODE;
export const FREE_API570_WORKSPACE_ID = "piping";

const freePageIds = new Set(["home", "calculators", "api570-piping"]);
const signedInFreePageIds = new Set([...freePageIds, "account"]);

export function accessTierFor(access: { owner: boolean; paidAccess: boolean | null } | null | undefined): AccessTier {
  return access && (access.owner || access.paidAccess === true) ? "full" : "free";
}

/** Pages a free-tier visitor may open. Signed-in free users also keep their Account page. */
export function freeTierCanAccessPage(pageId: string, signedIn: boolean): boolean {
  return (signedIn ? signedInFreePageIds : freePageIds).has(pageId);
}

/** Guest (not signed in) page rule, kept for existing callers. */
export function guestCanAccessPage(pageId: string): boolean {
  return freeTierCanAccessPage(pageId, false);
}

export function modulesForFreeAccess<T extends { code: string }>(modules: readonly T[]): T[] {
  return modules.filter((module) => module.code === FREE_MODULE_CODE);
}

export const modulesForGuestAccess = modulesForFreeAccess;

export function api570WorkspacesForTier<T extends { id: string }>(workspaces: readonly T[], tier: AccessTier): T[] {
  return tier === "full" ? [...workspaces] : workspaces.filter((workspace) => workspace.id === FREE_API570_WORKSPACE_ID);
}
