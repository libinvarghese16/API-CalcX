import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { AuthenticationSession } from "./use-auth-session.ts";
import { AdminApiError, adminRequest } from "./admin-api.ts";
import { isNativeAuthentication } from "./auth-config.ts";
import { accessTierFor } from "./access-policy.ts";
import type { AccessTier } from "./access-policy.ts";
import { ACCESS_REFRESH_EVENT } from "./notifications.ts";
import type { AccessRequestStatus } from "./notifications.ts";

export interface AccountAccessState {
  /** guest: not signed in · checking: first server check running · ready: server answered · unavailable: no answer (free tier) · blocked: disabled account */
  status: "guest" | "checking" | "ready" | "unavailable" | "blocked";
  owner: boolean;
  paidAccess: boolean | null;
  tier: AccessTier;
  message: string;
  /** Owner only: unread notifications (sign-ins, new accounts, access requests). */
  unreadNotifications: number;
  /** Signed-in non-owner: their access request, if any. */
  request: AccessRequestStatus | null;
}

const guestAccess: AccountAccessState = { status: "guest", owner: false, paidAccess: null, tier: "free", message: "", unreadNotifications: 0, request: null };
const AccountAccessContext = createContext<AccountAccessState>(guestAccess);
export const useAccountAccess = () => useContext(AccountAccessContext);

/**
 * Reads the signed-in account's access from the server (owner flag and the `paidAccess` claim).
 * Anything other than a confirmed owner or confirmed paid access stays on the free tier.
 */
export function useAccountAccessState(authentication: AuthenticationSession): AccountAccessState {
  const uid = authentication.user?.uid ?? null;
  const [access, setAccess] = useState<AccountAccessState>(guestAccess);
  useEffect(() => {
    if (!uid) { setAccess(guestAccess); return undefined; }
    let active = true;
    setAccess({ status: "checking", owner: false, paidAccess: null, tier: "free", message: "", unreadNotifications: 0, request: null });
    if (isNativeAuthentication) {
      // The native wrapper has no server access check yet: stay on the free tier.
      setAccess({ status: "unavailable", owner: false, paidAccess: null, tier: "free", message: "", unreadNotifications: 0, request: null });
      return undefined;
    }
    const check = async () => {
      try {
        const result = await adminRequest<{ owner: boolean; paidAccess: boolean | null; notifications?: { unread?: number }; request?: AccessRequestStatus | null }>("access");
        if (!active) return;
        const unread = Number(result.notifications?.unread);
        setAccess({ status: "ready", owner: result.owner === true, paidAccess: typeof result.paidAccess === "boolean" ? result.paidAccess : null, tier: accessTierFor(result), message: "",
          unreadNotifications: result.owner === true && Number.isFinite(unread) && unread > 0 ? unread : 0,
          request: result.owner !== true && result.request && typeof result.request === "object" ? result.request : null });
      } catch (error) {
        if (!active) return;
        if (error instanceof AdminApiError && error.status === 403) {
          setAccess({ status: "blocked", owner: false, paidAccess: null, tier: "free", message: error.message, unreadNotifications: 0, request: null });
          return;
        }
        // Server unreachable or not configured: keep a confirmed tier from an earlier check, otherwise free.
        setAccess((previous) => previous.status === "ready" ? previous : { status: "unavailable", owner: false, paidAccess: null, tier: "free", message: "", unreadNotifications: 0, request: null });
      }
    };
    // Each check also tells the server this account is online, so only check while the app is on screen.
    void check();
    const timer = window.setInterval(() => { if (document.visibilityState !== "hidden") void check(); }, 60000);
    const focus = () => void check();
    const visible = () => { if (document.visibilityState === "visible") void check(); };
    window.addEventListener("focus", focus);
    window.addEventListener(ACCESS_REFRESH_EVENT, focus);
    document.addEventListener("visibilitychange", visible);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", focus); window.removeEventListener(ACCESS_REFRESH_EVENT, focus); document.removeEventListener("visibilitychange", visible); };
  }, [uid]);
  return access;
}

export function AccountSecurityGate({ authentication, access, children }: { authentication: AuthenticationSession; access: AccountAccessState; children: ReactNode }) {
  const blocked = Boolean(authentication.user) && access.status === "blocked";
  return <AccountAccessContext.Provider value={access}>
    <div hidden={blocked} inert={blocked}>{children}</div>
    {blocked && <div className="access-gate-backdrop"><section className="access-gate" role="dialog" aria-modal="true" aria-labelledby="security-gate-title">
      <h1 id="security-gate-title">Account access is not active</h1>
      <p role="alert">{access.message || "This account is disabled."}</p>
      <p>Contact the account owner to restore your access. Your local calculations remain saved on this device.</p>
      <button className="secondary-button" onClick={() => void authentication.signOut()}>Sign out</button>
    </section></div>}
  </AccountAccessContext.Provider>;
}
