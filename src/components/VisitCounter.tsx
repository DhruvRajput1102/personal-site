"use client";

import * as React from "react";

const VISITED_KEY = "dhruv_visited_count_v1";
const SESSION_COUNTED_KEY = "dhruv_session_counted_v1";

export function VisitCounter() {
  const [count, setCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    const syncVisits = async () => {
      try {
        const cached = sessionStorage.getItem(VISITED_KEY);
        const alreadyCounted =
          sessionStorage.getItem(SESSION_COUNTED_KEY) === "1" || Boolean(cached);

        if (cached) {
          const parsed = Number(cached);
          if (Number.isFinite(parsed) && parsed > 0 && !cancelled) {
            setCount(parsed);
          }
        }

        if (alreadyCounted) {
          sessionStorage.setItem(SESSION_COUNTED_KEY, "1");
          const res = await fetch("/api/visits", {
            method: "GET",
            cache: "no-store",
          });
          if (!res.ok) return;
          const data = (await res.json()) as { count?: number | null };
          if (typeof data.count === "number" && data.count > 0) {
            sessionStorage.setItem(VISITED_KEY, String(data.count));
            if (!cancelled) setCount(data.count);
          }
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const utmSource = params.get("utm_source") || params.get("ref") || "";
        const width = window.innerWidth;
        const deviceType = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

        const res = await fetch("/api/visits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: window.location.pathname || "/",
            referrer: document.referrer || "",
            utmSource,
            deviceType,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { count?: number | null };
        if (typeof data.count === "number" && data.count > 0) {
          sessionStorage.setItem(SESSION_COUNTED_KEY, "1");
          sessionStorage.setItem(VISITED_KEY, String(data.count));
          if (!cancelled) setCount(data.count);
        }
      } catch {
        // fail silently so footer stays clean
      }
    };

    void syncVisits();
    return () => {
      cancelled = true;
    };
  }, []);

  if (count === null) return null;

  return (
    <span
      className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px]"
      style={{ color: "var(--ink)" }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: "var(--emerald)" }}
        aria-hidden="true"
      />
      {count.toLocaleString()} visits
    </span>
  );
}
