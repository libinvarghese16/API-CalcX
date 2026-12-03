import { useCallback, useEffect, useState } from "react";
import type { AuthenticationProvider, AuthenticationUser } from "./auth-model.ts";
import { describeAuthenticationError } from "./auth-model.ts";
import { authenticationConfiguration } from "./auth-config.ts";

export interface AuthenticationSession {
  configured: boolean;
  ready: boolean;
  busyProvider: AuthenticationProvider | "email" | "sign-out" | null;
  error: string | null;
  user: AuthenticationUser | null;
  signIn: (provider: AuthenticationProvider) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  createEmailAccount: (name: string, email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerification: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
  /** Saves a new display name; returns an error message, or null on success. */
  updateDisplayName: (name: string) => Promise<string | null>;
  /** Deletes this account online and on this device; returns an error message, or null on success. */
  deleteAccount: () => Promise<string | null>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export function useAuthenticationSession(): AuthenticationSession {
  const [ready, setReady] = useState(!authenticationConfiguration.configured);
  const [busyProvider, setBusyProvider] = useState<AuthenticationSession["busyProvider"]>(null);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthenticationUser | null>(null);

  useEffect(() => {
    if (!authenticationConfiguration.configured) return undefined;

    let active = true;
    let removeListener: (() => Promise<void>) | undefined;

    void import("./auth-service.ts")
      .then(async ({ initializeAuthentication, observeAuthenticationState }) => {
        const initialUser = await initializeAuthentication();
        if (!active) return;
        setUser(initialUser);
        setReady(true);
        const listener = await observeAuthenticationState((nextUser) => {
          if (!active) return;
          setUser(nextUser);
          setBusyProvider(null);
          setError(null);
        });
        removeListener = listener.remove;
      })
      .catch((initializationError: unknown) => {
        if (!active) return;
        setReady(true);
        setError(describeAuthenticationError(initializationError));
      });

    return () => {
      active = false;
      if (removeListener) void removeListener();
    };
  }, []);

  const signIn = useCallback(async (provider: AuthenticationProvider) => {
    setError(null);
    if (!authenticationConfiguration.configured) {
      setError("Connect the Firebase project settings before using Google or Apple sign-in in this build.");
      return;
    }

    setBusyProvider(provider);
    try {
      const { signInWithAuthenticationProvider } = await import("./auth-service.ts");
      const signedInUser = await signInWithAuthenticationProvider(provider);
      if (signedInUser) setUser(signedInUser);
    } catch (signInError: unknown) {
      setError(describeAuthenticationError(signInError));
    } finally {
      setBusyProvider(null);
    }
  }, []);

  const runEmailAction = useCallback(async (action: () => Promise<AuthenticationUser | null | void>): Promise<boolean> => {
    setError(null);
    if (!authenticationConfiguration.configured) {
      setError("Connect the Firebase project settings before using email sign-in in this build.");
      return false;
    }
    setBusyProvider("email");
    try {
      const result = await action();
      if (result) setUser(result);
      return true;
    } catch (emailError: unknown) {
      setError(describeAuthenticationError(emailError));
      return false;
    } finally {
      setBusyProvider(null);
    }
  }, []);

  const signInWithEmail = useCallback((email: string, password: string) => runEmailAction(async () => {
    const { signInWithEmailPassword } = await import("./auth-service.ts");
    return signInWithEmailPassword(email, password);
  }), [runEmailAction]);

  const createEmailAccount = useCallback((name: string, email: string, password: string) => runEmailAction(async () => {
    const { createEmailPasswordAccount } = await import("./auth-service.ts");
    return createEmailPasswordAccount(name, email, password);
  }), [runEmailAction]);

  const sendPasswordReset = useCallback((email: string) => runEmailAction(async () => {
    const service = await import("./auth-service.ts");
    await service.sendPasswordReset(email);
  }), [runEmailAction]);

  const resendVerification = useCallback(() => runEmailAction(async () => {
    const { resendEmailVerification } = await import("./auth-service.ts");
    await resendEmailVerification();
  }), [runEmailAction]);

  const refreshUser = useCallback(async () => {
    try {
      const { reloadAuthenticatedUser } = await import("./auth-service.ts");
      const refreshed = await reloadAuthenticatedUser();
      if (refreshed) setUser(refreshed);
    } catch { /* keep the current session details */ }
  }, []);

  const updateDisplayName = useCallback(async (value: string): Promise<string | null> => {
    const { normalizeDisplayName } = await import("./profile.ts");
    const name = normalizeDisplayName(value);
    if (!name) return "Use a name of 1 to 80 characters.";
    try {
      const { updateAuthenticatedDisplayName } = await import("./auth-service.ts");
      const updated = await updateAuthenticatedDisplayName(name);
      if (updated) setUser(updated);
      return null;
    } catch (nameError: unknown) {
      return describeAuthenticationError(nameError);
    }
  }, []);

  const deleteAccount = useCallback(async (): Promise<string | null> => {
    const uid = user?.uid;
    if (!uid) return "Sign in first.";
    setBusyProvider("sign-out");
    try {
      const { adminRequest } = await import("./admin-api.ts");
      await adminRequest("delete-self", { confirm: "DELETE" });
      const { clearAccountLocalData } = await import("../local-data/account-storage.ts");
      clearAccountLocalData(window.localStorage, uid);
      try {
        const { signOutAuthenticatedUser } = await import("./auth-service.ts");
        await signOutAuthenticatedUser();
      } catch { /* the account no longer exists; the local session is cleared below */ }
      setUser(null);
      return null;
    } catch (deleteError: unknown) {
      return deleteError instanceof Error ? deleteError.message : "The account could not be deleted.";
    } finally {
      setBusyProvider(null);
    }
  }, [user?.uid]);

  const signOut = useCallback(async () => {
    setBusyProvider("sign-out");
    setError(null);
    try {
      const { signOutAuthenticatedUser } = await import("./auth-service.ts");
      const { lockOwnerPinSessions } = await import("./admin-api.ts");
      await lockOwnerPinSessions();
      await signOutAuthenticatedUser();
      setUser(null);
    } catch (signOutError: unknown) {
      setError(describeAuthenticationError(signOutError));
    } finally {
      setBusyProvider(null);
    }
  }, []);

  return {
    configured: authenticationConfiguration.configured,
    ready,
    busyProvider,
    error,
    user,
    signIn,
    signInWithEmail,
    createEmailAccount,
    sendPasswordReset,
    resendVerification,
    refreshUser,
    updateDisplayName,
    deleteAccount,
    signOut,
    clearError: () => setError(null),
  };
}
