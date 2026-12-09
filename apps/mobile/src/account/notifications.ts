// Owner notifications and access requests: shared types and display helpers.

export type OwnerNotificationType = "sign-in" | "new-account" | "access-request";
export interface OwnerNotification {
  id: string;
  type: OwnerNotificationType;
  uid: string;
  email: string;
  name: string;
  provider?: string;
  company?: string;
  role?: string;
  /** When it happened (ms). */
  at: number;
  /** When the notice was recorded (ms). */
  createdAt: number;
  read: boolean;
}
export interface OwnerNotificationFeed { items: OwnerNotification[]; unread: number; lastReadAt: number }

export type AccessRequestState = "pending" | "approved" | "declined";
export interface AccessRequestStatus {
  status: AccessRequestState;
  requestedAt: number | null;
  updatedAt: number | null;
  decidedAt: number | null;
  note: string;
  company: string;
  role: string;
  message: string;
}
export interface ManagedAccessRequest extends AccessRequestStatus { uid: string; email: string; name: string }

/** Ask the access hook to re-check now (after sending a request or approving one). */
export const ACCESS_REFRESH_EVENT = "apicalcx-access-refresh";
export function requestAccessRefresh() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(ACCESS_REFRESH_EVENT));
}

export const REQUEST_LIMITS = { company: 120, role: 80, message: 500, note: 300 } as const;
export const REQUEST_RETRY_HOURS = 24;

const providerNames: Record<string, string> = { "google.com": "Google", "apple.com": "Apple", password: "email", "emailLink": "email link" };
export function providerLabel(provider: string | undefined): string {
  return provider ? providerNames[provider] ?? provider : "";
}

/** Who the notice is about: name and email when both are known. */
export function personLabel(item: { name?: string; email?: string; uid?: string }): string {
  const name = item.name?.trim(); const email = item.email?.trim();
  if (name && email) return `${name} (${email})`;
  return name || email || "An account";
}

export function notificationText(item: OwnerNotification): { title: string; detail: string } {
  const who = personLabel(item);
  if (item.type === "new-account") return { title: "New account joined", detail: `${who} created an account${item.provider ? ` with ${providerLabel(item.provider)}` : ""}.` };
  if (item.type === "access-request") {
    const extra = [item.role, item.company].filter(Boolean).join(", ");
    return { title: "Access request", detail: `${who} asked for full access${extra ? ` (${extra})` : ""}.` };
  }
  return { title: "Sign-in", detail: `${who} signed in${item.provider ? ` with ${providerLabel(item.provider)}` : ""}.` };
}

/** "just now", "5 min ago", "3 h ago", "2 days ago", or a date for older items. */
export function timeAgo(at: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** When a declined requester may send again (ms), or null when they can send now. */
export function nextRequestAllowedAt(request: AccessRequestStatus | null): number | null {
  if (!request || request.status !== "declined" || !request.decidedAt) return null;
  return request.decidedAt + REQUEST_RETRY_HOURS * 3600 * 1000;
}

/** Open Account management (from the bell's "Review" link), even if the Account page mounts after the call. */
export const OPEN_MANAGEMENT_EVENT = "apicalcx-open-management";
let managementOpenPending = false;
export function requestManagementOpen() {
  managementOpenPending = true;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_MANAGEMENT_EVENT));
}
export function takeManagementOpenRequest(): boolean {
  const pending = managementOpenPending; managementOpenPending = false; return pending;
}
