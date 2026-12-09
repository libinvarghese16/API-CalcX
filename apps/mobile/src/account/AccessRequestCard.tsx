import { useState } from "react";
import { CheckCircle2, Clock3, Send, ShieldX, UserRoundCheck } from "lucide-react";
import { adminRequest } from "./admin-api.ts";
import { useAccountAccess } from "./AccountSecurityGate.tsx";
import { nextRequestAllowedAt, REQUEST_LIMITS, requestAccessRefresh, timeAgo } from "./notifications.ts";
import type { AccessRequestStatus } from "./notifications.ts";
import "./account-notifications.css";

/**
 * For signed-in accounts on the free plan: ask the owner for full access, then follow the request.
 * Hidden for guests, the owner and accounts that already have full access.
 */
export function AccessRequestCard({ compact = false }: { compact?: boolean }) {
  const access = useAccountAccess();
  const [request, setRequest] = useState<AccessRequestStatus | null>(null);
  const [editing, setEditing] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  if (access.status !== "ready" || access.owner || access.tier === "full") return null;
  const current = request ?? access.request;
  const retryAt = nextRequestAllowedAt(current);
  const canSend = !retryAt || Date.now() >= retryAt;
  const startEdit = () => { setCompany(current?.company ?? ""); setRole(current?.role ?? ""); setMessage(current?.message ?? ""); setError(""); setSent(false); setEditing(true); };
  const submit = async () => {
    setBusy(true); setError("");
    try {
      const result = await adminRequest<{ request: AccessRequestStatus }>("request-access", { company, role, message });
      setRequest(result.request); setEditing(false); setSent(true); requestAccessRefresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The request could not be sent."); }
    finally { setBusy(false); }
  };
  const showForm = editing || (!current && !compact);
  return <section className={compact ? "settings-card access-request-card is-compact" : "settings-card access-request-card"} aria-labelledby="access-request-title">
    <div className="access-request-head">
      <span className="access-request-icon"><UserRoundCheck size={20} /></span>
      <div><p className="eyebrow">Free plan · Piping calculator only</p><h2 id="access-request-title">Request full access</h2></div>
    </div>
    {!current && !editing && <p>Full access opens every API 510, 570 and 653 calculator, the reference library, projects, reports and online saving. Send a request and the owner will review it.</p>}
    {current?.status === "pending" && !editing && <div className="access-request-status is-pending" role="status">
      <Clock3 size={18} /><div><strong>Request sent{current.requestedAt ? ` ${timeAgo(current.requestedAt)}` : ""}</strong><p>The owner has been notified. Full access opens here automatically once it is approved.</p></div>
    </div>}
    {current?.status === "approved" && <div className="access-request-status is-approved" role="status">
      <CheckCircle2 size={18} /><div><strong>Approved</strong><p>Full access is being activated. If the calculators do not appear within a minute, sign out and sign in again.</p></div>
    </div>}
    {current?.status === "declined" && !editing && <div className="access-request-status is-declined" role="status">
      <ShieldX size={18} /><div><strong>Request declined</strong>{current.note ? <p>Owner's note: {current.note}</p> : null}
        <p>{canSend ? "You can send a new request." : `You can send a new request after ${new Date(retryAt!).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`}</p></div>
    </div>}
    {sent && !editing && <p className="access-request-sent" role="status">Your request has been sent.</p>}
    {showForm ? <form className="access-request-form" onSubmit={event => { event.preventDefault(); void submit(); }}>
      <label className="field"><span>Company or organisation (optional)</span><input value={company} maxLength={REQUEST_LIMITS.company} autoComplete="organization" onChange={event => setCompany(event.target.value)} /></label>
      <label className="field"><span>Role (optional)</span><input value={role} maxLength={REQUEST_LIMITS.role} autoComplete="organization-title" placeholder="e.g. API 570 inspector" onChange={event => setRole(event.target.value)} /></label>
      <label className="field access-request-message"><span>Message to the owner (optional)</span><textarea value={message} maxLength={REQUEST_LIMITS.message} rows={3} onChange={event => setMessage(event.target.value)} /><small>{message.length}/{REQUEST_LIMITS.message}</small></label>
      {error && <p className="access-request-error" role="alert">{error}</p>}
      <div className="access-request-actions">
        {editing && <button type="button" className="secondary-button" disabled={busy} onClick={() => { setEditing(false); setError(""); }}>Cancel</button>}
        <button className="primary-button" disabled={busy}><Send size={16} /> {busy ? "Sending…" : current?.status === "pending" ? "Update request" : "Send request"}</button>
      </div>
    </form> : <div className="access-request-actions">
      {!current && <button className="primary-button" onClick={startEdit}><Send size={16} /> Request full access</button>}
      {current?.status === "pending" && <button className="secondary-button" onClick={startEdit}>Update request</button>}
      {current?.status === "declined" && canSend && <button className="primary-button" onClick={startEdit}><Send size={16} /> Send a new request</button>}
    </div>}
  </section>;
}
