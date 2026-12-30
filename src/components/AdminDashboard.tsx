"use client";

import * as React from "react";
import {
  BarChart3,
  KeyRound,
  LogOut,
  MailCheck,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";

interface VisitRow {
  id: string;
  path: string;
  referrerHost: string;
  utmSource: string | null;
  deviceType: string;
  country: string;
  region: string | null;
  city: string | null;
  createdAt: string | null;
}

interface SurveyRow {
  id: string;
  role: string;
  source: string;
  path: string;
  country: string;
  region: string | null;
  city: string | null;
  createdAt: string | null;
}

interface ChatRow {
  id: string;
  turnCount: number;
  updatedAt: string | null;
  turns: Array<{ userMessage: string; assistantMessage: string }>;
}

interface StatsPayload {
  authenticated: boolean;
  totalVisits: number;
  surveyResponses: number;
  byCountry: Record<string, number>;
  byReferrer: Record<string, number>;
  byDevice: Record<string, number>;
  byRole: Record<string, number>;
  byHeardFrom: Record<string, number>;
  recentVisits: VisitRow[];
  recentSurveys: SurveyRow[];
  recentChats: ChatRow[];
}

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function formatLocation(city: string | null, region: string | null, country: string): string {
  return [city, region, country].filter((v) => v && v !== "Unknown").join(", ") || "Unknown";
}

function BreakdownCard({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data)
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const max = entries[0]?.[1] ?? 1;

  return (
    <div className="m3-card space-y-3 rounded-3xl p-5">
      <h3
        className="font-mono text-[11px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--emerald)" }}
      >
        {title}
      </h3>
      {entries.length === 0 ? (
        <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
          No data recorded yet.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {entries.map(([key, val]) => (
            <li key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-medium">{key.replace(/_/g, " ")}</span>
                <span className="font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  {val}
                </span>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--surface-high)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(8, Math.round((val / max) * 100))}%`,
                    backgroundColor: "var(--emerald)",
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdminDashboard() {
  const [authStep, setAuthStep] = React.useState<"checking" | "passcode" | "otp" | "authed">(
    "checking",
  );
  const [passcode, setPasscode] = React.useState("");
  const [challengeId, setChallengeId] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const [stats, setStats] = React.useState<StatsPayload | null>(null);
  const [statsError, setStatsError] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<"visits" | "surveys" | "chats">("visits");
  const [digestStatus, setDigestStatus] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async (fromVerify = false) => {
    setStatsError(null);
    try {
      const res = await fetch("/api/admin/stats", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.status === 401) {
        setStats(null);
        setAuthStep("passcode");
        if (fromVerify) {
          setAuthError("Session cookie was not accepted by the server. Please refresh and try again.");
        }
        return;
      }
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        const detail = errBody.error || `Could not load analytics (HTTP ${res.status}).`;
        // Keep the user in the authenticated view on 5xx errors instead of bouncing back to passcode
        setAuthStep("authed");
        setStatsError(detail);
        return;
      }
      const data = (await res.json()) as StatsPayload;
      setStats(data);
      setAuthStep("authed");
    } catch {
      if (fromVerify) {
        setAuthStep("authed");
        setStatsError("Network error loading analytics. Click Refresh to try again.");
      } else {
        setAuthStep("passcode");
      }
    }
  }, []);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { challengeId?: string; error?: string };
      if (!res.ok || !data.challengeId) {
        setAuthError(data.error || "Invalid passcode.");
        return;
      }
      setChallengeId(data.challengeId);
      setPasscode("");
      setAuthStep("otp");
    } catch {
      setAuthError("Network error requesting 2FA code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ challengeId, code: otpCode }),
      });
      const data = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error || "Invalid verification code.");
        return;
      }
      setOtpCode("");
      setChallengeId("");
      await loadStats(true);
    } catch {
      setAuthError("Network error verifying 2FA code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setStats(null);
    setAuthStep("passcode");
  }

  async function handleSendDigest() {
    setDigestStatus("Sending...");
    try {
      const res = await fetch("/api/admin/digest", { method: "POST" });
      const data = (await res.json()) as { sent?: boolean; visits24h?: number };
      if (res.ok && data.sent) {
        setDigestStatus(`Digest sent to Discord (${data.visits24h ?? 0} visits in 24h)`);
      } else {
        setDigestStatus("Failed to send digest.");
      }
    } catch {
      setDigestStatus("Network error sending digest.");
    }
  }

  if (authStep === "checking") {
    return (
      <div className="mx-auto max-w-md py-24 text-center font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
        Checking secure session…
      </div>
    );
  }

  if (authStep !== "authed") {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <div className="m3-card space-y-5 rounded-3xl p-7">
          <div className="space-y-1.5">
            <div
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--emerald)" }}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Author Console · 2FA Protected
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {authStep === "passcode" ? "Sign in to Analytics" : "Enter 6-Digit Email Code"}
            </h1>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {authStep === "passcode"
                ? "Step 1 of 2: Enter your admin passcode to receive a one-time code via email."
                : "Step 2 of 2: Check your inbox (rajputdhruv07@gmail.com) for your 5-minute code."}
            </p>
          </div>

          {authStep === "passcode" ? (
            <form onSubmit={handleRequestOtp} className="space-y-3">
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--ink-muted)" }}
                  aria-hidden="true"
                />
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Admin passcode"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-2xl py-2.5 pr-4 pl-10 text-sm outline-none focus:ring-2 focus:ring-accent/60"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    color: "var(--ink)",
                    border: "1px solid var(--line)",
                  }}
                />
              </div>
              {authError && <p className="text-xs text-amber-500">{authError}</p>}
              <button
                type="submit"
                disabled={busy || !passcode}
                className="m3-ease w-full rounded-full py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }}
              >
                {busy ? "Sending 2FA code…" : "Continue & Send Email Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <div className="relative">
                <MailCheck
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--ink-muted)" }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  required
                  className="w-full rounded-2xl py-2.5 pr-4 pl-10 font-mono text-base tracking-[0.35em] outline-none focus:ring-2 focus:ring-accent/60"
                  style={{
                    backgroundColor: "var(--surface-high)",
                    color: "var(--ink)",
                    border: "1px solid var(--line)",
                  }}
                />
              </div>
              {authError && <p className="text-xs text-amber-500">{authError}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthStep("passcode");
                    setAuthError(null);
                  }}
                  className="liquid-glass rounded-full px-4 py-2.5 text-xs font-medium"
                  style={{ color: "var(--ink)" }}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={busy || otpCode.length !== 6}
                  className="m3-ease flex-1 rounded-full py-2.5 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }}
                >
                  {busy ? "Verifying…" : "Verify & Unlock Dashboard"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const topReferrer = Object.entries(stats?.byReferrer ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0];

  return (
    <div className="guide-frame mx-auto max-w-7xl space-y-6 px-5 pt-10 pb-16 sm:px-6">
      <header className="m3-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="space-y-1">
          <div
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Private Author Analytics
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">dhruvrajput.dev</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSendDigest()}
            className="m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold hover:opacity-90"
            style={{ backgroundColor: "var(--emerald)", color: "var(--on-emerald)" }}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send Digest to Discord
          </button>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
            style={{ color: "var(--ink)" }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
            style={{ color: "var(--ink-muted)" }}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </header>

      {digestStatus && (
        <div className="liquid-glass rounded-2xl px-4 py-2 font-mono text-xs" style={{ color: "var(--emerald)" }}>
          {digestStatus}
        </div>
      )}

      {statsError && (
        <div className="m3-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs text-amber-500">
          <span>{statsError}</span>
          <button
            type="button"
            onClick={() => void loadStats(true)}
            className="liquid-glass rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
            style={{ color: "var(--ink)" }}
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="m3-card rounded-3xl p-5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
            <Users className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
            Total Visits
          </div>
          <div className="mt-2 text-3xl font-bold">{(stats?.totalVisits ?? 0).toLocaleString()}</div>
        </div>
        <div className="m3-card rounded-3xl p-5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
            <BarChart3 className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
            Survey Check-Ins
          </div>
          <div className="mt-2 text-3xl font-bold">{(stats?.surveyResponses ?? 0).toLocaleString()}</div>
        </div>
        <div className="m3-card rounded-3xl p-5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
            <MessageSquare className="h-3.5 w-3.5" style={{ color: "var(--emerald)" }} aria-hidden="true" />
            Recent Twin Chats
          </div>
          <div className="mt-2 text-3xl font-bold">{stats?.recentChats.length ?? 0}</div>
        </div>
        <div className="m3-card rounded-3xl p-5">
          <div className="font-mono text-[11px] uppercase" style={{ color: "var(--ink-muted)" }}>
            Top Source
          </div>
          <div className="mt-2 truncate text-2xl font-bold" style={{ color: "var(--emerald)" }}>
            {topReferrer ? topReferrer.replace(/_/g, " ") : "—"}
          </div>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <BreakdownCard title="By Country" data={stats?.byCountry ?? {}} />
        <BreakdownCard title="By Referrer / UTM" data={stats?.byReferrer ?? {}} />
        <BreakdownCard title="By Visitor Role" data={stats?.byRole ?? {}} />
        <BreakdownCard title="By Device" data={stats?.byDevice ?? {}} />
      </div>

      {/* Recent Logs Tabs */}
      <section className="m3-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          {(["visits", "surveys", "chats"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="m3-ease rounded-full px-3.5 py-1.5 font-mono text-xs font-medium capitalize"
              style={
                tab === t
                  ? { backgroundColor: "var(--emerald-container)", color: "var(--on-emerald-container)" }
                  : { backgroundColor: "var(--surface-high)", color: "var(--ink-muted)" }
              }
            >
              {t === "visits"
                ? `Visits (${stats?.recentVisits.length ?? 0})`
                : t === "surveys"
                  ? `Surveys (${stats?.recentSurveys.length ?? 0})`
                  : `Twin Chats (${stats?.recentChats.length ?? 0})`}
            </button>
          ))}
        </div>

        {tab === "visits" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Location</th>
                  <th className="py-2 pr-4">Source / UTM</th>
                  <th className="py-2 pr-4">Page</th>
                  <th className="py-2">Device</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recentVisits ?? []).map((v) => (
                  <tr key={v.id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                    <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      {formatWhen(v.createdAt)}
                    </td>
                    <td className="py-2.5 pr-4">{formatLocation(v.city, v.region, v.country)}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px]" style={{ color: "var(--emerald)" }}>
                      {v.utmSource || v.referrerHost}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px]">{v.path}</td>
                    <td className="py-2.5 capitalize" style={{ color: "var(--ink-muted)" }}>
                      {v.deviceType}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "surveys" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="font-mono text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Heard From</th>
                  <th className="py-2 pr-4">Location</th>
                  <th className="py-2">Page</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recentSurveys ?? []).map((s) => (
                  <tr key={s.id} style={{ borderTop: "1px solid var(--grid-line)" }}>
                    <td className="whitespace-nowrap py-2.5 pr-4 font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      {formatWhen(s.createdAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold" style={{ color: "var(--emerald)" }}>
                      {s.role}
                    </td>
                    <td className="py-2.5 pr-4">{s.source}</td>
                    <td className="py-2.5 pr-4">{formatLocation(s.city, s.region, s.country)}</td>
                    <td className="py-2.5 font-mono text-[11px]">{s.path}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "chats" && (
          <div className="space-y-3">
            {(stats?.recentChats ?? []).map((c) => (
              <div
                key={c.id}
                className="space-y-2 rounded-2xl p-4"
                style={{ backgroundColor: "var(--surface-high)", border: "1px solid var(--grid-line)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]" style={{ color: "var(--ink-muted)" }}>
                  <span>{c.id}</span>
                  <span>
                    {c.turnCount} turns · {formatWhen(c.updatedAt)}
                  </span>
                </div>
                {c.turns.map((t, i) => (
                  <div
                    key={i}
                    className="space-y-1.5 border-t pt-2.5 text-xs"
                    style={{ borderColor: "var(--grid-line)" }}
                  >
                    <p className="whitespace-pre-wrap font-semibold" style={{ color: "var(--emerald)" }}>
                      Q{i + 1}: {t.userMessage}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed" style={{ color: "var(--ink)" }}>
                      {t.assistantMessage}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
