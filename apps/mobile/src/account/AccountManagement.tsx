import { useEffect, useState } from "react";
import { AdminApiError, adminRequest, isOwnerCandidate } from "./admin-api.ts";
import { lastSeenLabel } from "./presence.ts";
import { normalizeDisplayName } from "./profile.ts";
import type { ManagedUser, PinSession } from "./admin-api.ts";
import type { AuthenticationUser } from "./auth-model.ts";
import { isNativeAuthentication } from "./auth-config.ts";
import { OwnerPinForm } from "./OwnerPinForm.tsx";
import { OPEN_MANAGEMENT_EVENT, REQUEST_LIMITS, requestAccessRefresh, takeManagementOpenRequest, timeAgo } from "./notifications.ts";
import type { ManagedAccessRequest } from "./notifications.ts";
import "./account-notifications.css";

export function AccountManagement({ user }: { user: AuthenticationUser | null }) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<PinSession | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ action: string; user: ManagedUser } | null>(null);
  const [editing, setEditing] = useState<{ uid: string; name: string } | null>(null);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [requests, setRequests] = useState<ManagedAccessRequest[]>([]);
  const [declining, setDeclining] = useState<{ uid: string; note: string } | null>(null);
  const [approving, setApproving] = useState<ManagedAccessRequest | null>(null);
  const reset = () => { setSession(null); setUsers([]); setRequests([]); setDeclining(null); setApproving(null); setPending(null); setEditing(null); setNextPage(null); setCurrentPin(""); setNewPin(""); setConfirmPin(""); };
  useEffect(() => { reset(); setOpen(false); }, [user?.uid]);
  // "Review in Account management" from the notification bell opens this section.
  useEffect(() => {
    const openNow = () => { if (!takeManagementOpenRequest()) return; setOpen(true); window.setTimeout(() => document.getElementById("account-management")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
    openNow();
    window.addEventListener(OPEN_MANAGEMENT_EVENT, openNow);
    return () => window.removeEventListener(OPEN_MANAGEMENT_EVENT, openNow);
  }, []);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(reset, Math.max(0, session.expiresAt - Date.now()));
    return () => { window.clearTimeout(timer); void adminRequest("lock", { purpose: "management" }, session.token).catch(() => {}); };
  }, [session]);
  const failure = (error: unknown) => {
    setError(error instanceof Error ? error.message : "Request failed.");
    if (error instanceof AdminApiError && [401, 403].includes(error.status)) reset();
  };
  // Keep the online dots current while the section is unlocked.
  useEffect(() => {
    if (!session) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      void adminRequest<{ users: ManagedUser[]; nextPage: string | null }>("users", { email: email.trim() }, session.token)
        .then(result => setUsers(previous => {
          const fresh = new Map(result.users.map(account => [account.uid, account]));
          return previous.map(account => fresh.get(account.uid) ?? account);
        }))
        .catch(() => {});
    }, 60000);
    return () => window.clearInterval(timer);
  }, [session, email]);
  const onlineCount = users.filter(account => account.online).length;
  const loadRequests = async (activeSession: PinSession) => {
    try { setRequests((await adminRequest<{ requests: ManagedAccessRequest[] }>("requests", {}, activeSession.token)).requests); }
    catch (error) { failure(error); }
  };
  const decide = async (action: "approve-request" | "decline-request", uid: string, note = "") => {
    if (!session) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await adminRequest(action, { uid, note }, session.token);
      setNotice(action === "approve-request" ? "Request approved. Full access is active for that account." : "Request declined.");
      setDeclining(null); setApproving(null); requestAccessRefresh();
      await Promise.all([loadRequests(session), load(session)]);
    } catch (error) { failure(error); } finally { setBusy(false); }
  };
  const pendingRequests = requests.filter(request => request.status === "pending");
  const load = async (activeSession: PinSession, more = false) => {
    setBusy(true); setError("");
    try {
      const result = await adminRequest<{ users: ManagedUser[]; nextPage: string | null }>("users", { email: email.trim(), pageToken: more ? nextPage : undefined }, activeSession.token);
      setUsers(previous => more ? [...previous, ...result.users] : result.users); setNextPage(result.nextPage);
    } catch (error) { failure(error); } finally { setBusy(false); }
  };
  const close = () => {
    if (session) void adminRequest("lock", { purpose: "management" }, session.token).catch(() => {});
    reset(); setOpen(false); setError(""); setNotice("");
  };
  const apply = async () => {
    if (!pending || !session) return;
    setBusy(true); setError(""); setNotice("");
    try { await adminRequest(pending.action, { uid: pending.user.uid }, session.token); setNotice(pending.action === "delete-account" ? "Account deleted." : "Account updated."); setPending(null); await load(session); }
    catch (error) { failure(error); } finally { setBusy(false); }
  };
  const saveName = async () => {
    if (!editing || !session) return;
    const name = normalizeDisplayName(editing.name);
    if (!name) { setError("Use a name of 1 to 80 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      await adminRequest("update-name", { uid: editing.uid, name }, session.token);
      setUsers(previous => previous.map(account => account.uid === editing.uid ? { ...account, name } : account));
      setEditing(null); setNotice("Name updated.");
    } catch (error) { failure(error); } finally { setBusy(false); }
  };
  if (isNativeAuthentication || !isOwnerCandidate(user)) return null;
  return <section className="settings-card account-management" id="account-management">
    <div className="section-heading"><div><p className="eyebrow">Owner security</p><h2>Account management</h2></div></div>
    {!open ? <><p>Grant or revoke account and paid access. Your 4-digit security PIN is required each time.</p><button className="primary-button" onClick={() => setOpen(true)}>Open account management</button></> : <>
      <button className="secondary-button" disabled={busy} onClick={close}>Lock and close</button>
      {!session ? <OwnerPinForm purpose="management" onUnlocked={value => { setSession(value); void load(value); void loadRequests(value); }} /> : <>
        <h3 className="admin-requests-title">Access requests {pendingRequests.length ? `· ${pendingRequests.length} pending` : ""}</h3>
        {!requests.length ? <p>No access requests yet.</p> : <div className="admin-requests">{requests.slice(0, 20).map(request => <article key={request.uid} className={request.status === "pending" ? "admin-request-card is-pending" : "admin-request-card"}>
          <h3>{request.name || request.email || "Unnamed account"}<span className={`admin-request-state is-${request.status}`}>{request.status}</span></h3>
          <p>{request.email}</p>
          {(request.role || request.company) && <p>{[request.role, request.company].filter(Boolean).join(" · ")}</p>}
          {request.message && <p>“{request.message}”</p>}
          <p><small>{request.status === "pending" ? `Requested ${timeAgo(request.updatedAt ?? request.requestedAt ?? Date.now())}` : `${request.status === "approved" ? "Approved" : "Declined"} ${timeAgo(request.decidedAt ?? Date.now())}`}{request.status === "declined" && request.note ? ` · Note: ${request.note}` : ""}</small></p>
          {request.status === "pending" && <div className="admin-request-actions">
            <button className="primary-button" disabled={busy} onClick={() => { setApproving(request); setDeclining(null); }}>Approve full access</button>
            <button className="secondary-button" disabled={busy} onClick={() => { setDeclining({ uid: request.uid, note: "" }); setApproving(null); }}>Decline</button>
          </div>}
          {approving?.uid === request.uid && <div className="admin-confirm" role="alertdialog" aria-label="Confirm approval"><p>Grant full access to <strong>{request.email || request.uid}</strong>? This is the same as "Grant paid access".</p><button className="primary-button" disabled={busy} onClick={() => void decide("approve-request", request.uid)}>Confirm approval</button><button className="secondary-button" disabled={busy} onClick={() => setApproving(null)}>Cancel</button></div>}
          {declining?.uid === request.uid && <form className="admin-request-decline" onSubmit={event => { event.preventDefault(); void decide("decline-request", request.uid, declining.note); }}>
            <label className="field"><span>Note to the requester (optional)</span><input maxLength={REQUEST_LIMITS.note} value={declining.note} onChange={event => setDeclining({ uid: request.uid, note: event.target.value })} /></label>
            <div className="admin-request-actions"><button className="danger-button" disabled={busy}>Confirm decline</button><button type="button" className="secondary-button" disabled={busy} onClick={() => setDeclining(null)}>Cancel</button></div>
          </form>}
        </article>)}</div>}
        <h3 className="admin-requests-title">Accounts</h3>
        <p>Unlock lasts 15 minutes. "Grant paid access" opens every calculator and online project saving for that account; "Revoke paid access" returns it to the free Piping calculator. These are manual grants, not payments or refunds.</p>
        <form className="admin-search" onSubmit={event => { event.preventDefault(); void load(session); }}><label className="field"><span>Find account by exact email</span><input type="email" value={email} onChange={event => setEmail(event.target.value)} /></label><button className="secondary-button" disabled={busy}>Search / refresh</button></form>
        {users.length ? <p className="admin-online-summary"><span className={onlineCount ? "presence-dot is-online" : "presence-dot"} aria-hidden="true" /> {onlineCount} online now · {users.length} account{users.length === 1 ? "" : "s"} listed</p> : null}
        <div className="admin-user-list">{users.map(account => <article className="admin-user-card" key={account.uid}>
          <h3><span className={account.online ? "presence-dot is-online" : "presence-dot"} aria-hidden="true" /> {account.name || account.email || "Unnamed account"}</h3><p>{account.email}</p>
          <p className={account.online ? "presence-label is-online" : "presence-label"}>{lastSeenLabel(account)}</p><p>{account.disabled ? "Disabled" : "Enabled"} · {account.paidAccess === true ? "Full access granted" : account.paidAccess === false ? "Free plan (access revoked)" : "Free plan"}</p>
          {account.uid !== user?.uid && <div className="admin-user-actions">{([
            [account.disabled ? "enable" : "disable", account.disabled ? "Enable account" : "Disable account"],
            ["revoke-sessions", "Sign out all devices"], ["grant-paid", "Grant paid access"], ["revoke-paid", "Revoke paid access"],
          ] as const).map(([action, label]) => <button key={action} className="secondary-button" disabled={busy} onClick={() => setPending({ action, user: account })}>{label}</button>)}
            <button className="secondary-button" disabled={busy} onClick={() => setEditing({ uid: account.uid, name: account.name })}>Edit name</button>
            <button className="danger-button" disabled={busy} onClick={() => setPending({ action: "delete-account", user: account })}>Delete account</button>
          </div>}
          {editing?.uid === account.uid && <form className="admin-name-form" onSubmit={event => { event.preventDefault(); void saveName(); }}>
            <label className="field"><span>New display name</span><input autoFocus maxLength={80} value={editing.name} onChange={event => setEditing({ uid: account.uid, name: event.target.value })} /></label>
            <div className="account-delete-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button><button className="primary-button" disabled={busy}>Save name</button></div>
          </form>}
        </article>)}</div>
        {!busy && !users.length && <p>No accounts found.</p>}
        {nextPage && <button className="secondary-button" disabled={busy} onClick={() => void load(session, true)}>Load more accounts</button>}
        {pending && <div className="admin-confirm" role="alertdialog" aria-label="Confirm account change"><p>Confirm <strong>{pending.action.replaceAll("-", " ")}</strong> for <strong>{pending.user.email || pending.user.uid}</strong>?</p>{pending.action === "delete-account" ? <p className="admin-delete-warning">This permanently deletes the sign-in, access and every project saved online for this account. It cannot be undone.</p> : null}<button className={pending.action === "delete-account" ? "danger-button" : "primary-button"} disabled={busy} onClick={() => void apply()}>{pending.action === "delete-account" ? "Delete permanently" : "Confirm change"}</button><button className="secondary-button" disabled={busy} onClick={() => setPending(null)}>Cancel</button></div>}
        <form className="admin-pin-form" onSubmit={event => { event.preventDefault(); setError(""); if (newPin !== confirmPin) { setError("New PINs do not match."); return; } setBusy(true); void adminRequest("change-pin", { currentPin, pin: newPin }, session.token).then(() => { reset(); setNotice("PIN changed. Unlock again with your new PIN."); }).catch(failure).finally(() => setBusy(false)); }}>
          <h3>Change security PIN</h3><p>Sign out and sign in again first. Changing your PIN locks all owner PIN sessions.</p>
          <label className="field"><span>Current PIN</span><input type="password" inputMode="numeric" pattern="[0-9]{4}" minLength={4} maxLength={4} autoComplete="current-password" required value={currentPin} onChange={event => setCurrentPin(event.target.value)} /></label>
          <label className="field"><span>New PIN</span><input type="password" inputMode="numeric" pattern="[0-9]{4}" minLength={4} maxLength={4} autoComplete="new-password" required value={newPin} onChange={event => setNewPin(event.target.value)} /></label>
          <label className="field"><span>Confirm new PIN</span><input type="password" inputMode="numeric" pattern="[0-9]{4}" minLength={4} maxLength={4} autoComplete="new-password" required value={confirmPin} onChange={event => setConfirmPin(event.target.value)} /></label>
          <button className="secondary-button" disabled={busy}>Change PIN</button>
        </form>
      </>}
      {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    </>}
  </section>;
}
