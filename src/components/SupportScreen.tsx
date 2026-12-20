import { useEffect, useRef, useState, type FormEvent } from "react";
import { SkillDoctorLogo } from "@/components/SkillDoctorLogo";
import type { User } from "@/lib/api";

/** The support inbox. Change this one line to use another address. */
const SUPPORT_EMAIL = "heythisispiyushkumar@gmail.com";

const TOPICS = [
  "Account or sign-in problem",
  "Test or question problem",
  "Certificate problem",
  "Website bug",
  "Feedback or idea",
  "Something else",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FAQ = [
  {
    q: "I passed a level, but I do not see my certificate.",
    a: "Sign in with the same account you used for the test, then open Certificate from the top menu. A pass counts when you did not open the solution on that question.",
  },
  {
    q: "I cannot sign in to my account.",
    a: "Check that the email and password are correct. If it still fails, write to us from the same email you used to sign up.",
  },
  {
    q: "The site is slow to open the first time.",
    a: "The site sleeps when nobody visits it. The first visit can take up to a minute to wake it up.",
  },
  {
    q: "A test looks stuck or wrong.",
    a: "Tell us the skill, the level, the problem title and what you tried. A screenshot of the error helps us fix it faster.",
  },
];

const FIELD =
  "w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[15px] text-white placeholder-white/35 outline-none transition-colors focus:border-orange-300/70 focus:ring-2 focus:ring-orange-300/25";

const LABEL = "mb-1.5 block text-sm font-medium text-white/80";

const BACK_BTN = "btn-ghost h-11 px-4 text-sm";

interface SupportScreenProps {
  user: User | null;
  onHome: () => void;
}

/**
 * Contact support page. The form opens the visitor's email app with the
 * message ready to send to the support inbox. No message is sent by the site.
 */
export function SupportScreen({ user, onHome }: SupportScreenProps) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState<"idle" | "done" | "fail">("idle");
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: { name?: string; email?: string; message?: string } = {};
    if (name.trim().length < 1) next.name = "Enter your name.";
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email, so we can reply.";
    if (message.trim().length < 10) next.message = "Write a little more (at least 10 characters).";
    setErrors(next);
    setOpened(false);
    if (Object.keys(next).length > 0) return;

    const subject = `Skill Doctor support: ${topic}`;
    const body = [
      `Topic: ${topic}`,
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      "",
      message.trim(),
      "",
      "— Sent from the Skill Doctor support page",
    ].join("\r\n");
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  const copyEmail = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        // Some browsers hold the clipboard request. Give up after a moment.
        ok = await Promise.race([
          navigator.clipboard.writeText(SUPPORT_EMAIL).then(() => true),
          new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 900)),
        ]);
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const area = document.createElement("textarea");
        area.value = SUPPORT_EMAIL;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    setCopied(ok ? "done" : "fail");
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied("idle"), 2200);
  };

  return (
    <div className="min-h-svh bg-[radial-gradient(110%_70%_at_70%_0%,#180c04_0%,#080503_40%,#000_100%)] text-white">
      <header className="wrap flex items-center justify-between gap-4 py-4">
        <button
          type="button"
          onClick={onHome}
          className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <SkillDoctorLogo className="h-10 w-10 shrink-0" />
          <span className="font-display text-lg font-semibold tracking-tight">Skill Doctor</span>
        </button>
        <button type="button" onClick={onHome} className={BACK_BTN}>
          Back to home
        </button>
      </header>

      <main className="wrap max-w-[1120px] pb-20 pt-6">
        <p className="text-[13px] font-medium uppercase tracking-[0.2em] text-orange-200/85">
          Contact support
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
          How can we help?
        </h1>
        <p className="mt-3 max-w-[58ch] text-base leading-7 text-white/70">
          Stuck on a test, cannot reach your certificate, or found a bug? Write to us and we will
          get back to you. Real people read every message.
        </p>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* ── Message form ── */}
          <section aria-labelledby="support-form-heading" className="frag rounded-2xl p-6 sm:p-8">
            <h2
              id="support-form-heading"
              className="font-display text-2xl font-medium leading-7"
            >
              Send us a message
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/60">
              Fill in the form and press Send. Your email app will open with the message ready to
              send to our support inbox.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="support-name" className={LABEL}>
                    Your name
                  </label>
                  <input
                    id="support-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={60}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Piyush Kumar"
                    className={`${FIELD} h-12`}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "support-name-error" : undefined}
                  />
                  {errors.name && (
                    <p id="support-name-error" className="mt-1.5 text-sm text-orange-300">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="support-email" className={LABEL}>
                    Your email
                  </label>
                  <input
                    id="support-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={`${FIELD} h-12`}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "support-email-error" : undefined}
                  />
                  {errors.email && (
                    <p id="support-email-error" className="mt-1.5 text-sm text-orange-300">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="support-topic" className={LABEL}>
                  What is this about?
                </label>
                <div className="relative">
                  <select
                    id="support-topic"
                    name="topic"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    className={`${FIELD} h-12 appearance-none bg-[#0e1621] pr-11 [&>option]:bg-[#0e1621] [&>option]:text-white`}
                  >
                    {TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m4 6 4 4 4-4" />
                  </svg>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <label htmlFor="support-message" className="text-sm font-medium text-white/80">
                    Message
                  </label>
                  <span className="text-xs text-white/45">{message.length} / 2000</span>
                </div>
                <textarea
                  id="support-message"
                  name="message"
                  rows={6}
                  maxLength={2000}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Tell us what happened. Add the skill and level if it is about a test."
                  className={`${FIELD} min-h-40 resize-y py-3 leading-6`}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "support-message-error" : undefined}
                />
                {errors.message && (
                  <p id="support-message-error" className="mt-1.5 text-sm text-orange-300">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="submit" className="btn-primary h-12 px-6 text-[15px]">
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 8 14 2 9 14 7 9 2 8Z" />
                  </svg>
                  Send message
                </button>
                <p className="text-xs leading-5 text-white/50">
                  Never send your password. We will never ask for it.
                </p>
              </div>

              <p aria-live="polite" className="min-h-5 text-sm leading-6 text-cyan-100/85">
                {opened
                  ? "Your email app should open now. If nothing happens, email us directly at " +
                    SUPPORT_EMAIL +
                    "."
                  : ""}
              </p>
            </form>
          </section>

          {/* ── Contact details and quick answers ── */}
          <div className="flex flex-col gap-6">
            <section aria-labelledby="support-email-heading" className="frag rounded-2xl p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-300/15 text-orange-200">
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                    <path d="m3.5 6 6.5 5 6.5-5" />
                  </svg>
                </span>
                <div>
                  <h2 id="support-email-heading" className="font-display text-xl font-medium">
                    Email us directly
                  </h2>
                  <p className="text-sm text-white/55">Prefer your own inbox? Write to us.</p>
                </div>
              </div>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-5 block break-all rounded-xl border border-white/10 bg-black/25 px-4 py-3 font-mono text-[13px] text-orange-100 underline-offset-4 transition-colors hover:border-orange-300/40 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
              >
                {SUPPORT_EMAIL}
              </a>

              <div className="mt-4 flex flex-wrap gap-3">
                <a href={`mailto:${SUPPORT_EMAIL}`} className="btn-primary h-11 px-5 text-sm">
                  Open email
                </a>
                <button type="button" onClick={copyEmail} className={BACK_BTN}>
                  {copied === "done" ? "Copied" : "Copy email"}
                </button>
              </div>
              <p aria-live="polite" className="mt-3 min-h-5 text-sm leading-6 text-white/60">
                {copied === "fail"
                  ? "Could not copy. Select the address above and copy it by hand."
                  : copied === "done"
                    ? "Email address copied."
                    : "We usually reply within 1 to 2 working days."}
              </p>
            </section>

            <section aria-labelledby="support-faq-heading" className="frag rounded-2xl p-6 sm:p-7">
              <h2 id="support-faq-heading" className="font-display text-xl font-medium">
                Quick answers
              </h2>
              <p className="mt-1 text-sm text-white/55">Check here first. It may save you a wait.</p>
              <div className="mt-4 divide-y divide-white/10 border-t border-white/10">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium leading-6 text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <svg
                        aria-hidden
                        viewBox="0 0 16 16"
                        className="h-4 w-4 shrink-0 text-white/50 transition-transform group-open:rotate-45"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      >
                        <path d="M8 3v10M3 8h10" />
                      </svg>
                    </summary>
                    <p className="mt-2 text-sm leading-6 text-white/65">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>
        </div>

        <p className="mt-8 max-w-[70ch] text-sm leading-6 text-white/50">
          Skill Doctor is a practice platform. We can help with accounts, tests and certificates,
          but we cannot recover deleted work or verify a practice certificate.
        </p>
      </main>
    </div>
  );
}
