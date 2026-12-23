"use client";

import * as React from "react";
import { Briefcase, Dumbbell, Home, Sparkles, Terminal } from "lucide-react";
import type { LiveStatusData, LiveStatusKey } from "@/lib/live-status";

function StatusIcon({ status }: { status: LiveStatusKey }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  const style = { color: "var(--emerald)" };
  if (status === "gym") return <Dumbbell className={cls} style={style} aria-hidden="true" />;
  if (status === "work") return <Briefcase className={cls} style={style} aria-hidden="true" />;
  if (status === "home") return <Home className={cls} style={style} aria-hidden="true" />;
  if (status === "custom") return <Sparkles className={cls} style={style} aria-hidden="true" />;
  return <Terminal className={cls} style={style} aria-hidden="true" />;
}

export function LiveStatusPill({
  location,
  variant = "pill",
}: {
  location?: string;
  variant?: "pill" | "card";
}) {
  const [data, setData] = React.useState<LiveStatusData | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: LiveStatusData | null) => {
        if (!cancelled && json && json.label) {
          setData(json);
        }
      })
      .catch(() => {
        // fallback cleanly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const statusKey: LiveStatusKey = data?.status ?? "building";
  const label = data?.label ?? "Billing, Data & Practical AI";
  const note = data?.note ?? null;
  const city = location ? location.replace(", Canada", "") : "Toronto, ON";

  if (variant === "card") {
    return (
      <div className="m3-card space-y-3 rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            <span
              className="h-2 w-2 animate-pulse rounded-full"
              style={{ backgroundColor: "var(--emerald)" }}
              aria-hidden="true"
            />
            Live Status
          </span>
          <StatusIcon status={statusKey} />
        </div>
        <div className="text-sm font-semibold">{label}</div>
        {note ? (
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            &ldquo;{note}&rdquo;
          </p>
        ) : (
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Synced from {city}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      title={note ?? `${label} · ${city}`}
      className="liquid-glass inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1 font-mono text-[11px]"
      style={{ color: "var(--ink-muted)" }}
    >
      <span
        className="h-2 w-2 shrink-0 animate-pulse rounded-full"
        style={{ backgroundColor: "var(--emerald)" }}
        aria-hidden="true"
      />
      <StatusIcon status={statusKey} />
      <span className="truncate">
        {city} · {label}
      </span>
    </div>
  );
}
