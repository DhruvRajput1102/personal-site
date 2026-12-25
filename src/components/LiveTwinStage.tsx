"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Briefcase, Dumbbell, Home, Sparkles, Terminal } from "lucide-react";
import type { LiveStatusData, LiveStatusKey } from "@/lib/live-status";

export const STATUS_CACHE_KEY = "dhruv_live_status_v1";
const POLL_INTERVAL_MS = 15000;
const MAX_TILT_DEG = 5;

const DIORAMA_SCENES: Record<LiveStatusKey, { src: string; alt: string }> = {
  building: {
    src: "/images/dioramas/twin-building.jpg",
    alt: "3D miniature diorama of Dhruv coding and building projects at his obsidian-emerald floating island desk",
  },
  work: {
    src: "/images/dioramas/twin-work.jpg",
    alt: "3D miniature diorama of Dhruv analyzing Power BI dashboards and reconciliation reports at his work desk",
  },
  home: {
    src: "/images/dioramas/twin-home.jpg",
    alt: "3D miniature diorama of Dhruv relaxing off-screen in a lounge chair with a warm steaming mug and chess set",
  },
  gym: {
    src: "/images/dioramas/twin-gym.jpg",
    alt: "3D miniature diorama of Dhruv training with dumbbells on an obsidian-emerald floating gym island",
  },
  custom: {
    src: "/images/dioramas/twin-custom.jpg",
    alt: "3D miniature diorama of Dhruv on the move across an obsidian-emerald floating island",
  },
};

function isValidKey(value: unknown): value is LiveStatusKey {
  return (
    value === "building" ||
    value === "work" ||
    value === "home" ||
    value === "gym" ||
    value === "custom"
  );
}

function isValidStatusPayload(value: unknown): value is LiveStatusData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<LiveStatusData>;
  return (
    isValidKey(candidate.status) &&
    typeof candidate.label === "string" &&
    candidate.label.trim().length > 0
  );
}

export function StatusIcon({
  status,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  status: LiveStatusKey;
  className?: string;
}) {
  const style = { color: "var(--emerald)" };
  if (status === "gym") return <Dumbbell className={className} style={style} aria-hidden="true" />;
  if (status === "work")
    return <Briefcase className={className} style={style} aria-hidden="true" />;
  if (status === "home") return <Home className={className} style={style} aria-hidden="true" />;
  if (status === "custom")
    return <Sparkles className={className} style={style} aria-hidden="true" />;
  return <Terminal className={className} style={style} aria-hidden="true" />;
}

export function formatRelativeTime(iso: string | null): string | null {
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

/* -------------------------------------------------------------------------- */
/* Shared Singleton Live Status Store (Zero Drift + Zero Default Flash)       */
/* -------------------------------------------------------------------------- */

let memoryCachedStatus: LiveStatusData | null = null;
let memorySettled = false;
let inflightRequest: Promise<void> | null = null;
let pollTimerId: number | null = null;
let windowListenersAttached = false;
const statusListeners = new Set<() => void>();

function emitStatusChange() {
  statusListeners.forEach((listener) => listener());
}

function primeFromSessionStorage() {
  if (memoryCachedStatus || typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(STATUS_CACHE_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (isValidStatusPayload(parsed)) {
      memoryCachedStatus = parsed;
      memorySettled = true;
    }
  } catch {
    // ignore storage read errors
  }
}

function refreshLiveStatus(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (inflightRequest) return inflightRequest;

  inflightRequest = (async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (!res.ok) {
        if (!memorySettled) {
          memorySettled = true;
          emitStatusChange();
        }
        return;
      }
      const json: unknown = await res.json();
      if (isValidStatusPayload(json)) {
        const prevSig = memoryCachedStatus
          ? `${memoryCachedStatus.status}|${memoryCachedStatus.label}|${memoryCachedStatus.note ?? ""}|${memoryCachedStatus.updatedAt ?? ""}`
          : "";
        const nextSig = `${json.status}|${json.label}|${json.note ?? ""}|${json.updatedAt ?? ""}`;
        memoryCachedStatus = json;
        const shouldNotify = !memorySettled || prevSig !== nextSig;
        memorySettled = true;
        try {
          sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify(json));
        } catch {
          // ignore storage quota errors
        }
        if (shouldNotify) emitStatusChange();
      } else if (!memorySettled) {
        memorySettled = true;
        emitStatusChange();
      }
    } catch {
      if (!memorySettled) {
        memorySettled = true;
        emitStatusChange();
      }
    } finally {
      inflightRequest = null;
    }
  })();

  return inflightRequest;
}

function handleExternalStatusEvent(e: Event) {
  const custom = e as CustomEvent<LiveStatusData>;
  if (isValidStatusPayload(custom.detail)) {
    memoryCachedStatus = custom.detail;
    memorySettled = true;
    try {
      sessionStorage.setItem(STATUS_CACHE_KEY, JSON.stringify(custom.detail));
    } catch {
      // ignore
    }
    emitStatusChange();
  }
}

function handleWindowFocus() {
  void refreshLiveStatus();
}

function attachSharedListeners() {
  if (windowListenersAttached || typeof window === "undefined") return;
  windowListenersAttached = true;
  window.addEventListener("focus", handleWindowFocus);
  window.addEventListener("dhruv:status-updated", handleExternalStatusEvent);
  pollTimerId = window.setInterval(() => {
    void refreshLiveStatus();
  }, POLL_INTERVAL_MS);
}

function detachSharedListenersIfIdle() {
  if (!windowListenersAttached || statusListeners.size > 0 || typeof window === "undefined") return;
  windowListenersAttached = false;
  window.removeEventListener("focus", handleWindowFocus);
  window.removeEventListener("dhruv:status-updated", handleExternalStatusEvent);
  if (pollTimerId !== null) {
    window.clearInterval(pollTimerId);
    pollTimerId = null;
  }
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export function useLiveStatus(): { data: LiveStatusData | null; settled: boolean } {
  const [snapshot, setSnapshot] = React.useState<{
    data: LiveStatusData | null;
    settled: boolean;
  }>({
    data: null,
    settled: false,
  });

  // Synchronously hydrate from memory or sessionStorage before first client paint (zero default flash)
  useIsomorphicLayoutEffect(() => {
    primeFromSessionStorage();
    if (memoryCachedStatus || memorySettled) {
      setSnapshot({ data: memoryCachedStatus, settled: memorySettled });
    }
  }, []);

  React.useEffect(() => {
    const sync = () => {
      setSnapshot((prev) => {
        if (prev.data === memoryCachedStatus && prev.settled === memorySettled) return prev;
        return { data: memoryCachedStatus, settled: memorySettled };
      });
    };

    statusListeners.add(sync);
    attachSharedListeners();
    sync();
    void refreshLiveStatus();

    // Tick every 30s so relative timestamps ("just now" -> "1m ago") stay fresh
    const relTick = window.setInterval(() => {
      setSnapshot((prev) => (prev.data?.updatedAt ? { ...prev } : prev));
    }, 30000);

    return () => {
      window.clearInterval(relTick);
      statusListeners.delete(sync);
      detachSharedListenersIfIdle();
    };
  }, []);

  return snapshot;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/* -------------------------------------------------------------------------- */
/* 60fps Status-Specific Canvas Ambient Particle Engine                       */
/* -------------------------------------------------------------------------- */

type ParticleKind =
  | "code-glyph"
  | "code-mote"
  | "data-node"
  | "chart-shimmer"
  | "steam-wisp"
  | "firefly"
  | "kinetic-spark"
  | "twilight-bokeh";

interface AmbientParticle {
  mode: LiveStatusKey;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  maxAge: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  alpha: number;
  glyph?: string;
  warm?: boolean;
}

const CODE_GLYPHS = ["</>", "{ }", "·", "</>", "λ", "_"];
const PARTICLE_BUDGET: Record<LiveStatusKey, number> = {
  building: 24,
  work: 24,
  home: 22,
  gym: 26,
  custom: 24,
};

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function spawnParticle(
  mode: LiveStatusKey,
  w: number,
  h: number,
  initialScatter = false,
): AmbientParticle {
  let p: AmbientParticle;

  if (mode === "building") {
    const isGlyph = Math.random() < 0.28;
    const nearScreens = Math.random() < 0.78;
    const x = nearScreens ? w * rand(0.46, 0.83) : w * rand(0.16, 0.84);
    const y = nearScreens ? h * rand(0.34, 0.74) : h * rand(0.72, 0.89);
    p = {
      mode,
      kind: isGlyph ? "code-glyph" : "code-mote",
      x,
      y,
      vx: rand(-3, 4),
      vy: -rand(9, 19),
      size: isGlyph ? rand(8, 9.5) : rand(1.2, 2.3),
      age: 0,
      maxAge: rand(2.6, 4.6),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(4, 10),
      swayFreq: rand(1.1, 2.1),
      alpha: isGlyph ? rand(0.22, 0.38) : rand(0.28, 0.58),
      glyph: isGlyph ? CODE_GLYPHS[Math.floor(Math.random() * CODE_GLYPHS.length)] : undefined,
    };
  } else if (mode === "work") {
    const isShimmer = Math.random() < 0.32;
    const nearAnalytics = Math.random() < 0.8;
    p = {
      mode,
      kind: isShimmer ? "chart-shimmer" : "data-node",
      x: nearAnalytics ? w * rand(0.38, 0.84) : w * rand(0.18, 0.82),
      y: nearAnalytics ? h * rand(0.3, 0.76) : h * rand(0.72, 0.88),
      vx: rand(-2.5, 3.5),
      vy: -rand(8, 16),
      size: isShimmer ? rand(4.5, 8.5) : rand(1.5, 2.6),
      age: 0,
      maxAge: rand(2.8, 4.8),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(3, 8),
      swayFreq: rand(1.2, 2.2),
      alpha: isShimmer ? rand(0.12, 0.24) : rand(0.28, 0.56),
    };
  } else if (mode === "home") {
    const isSteam = Math.random() < 0.42;
    if (isSteam) {
      p = {
        mode,
        kind: "steam-wisp",
        x: w * rand(0.45, 0.58),
        y: h * rand(0.54, 0.68),
        vx: rand(-2, 2.5),
        vy: -rand(10, 17),
        size: rand(6, 11),
        age: 0,
        maxAge: rand(2.8, 4.4),
        phase: rand(0, Math.PI * 2),
        swayAmp: rand(7, 14),
        swayFreq: rand(1.1, 1.8),
        alpha: rand(0.1, 0.19),
      };
    } else {
      p = {
        mode,
        kind: "firefly",
        x: w * rand(0.14, 0.86),
        y: h * rand(0.2, 0.84),
        vx: rand(-5.5, 5.5),
        vy: rand(-7, 2.5),
        size: rand(1.5, 2.8),
        age: 0,
        maxAge: rand(3.6, 6.2),
        phase: rand(0, Math.PI * 2),
        swayAmp: rand(5, 11),
        swayFreq: rand(0.9, 1.6),
        alpha: rand(0.28, 0.58),
        warm: Math.random() < 0.65,
      };
    }
  } else if (mode === "gym") {
    p = {
      mode,
      kind: "kinetic-spark",
      x: w * rand(0.2, 0.8),
      y: h * rand(0.62, 0.92),
      vx: rand(-9, 9),
      vy: -rand(28, 56),
      size: rand(1.2, 2.2),
      age: 0,
      maxAge: rand(1.2, 2.3),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(2, 6),
      swayFreq: rand(2.0, 3.4),
      alpha: rand(0.35, 0.72),
    };
  } else {
    const deepBokeh = Math.random() < 0.45;
    p = {
      mode: "custom",
      kind: "twilight-bokeh",
      x: w * rand(0.06, 0.94),
      y: h * rand(0.12, 0.88),
      vx: rand(3.5, 11),
      vy: -rand(3, 9.5),
      size: deepBokeh ? rand(3.8, 8.5) : rand(1.1, 2.1),
      age: 0,
      maxAge: rand(3.4, 6.0),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(4, 9),
      swayFreq: rand(0.8, 1.5),
      alpha: deepBokeh ? rand(0.1, 0.22) : rand(0.28, 0.58),
      warm: Math.random() < 0.38,
    };
  }

  if (initialScatter) {
    const progress = Math.random() * 0.85;
    p.age = p.maxAge * progress;
    p.x += p.vx * p.age;
    p.y += p.vy * p.age;
  }

  return p;
}

function drawAmbientParticle(ctx: CanvasRenderingContext2D, p: AmbientParticle, nowSec: number) {
  const progress = Math.min(1, Math.max(0, p.age / p.maxAge));
  const envelope = Math.sin(progress * Math.PI);
  if (envelope <= 0.01) return;

  const twinkle = 0.75 + 0.25 * Math.sin(nowSec * 3.1 + p.phase);
  const a = p.alpha * envelope * twinkle;

  if (p.kind === "code-glyph" && p.glyph) {
    ctx.save();
    ctx.font = `600 ${p.size.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(52, 211, 153, 0.65)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = `rgba(110, 231, 183, ${a.toFixed(3)})`;
    ctx.fillText(p.glyph, p.x, p.y);
    ctx.restore();
    return;
  }

  if (p.kind === "code-mote") {
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.8);
    grad.addColorStop(0, `rgba(167, 243, 208, ${a.toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(52, 211, 153, ${(a * 0.6).toFixed(3)})`);
    grad.addColorStop(1, "rgba(52, 211, 153, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (p.kind === "data-node") {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "rgba(52, 211, 153, 0.6)";
    ctx.shadowBlur = 5;
    ctx.fillStyle = `rgba(110, 231, 183, ${a.toFixed(3)})`;
    const s = p.size;
    ctx.fillRect(-s * 0.75, -s * 0.75, s * 1.5, s * 1.5);
    ctx.restore();
    return;
  }

  if (p.kind === "chart-shimmer") {
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
    grad.addColorStop(0, `rgba(52, 211, 153, ${a.toFixed(3)})`);
    grad.addColorStop(1, "rgba(52, 211, 153, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (p.kind === "steam-wisp") {
    const r = p.size * (0.85 + progress * 1.15);
    const steamAlpha = p.alpha * envelope;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    grad.addColorStop(0, `rgba(255, 247, 234, ${steamAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(245, 235, 220, ${(steamAlpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1, "rgba(255, 247, 234, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (p.kind === "firefly") {
    const pulse = 0.55 + 0.45 * Math.sin(nowSec * 2.2 + p.phase);
    const fa = p.alpha * envelope * pulse;
    const r = p.size * 3.2;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    if (p.warm) {
      grad.addColorStop(0, `rgba(254, 243, 199, ${fa.toFixed(3)})`);
      grad.addColorStop(0.4, `rgba(251, 191, 36, ${(fa * 0.58).toFixed(3)})`);
      grad.addColorStop(1, "rgba(251, 191, 36, 0)");
    } else {
      grad.addColorStop(0, `rgba(209, 250, 229, ${fa.toFixed(3)})`);
      grad.addColorStop(0.4, `rgba(52, 211, 153, ${(fa * 0.55).toFixed(3)})`);
      grad.addColorStop(1, "rgba(52, 211, 153, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (p.kind === "kinetic-spark") {
    const tailX = p.x - p.vx * 0.055;
    const tailY = p.y - p.vy * 0.055;
    const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
    grad.addColorStop(0, "rgba(52, 211, 153, 0)");
    grad.addColorStop(0.65, `rgba(52, 211, 153, ${(a * 0.72).toFixed(3)})`);
    grad.addColorStop(1, `rgba(220, 252, 231, ${Math.min(1, a * 1.15).toFixed(3)})`);
    ctx.save();
    ctx.strokeStyle = grad;
    ctx.lineWidth = p.size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // custom: twilight emerald / pearl white bokeh specks
  const r = p.size;
  if (r > 3) {
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    if (p.warm) {
      grad.addColorStop(0, `rgba(248, 250, 252, ${a.toFixed(3)})`);
      grad.addColorStop(1, "rgba(248, 250, 252, 0)");
    } else {
      grad.addColorStop(0, `rgba(94, 234, 212, ${a.toFixed(3)})`);
      grad.addColorStop(1, "rgba(52, 211, 153, 0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.warm
      ? `rgba(248, 250, 252, ${a.toFixed(3)})`
      : `rgba(167, 243, 208, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* -------------------------------------------------------------------------- */
/* LiveTwinStage Component                                                    */
/* -------------------------------------------------------------------------- */

export interface LiveTwinStageProps {
  location?: string;
  showNowLink?: boolean;
  className?: string;
}

export function LiveTwinStage({ location, showNowLink = false, className = "" }: LiveTwinStageProps) {
  const { data, settled } = useLiveStatus();
  const reducedMotion = usePrefersReducedMotion();

  const hasStatus = data !== null || settled;
  const activeStatus: LiveStatusKey | null = hasStatus ? (data?.status ?? "building") : null;
  const iconStatus: LiveStatusKey = data?.status ?? "building";
  const label = data?.label ?? null;
  const note = data?.note ?? null;
  const relTime = formatRelativeTime(data?.updatedAt ?? null);
  const city = location ? location.replace(", Canada", "") : "Toronto, ON";

  // Mounted & loaded tracking for zero-flash, seamless cross-fading between scenes
  const [mountedKeys, setMountedKeys] = React.useState<LiveStatusKey[]>([]);
  const [loadedKeys, setLoadedKeys] = React.useState<Partial<Record<LiveStatusKey, boolean>>>({});
  const [failedKeys, setFailedKeys] = React.useState<Partial<Record<LiveStatusKey, boolean>>>({});
  const [frontKey, setFrontKey] = React.useState<LiveStatusKey | null>(null);
  const [backKey, setBackKey] = React.useState<LiveStatusKey | null>(null);

  React.useEffect(() => {
    if (!activeStatus) return;
    setMountedKeys((prev) => (prev.includes(activeStatus) ? prev : [...prev, activeStatus]));
  }, [activeStatus]);

  const markLoaded = React.useCallback((key: LiveStatusKey) => {
    setLoadedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  const markFailed = React.useCallback((key: LiveStatusKey) => {
    setFailedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    setLoadedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  React.useEffect(() => {
    if (!activeStatus || !loadedKeys[activeStatus]) return;
    if (frontKey === activeStatus) return;

    if (reducedMotion || !frontKey) {
      setBackKey(null);
      setFrontKey(activeStatus);
      return;
    }

    let clearBackTimer: number | null = null;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setBackKey(frontKey);
        setFrontKey(activeStatus);
        clearBackTimer = window.setTimeout(() => {
          setBackKey(null);
        }, 720);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (clearBackTimer !== null) window.clearTimeout(clearBackTimer);
    };
  }, [activeStatus, loadedKeys, frontKey, reducedMotion]);

  // 60fps Canvas ambient particle overlay
  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const sheenRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const statusModeRef = React.useRef<LiveStatusKey>("building");
  statusModeRef.current = activeStatus ?? "building";

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = viewportRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 1;
    let height = 1;
    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(width * dpr));
      const targetH = Math.max(1, Math.floor(height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    if (reducedMotion) {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => syncSize()) : null;
    ro?.observe(container);

    const initialMode = statusModeRef.current;
    const particles: AmbientParticle[] = Array.from(
      { length: PARTICLE_BUDGET[initialMode] },
      () => spawnParticle(initialMode, width, height, true),
    );

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        const targetMode = statusModeRef.current;
        const desiredCount = PARTICLE_BUDGET[targetMode];
        const nowSec = now * 0.001;

        while (particles.length < desiredCount) {
          particles.push(spawnParticle(targetMode, width, height, false));
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          const agingRate = p.mode === targetMode ? 1 : 2.1;
          p.age += dt * agingRate;

          if (
            p.age >= p.maxAge ||
            p.y < -24 ||
            p.y > height + 24 ||
            p.x < -24 ||
            p.x > width + 24
          ) {
            if (particles.length > desiredCount) {
              particles.splice(i, 1);
            } else {
              particles[i] = spawnParticle(targetMode, width, height, false);
            }
            continue;
          }

          const sway = Math.cos(p.age * p.swayFreq + p.phase) * p.swayAmp * dt;
          p.x += p.vx * dt + sway;
          p.y += p.vy * dt;
          if (p.kind === "kinetic-spark") {
            p.vy -= 14 * dt;
          }

          drawAmbientParticle(ctx, p, nowSec);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  // Subtle pointer-driven 3D perspective tilt (±5deg max) with smooth spring reset
  const springStateRef = React.useRef({
    curX: 0,
    curY: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    curGlow: 0,
    targetGlow: 0,
    spotX: 50,
    spotY: 50,
    hovering: false,
    rafId: 0,
    lastTime: 0,
  });

  const startTiltSpring = React.useCallback(() => {
    const s = springStateRef.current;
    if (s.rafId !== 0) return;
    s.lastTime = performance.now();

    const step = (now: number) => {
      const el = viewportRef.current;
      const sheen = sheenRef.current;
      if (!el) {
        s.rafId = 0;
        return;
      }

      const dt = Math.min(0.032, Math.max(0.001, (now - s.lastTime) / 1000));
      s.lastTime = now;

      const stiffness = 185;
      const damping = 22;

      const ax = (s.targetX - s.curX) * stiffness - s.vx * damping;
      s.vx += ax * dt;
      s.curX = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, s.curX + s.vx * dt));

      const ay = (s.targetY - s.curY) * stiffness - s.vy * damping;
      s.vy += ay * dt;
      s.curY = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, s.curY + s.vy * dt));

      s.curGlow += (s.targetGlow - s.curGlow) * Math.min(1, dt * 10);

      el.style.transform = `perspective(900px) rotateX(${s.curX.toFixed(2)}deg) rotateY(${s.curY.toFixed(2)}deg)`;

      if (sheen) {
        sheen.style.opacity = s.curGlow.toFixed(3);
        sheen.style.background = `radial-gradient(240px circle at ${s.spotX.toFixed(1)}% ${s.spotY.toFixed(1)}%, rgba(255, 255, 255, 0.11), rgba(52, 211, 153, 0.05) 45%, transparent 75%)`;
      }

      const settledAtRest =
        !s.hovering &&
        Math.abs(s.curX) < 0.015 &&
        Math.abs(s.curY) < 0.015 &&
        Math.abs(s.vx) < 0.03 &&
        Math.abs(s.vy) < 0.03 &&
        s.curGlow < 0.01;

      if (settledAtRest) {
        s.curX = 0;
        s.curY = 0;
        s.vx = 0;
        s.vy = 0;
        s.curGlow = 0;
        s.rafId = 0;
        el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
        if (sheen) sheen.style.opacity = "0";
        return;
      }

      s.rafId = window.requestAnimationFrame(step);
    };

    s.rafId = window.requestAnimationFrame(step);
  }, []);

  React.useEffect(() => {
    const s = springStateRef.current;
    if (reducedMotion) {
      if (s.rafId !== 0) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
      if (viewportRef.current) viewportRef.current.style.transform = "";
      if (sheenRef.current) sheenRef.current.style.opacity = "0";
    }
    return () => {
      if (s.rafId !== 0) {
        window.cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };
  }, [reducedMotion]);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || e.pointerType === "touch") return;
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

      const s = springStateRef.current;
      s.hovering = true;
      s.targetY = nx * 2 * MAX_TILT_DEG;
      s.targetX = -ny * 2 * MAX_TILT_DEG;
      s.targetGlow = 1;
      s.spotX = (nx + 0.5) * 100;
      s.spotY = (ny + 0.5) * 100;
      startTiltSpring();
    },
    [reducedMotion, startTiltSpring],
  );

  const handlePointerLeave = React.useCallback(() => {
    if (reducedMotion) return;
    const s = springStateRef.current;
    s.hovering = false;
    s.targetX = 0;
    s.targetY = 0;
    s.targetGlow = 0;
    startTiltSpring();
  }, [reducedMotion, startTiltSpring]);

  return (
    <div className={`m3-card space-y-3.5 rounded-3xl p-5 sm:p-6 ${className}`.trim()}>
      <style>{`
        @keyframes twinIslandFloat {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, -3.5px, 0); }
        }
        .twin-island-float {
          animation: twinIslandFloat 5.8s ease-in-out infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .twin-island-float {
            animation: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--emerald)" }}
        >
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 motion-reduce:hidden"
              style={{ backgroundColor: "var(--emerald)" }}
            />
            <span
              className="relative inline-flex h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--emerald)" }}
            />
          </span>
          Right Now · Live 3D Twin
        </span>
        <StatusIcon status={iconStatus} />
      </div>

      {/* Interactive 16:9 Floating Obsidian-Emerald 3D Island Stage */}
      <div className={reducedMotion ? "" : "twin-island-float"}>
        <div
          ref={viewportRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0b0d10] shadow-inner ring-1 ring-black/10 dark:ring-0"
          style={{
            transformStyle: "preserve-3d",
            boxShadow:
              "inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 10px 26px -12px rgba(0, 0, 0, 0.45)",
          }}
        >
          {/* Ambient obsidian-emerald base glow (prevents harsh blank box before first hydrate) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(68% 55% at 50% 76%, rgba(52, 211, 153, 0.14), rgba(11, 13, 16, 0) 72%)",
            }}
          />

          {/* Cross-fading 16:9 Diorama Scene Stack */}
          {mountedKeys.map((key) => {
            if (failedKeys[key]) return null;
            const scene = DIORAMA_SCENES[key];
            const isFront = frontKey === key;
            const isBack = backKey === key;
            const visible = isFront || isBack;

            return (
              <Image
                key={key}
                src={scene.src}
                alt={isFront ? scene.alt : ""}
                aria-hidden={!isFront}
                fill
                sizes="(max-width: 1023px) 92vw, 400px"
                quality={88}
                priority={key === activeStatus}
                ref={(imgEl) => {
                  if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
                    markLoaded(key);
                  }
                }}
                onLoad={() => markLoaded(key)}
                onError={() => markFailed(key)}
                className={`select-none object-cover ${
                  reducedMotion
                    ? "transition-none"
                    : "transition-opacity duration-700 ease-out"
                } ${visible ? "opacity-100" : "opacity-0"}`}
                style={{ zIndex: isFront ? 2 : isBack ? 1 : 0 }}
                draggable={false}
              />
            );
          })}

          {/* 60fps Status-Specific Transparent Canvas Particle Overlay */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          />

          {/* Subtle Bottom Vignette & Edge Framing for Light + Dark Theme Contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                "linear-gradient(to top, rgba(7, 9, 12, 0.62) 0%, rgba(7, 9, 12, 0.14) 30%, rgba(7, 9, 12, 0) 62%, rgba(7, 9, 12, 0.18) 100%)",
            }}
          />

          {/* Pointer-Driven Specular Glass Sheen */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-0"
          />
        </div>
      </div>

      {/* Live Status Details */}
      <div className="space-y-1.5 pt-0.5">
        <div
          className="text-sm font-semibold leading-snug sm:text-base"
          style={{ color: "var(--ink)" }}
        >
          {label ? `Currently: ${label}` : "Syncing live status…"}
        </div>

        {note ? (
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            &ldquo;{note}&rdquo;
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-0.5">
          <span
            className="font-mono text-[10px] leading-relaxed"
            style={{ color: "var(--ink-muted)" }}
          >
            {relTime
              ? `Updated ${relTime} · Synced from Dhruv's Pixel 9 Pro`
              : label
                ? `Synced from Dhruv's Pixel 9 Pro · ${city}`
                : "Syncing from Dhruv's Pixel 9 Pro…"}
          </span>

          {showNowLink ? (
            <Link
              href="/now"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--emerald)" }}
            >
              View /now →
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
