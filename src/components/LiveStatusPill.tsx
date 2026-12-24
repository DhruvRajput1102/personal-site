"use client";

import * as React from "react";
import { Briefcase, Dumbbell, Home, Sparkles, Terminal } from "lucide-react";
import type { LiveStatusData, LiveStatusKey } from "@/lib/live-status";

const STATUS_CACHE_KEY = "dhruv_live_status_v1";
const POLL_INTERVAL_MS = 15000;

let memoryCachedStatus: LiveStatusData | null = null;

function StatusIcon({ status }: { status: LiveStatusKey }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  const style = { color: "var(--emerald)" };
  if (status === "gym") return <Dumbbell className={cls} style={style} aria-hidden="true" />;
  if (status === "work") return <Briefcase className={cls} style={style} aria-hidden="true" />;
  if (status === "home") return <Home className={cls} style={style} aria-hidden="true" />;
  if (status === "custom") return <Sparkles className={cls} style={style} aria-hidden="true" />;
  return <Terminal className={cls} style={style} aria-hidden="true" />;
}

function formatRelativeTime(iso: string | null): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function LiveStatusPill({
  location,
  variant = "pill",
}: {
  location?: string;
  variant?: "pill" | "card";
}) {
  const [data, setData] = React.useState<LiveStatusData | null>(() => memoryCachedStatus);

  React.useEffect(() => {
    let cancelled = false;

    if (!memoryCachedStatus) {
      try {
        const raw = sessionStorage.getItem(STATUS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LiveStatusData;
          if (parsed && parsed.label) {
            memoryCachedStatus = parsed;
            setData(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as LiveStatusData | null;
        if (!cancelled && json && json.label) {
          memoryCachedStatus = json;
          setData(json);
          try {
            sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify(json));
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    const onStatusUpdated = (e: Event) => {
      const custom = e as CustomEvent<LiveStatusData>;
      if (custom.detail && custom.detail.label) {
        memoryCachedStatus = custom.detail;
        setData(custom.detail);
      }
    };

    void fetchStatus();
    const timer = window.setInterval(fetchStatus, POLL_INTERVAL_MS);
    const onFocus = () => void fetchStatus();
    window.addEventListener("focus", onFocus);
    window.addEventListener("dhruv:status-updated", onStatusUpdated);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("dhruv:status-updated", onStatusUpdated);
    };
  }, []);

  const statusKey: LiveStatusKey = data?.status ?? "building";
  const label = data?.label ?? null;
  const note = data?.note ?? null;
  const relTime = formatRelativeTime(data?.updatedAt ?? null);
  const city = location ? location.replace(", Canada", "") : "Toronto, ON";

  if (variant === "card") {
    return (
      <div className="m3-card space-y-3 rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--emerald)" }}
          >
            <span
              className="h-2 w-2 animate-pulse rounded-full"
              style={{ backgroundColor: "var(--emerald)" }}
              aria-hidden="true"
            />
            Right Now · Live Activity
          </span>
          <StatusIcon status={statusKey} />
        </div>

        <div className="text-base font-semibold">
          {label ? `Currently: ${label}` : "Checking live status…"}
        </div>

        {note ? (
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            &ldquo;{note}&rdquo;
          </p>
        ) : null}

        <div
          className="pt-1 font-mono text-[10px]"
          style={{ color: "var(--ink-muted)" }}
        >
          {relTime
            ? `Updated ${relTime} · Synced from Dhruv's Pixel 9 Pro`
            : `Synced live from ${city}`}
        </div>
      </div>
    );
  }

  return (
    <div
      title={note ? `${label ?? ""} — ${note}` : `${label ?? "Live status"} · ${city}`}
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
        {label ? `Live now: ${label} · ${city}` : `${city} · Syncing live status…`}
      </span>
    </div>
  );
}
