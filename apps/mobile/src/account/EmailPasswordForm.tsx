import { useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import type { AuthenticationSession } from "./use-auth-session.ts";

type Mode = "sign-in" | "create" | "reset";

export function EmailPasswordForm({ authentication }: { authentication: AuthenticationSession }) {
  const [mode, setMode] = useState<Mode>("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [localError, setLocalError] = useState("");
  const [notice, setNotice] = useState("");
  const busy = authentication.busyProvider !== null;
  const switchMode = (next: Mode) => { setMode(next); setLocalError(""); setNotice(""); setPassword(""); setConfirmation(""); authentication.clearError(); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLocalError(""); setNotice("");
    if (mode === "reset") {
      if (await authentication.sendPasswordReset(email)) setNotice("If an account exists for this email, a password reset link has been sent.");
      return;
    }
    if (mode === "create") {
      if (password.length < 8) { setLocalError("Use a password with at least 8 characters."); return; }
      if (password !== confirmation) { setLocalError("The passwords do not match."); return; }
      if (await authentication.createEmailAccount(name, email, password)) setNotice("Account created. A verification email has been sent.");
      return;
    }
    await authentication.signInWithEmail(email, password);
  };

  const submitLabel = mode === "reset" ? "Send reset link" : mode === "create" ? "Create account" : "Sign in with email";
  return (
    <form className="email-auth-form" onSubmit={(event) => void submit(event)} aria-label={submitLabel}>
      {mode === "create" ? <label className="field"><span>Full name</span><input autoComplete="name" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></label> : null}
      <label className="field"><span>Email</span><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      {mode !== "reset" ? <label className="field"><span>Password</span><input type="password" autoComplete={mode === "create" ? "new-password" : "current-password"} required minLength={mode === "create" ? 8 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} /></label> : null}
      {mode === "create" ? <label className="field"><span>Confirm password</span><input type="password" autoComplete="new-password" required maxLength={128} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label> : null}
      <button className="primary-button" disabled={busy || !authentication.ready}>{authentication.busyProvider === "email" ? <><LoaderCircle className="spin" size={17} /> Please wait…</> : submitLabel}</button>
      {localError ? <p className="email-auth-message is-error" role="alert">{localError}</p> : null}
      {notice ? <p className="email-auth-message" role="status">{notice}</p> : null}
      <div className="email-auth-links">
        {mode !== "sign-in" ? <button type="button" onClick={() => switchMode("sign-in")}>Back to sign in</button> : <>
          <button type="button" onClick={() => switchMode("create")}>Create an account</button>
          <button type="button" onClick={() => switchMode("reset")}>Forgot password?</button>
        </>}
      </div>
    </form>
  );
}
