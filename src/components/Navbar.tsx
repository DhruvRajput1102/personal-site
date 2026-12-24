"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, X } from "lucide-react";
import type { LiveStatusData } from "@/lib/live-status";
import { ThemeToggle } from "./ThemeToggle";

const STATUS_CACHE_KEY = "dhruv_live_status_v1";
const POLL_INTERVAL_MS = 15000;

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/now", label: "Now" },
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [overEmerald, setOverEmerald] = React.useState(false);
  const [liveToast, setLiveToast] = React.useState<LiveStatusData | null>(null);
  const lastSeenKeyRef = React.useRef<string | null>(null);
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;

  React.useEffect(() => {
    let cancelled = false;
    let hideTimer: number | null = null;

    const checkStatus = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        if (!res.ok) return;
        const next = (await res.json()) as LiveStatusData | null;
        if (cancelled || !next || !next.label) return;

        const sig = `${next.status}|${next.label}|${next.note ?? ""}|${next.updatedAt ?? ""}`;
        try {
          sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        window.dispatchEvent(new CustomEvent("dhruv:status-updated", { detail: next }));

        if (lastSeenKeyRef.current !== null && lastSeenKeyRef.current !== sig) {
          if (pathnameRef.current !== "/now") {
            setLiveToast(next);
            if (hideTimer) window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(() => setLiveToast(null), 6500);
          }
        }
        lastSeenKeyRef.current = sig;
      } catch {
        // ignore transient errors
      }
    };

    try {
      const cached = sessionStorage.getItem(STATUS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as LiveStatusData;
        if (parsed?.label) {
          lastSeenKeyRef.current = `${parsed.status}|${parsed.label}|${parsed.note ?? ""}|${parsed.updatedAt ?? ""}`;
        }
      }
    } catch {
      // ignore
    }

    void checkStatus();
    const poll = window.setInterval(checkStatus, POLL_INTERVAL_MS);
    const onFocus = () => void checkStatus();
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      window.removeEventListener("focus", onFocus);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, []);

  React.useEffect(() => {
    const updateAdaptiveHeader = () => {
      setScrolled(window.scrollY > 110);

      const statementEl = document.getElementById("statement");
      if (!statementEl) {
        setOverEmerald(false);
        return;
      }

      const stRect = statementEl.getBoundingClientRect();
      // Only morph when the entire header bar (y=16..56) is inside the Emerald banner
      setOverEmerald(stRect.top <= 20 && stRect.bottom >= 60);
    };

    updateAdaptiveHeader();
    window.addEventListener("scroll", updateAdaptiveHeader, { passive: true });
    window.addEventListener("resize", updateAdaptiveHeader, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateAdaptiveHeader);
      window.removeEventListener("resize", updateAdaptiveHeader);
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 pointer-events-none">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        {/* Adaptive Liquid Glass Logo Pill + Live Status Whisper Toast */}
        <div className="relative">
          <Link
            href="/"
            className={`pointer-events-auto liquid-glass m3-ease inline-flex items-center gap-2.5 rounded-full px-3 py-1.5 ${
              overEmerald ? "liquid-glass-banner" : ""
            }`}
          >
            <span
              className="m3-ease inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold"
              style={{
                backgroundColor: overEmerald ? "var(--banner-ink)" : "var(--emerald)",
                color: overEmerald ? "var(--banner-bg)" : "var(--on-emerald)",
              }}
            >
              DR
            </span>
            <span
              className="m3-ease font-mono text-sm font-semibold tracking-tight"
              style={{ color: overEmerald ? "var(--banner-ink)" : "var(--ink)" }}
            >
              dhruv.rajput
            </span>
          </Link>

          {liveToast ? (
            <div
              role="status"
              className="pointer-events-auto liquid-glass m3-ease absolute top-full left-0 mt-2.5 w-64 rounded-2xl p-3 text-left text-xs shadow-xl sm:w-72"
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href="/now"
                  onClick={() => setLiveToast(null)}
                  className="flex-1 space-y-1"
                >
                  <div
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--emerald)" }}
                  >
                    <span
                      className="h-1.5 w-1.5 animate-pulse rounded-full"
                      style={{ backgroundColor: "var(--emerald)" }}
                      aria-hidden="true"
                    />
                    Live Status Updated
                  </div>
                  <div className="font-semibold" style={{ color: "var(--ink)" }}>
                    {liveToast.label}
                  </div>
                  {liveToast.note ? (
                    <p className="line-clamp-2 text-[11px]" style={{ color: "var(--ink-muted)" }}>
                      &ldquo;{liveToast.note}&rdquo;
                    </p>
                  ) : null}
                  <div className="font-mono text-[10px]" style={{ color: "var(--emerald)" }}>
                    View /now →
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setLiveToast(null)}
                  aria-label="Dismiss live status update"
                  className="rounded-full p-0.5 transition-opacity hover:opacity-75"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Liquid Glass Center Nav (fades smoothly upward on scroll) */}
        <nav
          aria-label="Primary navigation"
          className={`liquid-glass m3-ease hidden items-center gap-1 rounded-full px-2 py-1 md:flex ${
            scrolled
              ? "pointer-events-none -translate-y-1.5 scale-[0.97] opacity-0"
              : "pointer-events-auto translate-y-0 scale-100 opacity-100"
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="m3-ease rounded-full px-3.5 py-1 text-xs font-medium"
                style={
                  active
                    ? {
                        backgroundColor: "var(--emerald-container)",
                        color: "var(--on-emerald-container)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Liquid Glass Ask AI Twin + Theme Pill */}
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            href="/chat"
            aria-current={pathname === "/chat" ? "page" : undefined}
            className={`liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${
              overEmerald ? "liquid-glass-banner" : ""
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Ask AI Twin</span>
            <span className="sm:hidden">Twin</span>
          </Link>
          <ThemeToggle overBanner={overEmerald} />
        </div>
      </div>

      {/* Mobile compact nav pill */}
      <div className="mx-auto flex max-w-6xl justify-center px-4 pb-2 md:hidden">
        <nav
          aria-label="Mobile navigation"
          className={`liquid-glass m3-ease flex items-center gap-1 rounded-full px-2 py-1 ${
            scrolled
              ? "pointer-events-none -translate-y-1.5 opacity-0"
              : "pointer-events-auto translate-y-0 opacity-100"
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={
                  active
                    ? {
                        backgroundColor: "var(--emerald-container)",
                        color: "var(--on-emerald-container)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
