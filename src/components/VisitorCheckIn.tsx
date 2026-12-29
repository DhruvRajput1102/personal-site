"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Sparkles, X } from "lucide-react";

const CHECKIN_STORAGE_KEY = "dhruv_visitor_checkin_v1";
const VISITOR_CONTEXT_KEY = "dhruv_visitor_context_v1";

const ROLE_OPTIONS = [
  "Recruiter",
  "Hiring Manager",
  "Engineer / Analyst",
  "Just Exploring",
] as const;

const SOURCE_OPTIONS = [
  "LinkedIn",
  "Resume / Job App",
  "GitHub",
  "Search / Friend",
] as const;

type VisitorRole = (typeof ROLE_OPTIONS)[number];
type VisitorSource = (typeof SOURCE_OPTIONS)[number];

export function VisitorCheckIn() {
  const pathname = usePathname();
  const [visible, setVisible] = React.useState(false);
  const [step, setStep] = React.useState<"role" | "source" | "done">("role");
  const [selectedRole, setSelectedRole] = React.useState<VisitorRole | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    try {
      const done = localStorage.getItem(CHECKIN_STORAGE_KEY);
      if (done) return;
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 6500);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(CHECKIN_STORAGE_KEY, "dismissed");
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectRole = (role: VisitorRole) => {
    setSelectedRole(role);
    setStep("source");
    try {
      sessionStorage.setItem(VISITOR_CONTEXT_KEY, JSON.stringify({ role }));
    } catch {
      // ignore
    }
  };

  const handleSelectSource = async (source: VisitorSource) => {
    if (!selectedRole || submitting) return;
    setSubmitting(true);
    setStep("done");

    try {
      localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify({ role: selectedRole, source }));
      sessionStorage.setItem(VISITOR_CONTEXT_KEY, JSON.stringify({ role: selectedRole, source }));
    } catch {
      // ignore
    }

    try {
      await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: selectedRole,
          source,
          path: pathname || "/",
          referrer: typeof document !== "undefined" ? document.referrer : "",
        }),
      });
    } catch {
      // fail silently so UX stays smooth
    } finally {
      setSubmitting(false);
    }

    const dismissDelay =
      selectedRole === "Recruiter" || selectedRole === "Hiring Manager" ? 4200 : 2400;
    window.setTimeout(() => {
      setVisible(false);
    }, dismissDelay);
  };

  if (!visible) return null;

  const isHiring = selectedRole === "Recruiter" || selectedRole === "Hiring Manager";

  return (
    <aside
      aria-label="Quick visitor check-in"
      className="liquid-glass m3-ease fixed right-4 bottom-4 z-30 w-[calc(100vw-2rem)] max-w-[320px] rounded-3xl p-4 shadow-2xl sm:right-6 sm:bottom-6"
      style={{
        backgroundColor: "color-mix(in srgb, var(--surface-container) 90%, transparent)",
        borderColor: "color-mix(in srgb, var(--emerald) 30%, transparent)",
      }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--emerald)" }}
        >
          <span
            className="h-1.5 w-1.5 animate-pulse rounded-full"
            style={{ backgroundColor: "var(--emerald)" }}
            aria-hidden="true"
          />
          {step === "done" ? "Thanks for sharing" : "Quick Hello · 2 Taps"}
        </span>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss visitor check-in"
          className="rounded-full p-1 transition-opacity hover:opacity-75"
          style={{ color: "var(--ink-muted)" }}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {step === "role" && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold leading-snug" style={{ color: "var(--ink)" }}>
            Welcome! What brings you to dhruvrajput.dev?
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {ROLE_OPTIONS.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleSelectRole(role)}
                className="m3-ease rounded-xl px-2.5 py-2 text-left text-[11px] font-medium hover:border-accent/60"
                style={{
                  backgroundColor: "var(--surface-high)",
                  color: "var(--ink)",
                  border: "1px solid var(--line)",
                }}
              >
                {role}
              </button>
            ))}
          </div>
          <p className="font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
            Anonymous · helps tailor AI Twin &amp; site stats
          </p>
        </div>
      )}

      {step === "source" && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold leading-snug" style={{ color: "var(--ink)" }}>
            Nice! How did you find this site?
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {SOURCE_OPTIONS.map((source) => (
              <button
                key={source}
                type="button"
                disabled={submitting}
                onClick={() => void handleSelectSource(source)}
                className="m3-ease rounded-xl px-2.5 py-2 text-left text-[11px] font-medium hover:border-accent/60 disabled:opacity-50"
                style={{
                  backgroundColor: "var(--surface-high)",
                  color: "var(--ink)",
                  border: "1px solid var(--line)",
                }}
              >
                {source}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--ink)" }}>
            <span
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--emerald-container)",
                color: "var(--on-emerald-container)",
              }}
            >
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>Appreciate it — enjoy exploring!</span>
          </div>
          {isHiring && pathname !== "/chat" && (
            <Link
              href="/chat"
              onClick={() => setVisible(false)}
              className="m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold hover:opacity-90"
              style={{
                backgroundColor: "var(--emerald)",
                color: "var(--on-emerald)",
              }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Ask my AI Twin about roles &amp; impact →
            </Link>
          )}
        </div>
      )}
    </aside>
  );
}
