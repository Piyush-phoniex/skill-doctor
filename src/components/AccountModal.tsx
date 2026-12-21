import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type User } from "@/lib/api";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  onAuth: (user: User) => void;
}

const FIELD =
  "mt-1.5 block h-11 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 text-[15px] text-white outline-none transition placeholder:text-white/35 focus:border-orange-300/70 focus:ring-2 focus:ring-orange-300/25";

const GIS_SRC = "https://accounts.google.com/gsi/client";

interface GoogleIdentity {
  initialize: (config: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

function googleIdentity(): GoogleIdentity | undefined {
  const g = (window as unknown as { google?: { accounts?: { id?: GoogleIdentity } } }).google;
  return g?.accounts?.id;
}

let googleScript: Promise<void> | null = null;
function loadGoogleScript(): Promise<void> {
  if (googleIdentity()) return Promise.resolve();
  if (!googleScript) {
    googleScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        googleScript = null;
        reject(new Error("Could not load Google sign in. Check your internet and try again."));
      };
      document.head.appendChild(script);
    });
  }
  return googleScript;
}

/** Sign in or create an account. A small dialog over the page. */
export function AccountModal({ open, onClose, onAuth }: AccountModalProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [googleNote, setGoogleNote] = useState("");
  const firstField = useRef<HTMLInputElement>(null);
  const googleButton = useRef<HTMLDivElement>(null);

  // Keep the latest callbacks in refs. The parent makes new functions on each
  // render, and the effects below must not re-run when the page behind changes.
  const onCloseRef = useRef(onClose);
  const onAuthRef = useRef(onAuth);
  const closeRef = useRef<() => void>(() => {});

  const close = () => {
    setError("");
    setPassword("");
    onClose();
  };
  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    setError("");
    setPassword("");
  };

  // Escape closes the dialog. This runs only when the dialog opens or closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Move the cursor to the first field only when the dialog opens or the mode changes.
  useEffect(() => {
    if (open) firstField.current?.focus();
  }, [open, mode]);

  // Ask the server if Google sign in is set up.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    api
      .googleConfig()
      .then((result) => {
        if (alive) setGoogleClientId(result.clientId || null);
      })
      .catch(() => {
        if (alive) setGoogleClientId(null);
      });
    return () => {
      alive = false;
    };
  }, [open]);

  const googleSignIn = async (credential: string) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api.loginWithGoogle(credential);
      onAuthRef.current(result.user);
      onCloseRef.current();
      setError("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign in did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const googleSignInRef = useRef(googleSignIn);

  // Update refs after render so the callbacks above always see the latest values.
  useEffect(() => {
    onCloseRef.current = onClose;
    onAuthRef.current = onAuth;
    closeRef.current = close;
    googleSignInRef.current = googleSignIn;
  });

  // Show the Google button when the dialog is open and the server has a client ID.
  useEffect(() => {
    if (!open || !googleClientId) return;
    const mount = googleButton.current;
    if (!mount) return;
    let cancelled = false;
    setGoogleNote("");
    loadGoogleScript()
      .then(() => {
        const id = googleIdentity();
        if (cancelled || !id || !mount) return;
        id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (response?.credential) googleSignInRef.current(response.credential);
          },
        });
        mount.innerHTML = "";
        const width = Math.min(352, Math.max(200, mount.clientWidth || 320));
        id.renderButton(mount, {
          theme: "filled_black",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width,
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setGoogleNote(err instanceof Error ? err.message : "Could not load Google sign in.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, googleClientId, mode]);

  if (!open) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result =
        mode === "signup" ? await api.signup(name, email, password) : await api.login(email, password);
      onAuthRef.current(result.user);
      onCloseRef.current();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-heading"
        className="frag max-h-[calc(100vh-2rem)] w-full max-w-[400px] overflow-y-auto rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="account-heading" className="font-display text-2xl font-medium leading-7 text-white">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm leading-5 text-white/60">
              {mode === "signup"
                ? "Save your results and get your certificate."
                : "Sign in to see and save your results."}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/12 text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>

        {googleClientId ? (
          <div className="mt-5">
            <div ref={googleButton} className="flex min-h-11 w-full justify-center overflow-hidden rounded-full" />
            {googleNote ? (
              <p className="mt-2 text-center text-xs leading-4 text-rose-200">{googleNote}</p>
            ) : null}
            <div className="mt-4 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-white/10" />
              <span className="text-xs font-medium uppercase tracking-wide text-white/45">or use email</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>
          </div>
        ) : null}

        <form onSubmit={submit} className={googleClientId ? "mt-4" : "mt-5"}>
          {mode === "signup" ? (
            <>
              <label htmlFor="account-name" className="block text-[13px] font-medium text-white/70">
                Name
              </label>
              <input
                ref={firstField}
                id="account-name"
                type="text"
                autoComplete="name"
                required
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className={FIELD}
              />
            </>
          ) : null}

          <label
            htmlFor="account-email"
            className={mode === "signup" ? "mt-4 block text-[13px] font-medium text-white/70" : "block text-[13px] font-medium text-white/70"}
          >
            Email
          </label>
          <input
            ref={mode === "login" ? firstField : undefined}
            id="account-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={FIELD}
          />

          <label htmlFor="account-password" className="mt-4 block text-[13px] font-medium text-white/70">
            Password
          </label>
          <input
            id="account-password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={200}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            className={FIELD}
          />

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-rose-300/25 bg-rose-400/10 px-3.5 py-2.5 text-sm leading-5 text-rose-100">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary mt-5 h-12 w-full px-5 text-[15px] disabled:cursor-wait disabled:opacity-70"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm leading-5 text-white/60">
          {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(mode === "signup" ? "login" : "signup")}
            className="rounded font-medium text-orange-200 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            {mode === "signup" ? "Sign in" : "Create an account"}
          </button>
        </p>
      </div>
    </div>
  );
}
