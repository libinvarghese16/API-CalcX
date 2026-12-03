import { useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import type { AuthenticationSession } from "./use-auth-session.ts";
import { isOwnerCandidate } from "./admin-api.ts";

/** Lets the signed-in person change their display name or delete their own account. */
export function AccountProfileSettings({ authentication }: { authentication: AuthenticationSession }) {
  const user = authentication.user;
  const [name, setName] = useState(user?.displayName ?? "");
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMessage, setNameMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  if (!user) return null;
  const owner = isOwnerCandidate(user);

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    setNameBusy(true); setNameMessage(null);
    const error = await authentication.updateDisplayName(name);
    setNameBusy(false);
    setNameMessage(error ? { text: error, error: true } : { text: "Name saved.", error: false });
  };

  const deleteAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (confirmation !== "DELETE") { setDeleteError("Type DELETE in capital letters to confirm."); return; }
    setDeleteBusy(true); setDeleteError("");
    const error = await authentication.deleteAccount();
    setDeleteBusy(false);
    if (error) setDeleteError(error);
  };

  return (
    <div className="account-profile-settings">
      <form className="profile-name-form" onSubmit={(event) => void saveName(event)}>
        <label className="field"><span>Display name</span><input autoComplete="name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>
        <button className="secondary-button" disabled={nameBusy || name.trim() === (user.displayName ?? "")}>{nameBusy ? <LoaderCircle className="spin" size={16} /> : null} Save name</button>
        {nameMessage ? <p className={nameMessage.error ? "email-auth-message is-error" : "email-auth-message"} role={nameMessage.error ? "alert" : "status"}>{nameMessage.text}</p> : null}
      </form>

      {owner ? <p className="account-delete-note">The owner account can't be deleted, because it runs account management.</p> : <section className="account-delete-zone">
        {!deleteOpen ? <button type="button" className="danger-outline-button" onClick={() => setDeleteOpen(true)}><Trash2 size={16} /> Delete my account</button> : <form onSubmit={(event) => void deleteAccount(event)}>
          <h3>Delete account permanently</h3>
          <p>This deletes your sign-in, your access, and every project saved online and on this device. It cannot be undone. Export a backup first if you need your projects.</p>
          <label className="field"><span>Type DELETE to confirm</span><input value={confirmation} autoComplete="off" onChange={(event) => setConfirmation(event.target.value)} /></label>
          <div className="account-delete-actions">
            <button type="button" className="secondary-button" disabled={deleteBusy} onClick={() => { setDeleteOpen(false); setConfirmation(""); setDeleteError(""); }}>Cancel</button>
            <button className="danger-button" disabled={deleteBusy || confirmation !== "DELETE"}>{deleteBusy ? <LoaderCircle className="spin" size={16} /> : <Trash2 size={16} />} Delete account</button>
          </div>
          {deleteError ? <p className="email-auth-message is-error" role="alert">{deleteError}</p> : null}
        </form>}
      </section>}
    </div>
  );
}
