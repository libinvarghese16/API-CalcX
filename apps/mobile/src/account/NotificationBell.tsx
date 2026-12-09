import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCheck, LogIn, Trash2, UserPlus, UserRoundCheck, X } from "lucide-react";
import { adminRequest } from "./admin-api.ts";
import { notificationText, requestAccessRefresh, timeAgo } from "./notifications.ts";
import type { OwnerNotification, OwnerNotificationFeed } from "./notifications.ts";
import "./account-notifications.css";

const icons = { "sign-in": LogIn, "new-account": UserPlus, "access-request": UserRoundCheck } as const;

/** Owner-only bell in the top bar: unread count, and a panel listing recent sign-ins, new accounts and access requests. */
export function NotificationBell({ unread, onReviewRequests }: { unread: number; onReviewRequests: () => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<OwnerNotification[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async () => {
    setBusy(true); setError("");
    try {
      const feed = await adminRequest<OwnerNotificationFeed>("notifications");
      setItems(feed.items);
      if (feed.unread > 0) { await adminRequest("notifications-read"); requestAccessRefresh(); }
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Notifications are unavailable."); }
    finally { setBusy(false); }
  };
  useEffect(() => { if (open) void load(); }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  const clear = async () => {
    setBusy(true); setError("");
    try { await adminRequest("notifications-clear"); setItems([]); requestAccessRefresh(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not clear notifications."); }
    finally { setBusy(false); }
  };
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return <>
    <button className="icon-button notification-bell" onClick={() => setOpen(true)} aria-label={label} title={label}>
      <Bell size={19} />
      {unread > 0 && <span className="notification-badge" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
    </button>
    {/* Rendered on <body>: the top bar's backdrop blur would otherwise trap this fixed overlay inside the bar. */}
    {open && createPortal(<div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="modal-card notification-panel" role="dialog" aria-modal="true" aria-labelledby="notification-title">
        <div className="modal-heading"><div><p className="eyebrow">Owner</p><h2 id="notification-title">Notifications</h2></div>
          <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close notifications"><X size={19} /></button></div>
        <p className="notification-intro">Sign-ins by other accounts, new accounts and access requests. Your own sign-ins are not listed.</p>
        {busy && !items.length ? <p role="status">Loading…</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {!busy && !error && !items.length ? <p className="notification-empty">No notifications yet.</p> : null}
        <ul className="notification-list">{items.map(item => {
          const Icon = icons[item.type] ?? LogIn; const text = notificationText(item);
          return <li key={item.id} className={item.read ? "notification-item" : "notification-item is-unread"}>
            <span className={`notification-icon is-${item.type}`}><Icon size={17} /></span>
            <div><strong>{text.title}{!item.read && <span className="notification-new">New</span>}</strong><p>{text.detail}</p>
              <small>{timeAgo(item.at)}</small>
              {item.type === "access-request" && <button className="text-link-button" onClick={() => { setOpen(false); onReviewRequests(); }}>Review in Account management</button>}
            </div>
          </li>;
        })}</ul>
        <div className="modal-actions">
          <button className="secondary-button" disabled={busy || !items.length} onClick={() => void clear()}><Trash2 size={16} /> Clear all</button>
          <button className="primary-button" onClick={() => setOpen(false)}><CheckCheck size={16} /> Done</button>
        </div>
      </section>
    </div>, document.body)}
  </>;
}
