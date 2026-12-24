"use client";

import * as React from "react";

export interface BeamGeometry {
  width: number;
  height: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface NotifyLaserOverlayProps {
  geometry: BeamGeometry | null;
  onComplete?: () => void;
}

interface LaserDot {
  delay: number;
  duration: number;
  spreadX: number;
  spreadY: number;
  curveX: number;
  radius: number;
  glyph?: string;
}

const CIPHER_GLYPHS = ["0x", "7F", "A4", "✦", "◈", "E9", "3C", "·"];

export function NotifyLaserOverlay({ geometry, onComplete }: NotifyLaserOverlayProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  React.useEffect(() => {
    if (!geometry) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(geometry.width * dpr));
    canvas.height = Math.max(1, Math.floor(geometry.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains("dark");
    const coreColor = isDark ? "#ffffff" : "#004d36";
    const glowColor = isDark ? "#34d399" : "#006c4c";
    const trailRgb = isDark ? "52, 211, 153" : "0, 108, 76";

    const dots: LaserDot[] = Array.from({ length: 26 }, (_, i) => ({
      delay: (i / 26) * 280,
      duration: 340 + (i % 5) * 45,
      spreadX: (Math.sin(i * 1.9) * 0.5) * Math.min(220, geometry.width * 0.42),
      spreadY: (Math.cos(i * 2.3) * 0.5) * 70,
      curveX: Math.sin(i * 1.3) * 55,
      radius: i % 4 === 0 ? 3.2 : 2.1,
      glyph: i % 3 === 0 ? CIPHER_GLYPHS[i % CIPHER_GLYPHS.length] : undefined,
    }));

    const totalMs = 760;
    const startTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, geometry.width, geometry.height);

      // Subtle collapsing origin pulse
      if (elapsed < 340) {
        const p = elapsed / 340;
        const r = 18 + (1 - p) * 48;
        const alpha = (1 - p) * 0.35;
        ctx.beginPath();
        ctx.arc(geometry.startX, geometry.startY, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${trailRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      for (const dot of dots) {
        const local = elapsed - dot.delay;
        if (local < 0 || local > dot.duration) continue;

        const rawT = local / dot.duration;
        // Ease-in-out cubic for snappy laser acceleration into input box
        const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

        const sx = geometry.startX + dot.spreadX;
        const sy = geometry.startY + dot.spreadY;
        const cx = (sx + geometry.endX) / 2 + dot.curveX;
        const cy = (sy + geometry.endY) / 2 + 12;
        const ex = geometry.endX + (dot.spreadX * 0.12);
        const ey = geometry.endY;

        const posAt = (u: number) => {
          const inv = 1 - u;
          return {
            x: inv * inv * sx + 2 * inv * u * cx + u * u * ex,
            y: inv * inv * sy + 2 * inv * u * cy + u * u * ey,
          };
        };

        const head = posAt(t);
        const tail = posAt(Math.max(0, t - 0.22));
        const fade = rawT < 0.15 ? rawT / 0.15 : rawT > 0.85 ? (1 - rawT) / 0.15 : 1;

        // Glowing laser streak tail
        const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        grad.addColorStop(0, `rgba(${trailRgb}, 0)`);
        grad.addColorStop(1, `rgba(${trailRgb}, ${(0.85 * fade).toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = dot.radius * 1.15;
        ctx.lineCap = "round";
        ctx.stroke();

        // Bright head dot
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(head.x, head.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();

        if (dot.glyph && rawT > 0.15 && rawT < 0.8) {
          ctx.shadowBlur = 4;
          ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillStyle = glowColor;
          ctx.fillText(dot.glyph, head.x + 6, head.y - 3);
        }
        ctx.restore();
      }

      // Impact ripple at the Twin input pill
      if (elapsed > 240 && elapsed < totalMs) {
        const ip = (elapsed - 240) / (totalMs - 240);
        const rx = 20 + ip * Math.min(180, geometry.width * 0.34);
        const alpha = (1 - ip) * 0.4;
        ctx.beginPath();
        ctx.ellipse(geometry.endX, geometry.endY, rx, 12 + ip * 10, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${trailRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, geometry.width, geometry.height);
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [geometry]);

  if (!geometry) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}
