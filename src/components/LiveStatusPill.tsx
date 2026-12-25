"use client";

import * as React from "react";
import type { LiveStatusKey } from "@/lib/live-status";
import { LiveTwinStage, StatusIcon, useLiveStatus } from "./LiveTwinStage";

function LiveStatusPillInline({ location }: { location?: string }) {
  const { data } = useLiveStatus();

  const statusKey: LiveStatusKey = data?.status ?? "building";
  const label = data?.label ?? null;
  const note = data?.note ?? null;
  const city = location ? location.replace(", Canada", "") : "Toronto, ON";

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

export function LiveStatusPill({
  location,
  variant = "pill",
}: {
  location?: string;
  variant?: "pill" | "card";
}) {
  if (variant === "card") {
    return <LiveTwinStage location={location} />;
  }

  return <LiveStatusPillInline location={location} />;
}
