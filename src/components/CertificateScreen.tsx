import { useEffect, useState } from "react";
import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import { CertificateView, certificateIdFor } from "@/components/CertificateView";
import { api, type CertificateEntry, type User } from "@/lib/api";

interface CertificateScreenProps {
  user: User | null;
  onSignIn: () => void;
  onHome: () => void;
  onBack: () => void;
}

const GHOST_BTN = "btn-ghost h-11 px-4 text-sm";

/**
 * The learner's practice certificate. The server returns the best clean passed
 * level for each skill. The certificate is built from those results each time
 * it opens, and it is always marked as practice and unverified.
 */
export function CertificateScreen({ user, onSignIn, onHome, onBack }: CertificateScreenProps) {
  const [entries, setEntries] = useState<CertificateEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setEntries(null);
      return;
    }
    let cancelled = false;
    setError("");
    api
      .certificate()
      .then((data) => {
        if (!cancelled) setEntries(data.entries);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load your certificate.");
        setEntries([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const hasCertificate = Boolean(user && entries && entries.length > 0);

  return (
    <div className="print-root min-h-svh bg-[radial-gradient(110%_70%_at_70%_0%,#180c04_0%,#080503_40%,#000_100%)] text-white">
      <header className="no-print wrap flex items-center justify-between gap-4 py-4">
        <button
          type="button"
          onClick={onHome}
          className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <SkillDoctorLogo className="h-10 w-10 shrink-0" />
          <span className="font-display text-lg font-semibold tracking-tight">Skill Doctor</span>
        </button>
        <button type="button" onClick={onBack} className={GHOST_BTN}>
          Back
        </button>
      </header>

      <main
        className={`wrap pb-20 pt-4 ${hasCertificate ? "max-w-[1120px]" : "max-w-[760px]"}`}
      >
        <div className="no-print">
          <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
            Your certificate
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
            Proof of what you can do.
          </h1>
          <p className="mt-3 max-w-[56ch] text-base leading-7 text-white/70">
            Your best clean pass in each skill goes on your certificate. A clean pass means you did
            not open the solution on that question.
          </p>
        </div>

        {!user ? (
          <div className="frag mt-8 rounded-2xl p-6">
            <h2 className="font-display text-2xl font-medium leading-7">Sign in to see yours</h2>
            <p className="mt-2 max-w-[52ch] text-base leading-6 text-white/65">
              Your certificate is tied to your account. Sign in or create an account to view it.
            </p>
            <button type="button" onClick={onSignIn} className="btn-primary mt-5 h-11 px-5 text-sm">
              Sign in or create account
            </button>
          </div>
        ) : entries === null ? (
          <p className="mt-8 text-sm leading-6 text-white/60">Loading your certificate…</p>
        ) : entries.length === 0 ? (
          <div className="frag mt-8 rounded-2xl p-6">
            <h2 className="font-display text-2xl font-medium leading-7">
              Your certificate is waiting
            </h2>
            <p className="mt-2 max-w-[52ch] text-base leading-6 text-white/65">
              {error
                ? error
                : "No levels passed yet. Pass any level with a clean test and your certificate will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8">
              <CertificateView
                name={user.name}
                entries={entries}
                certificateId={certificateIdFor(user.id, entries)}
              />
            </div>
            <div className="no-print mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary h-11 px-5 text-sm"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 2v7M5 6.2 8 9.2l3-3M3 11.5v1.7h10v-1.7" />
                </svg>
                Print or save as PDF
              </button>
              <button type="button" onClick={onBack} className={GHOST_BTN}>
                Back
              </button>
            </div>
          </>
        )}

        <p className="no-print mt-5 max-w-[70ch] text-sm leading-6 text-white/55">
          This is a practice certificate. Version 1 runs in the browser only, so the certificate is
          for practice and is not proof of skill.
        </p>
      </main>
    </div>
  );
}
