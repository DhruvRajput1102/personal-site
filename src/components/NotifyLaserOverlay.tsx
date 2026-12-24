"use client";

import * as React from "react";

export interface BeamGeometry {
  width: number;
  height: number;
  cardBox: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  startX: number;
  startY: number;
  bellX: number;
  bellY: number;
}

interface NotifyLaserOverlayProps {
  geometry: BeamGeometry | null;
  bellButtonRef: React.RefObject<HTMLButtonElement | null>;
  onImpact?: () => void;
  onComplete?: () => void;
}

interface DustParticle {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  size: number;
  bright: boolean;
  twinkle: number;
  done: boolean;
  homingBoost: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
}

interface Shockwave {
  r: number;
  maxR: number;
  alpha: number;
  lineW: number;
}

const TOTAL_DURATION_MS = 2400;
const FLIGHT_MS = TOTAL_DURATION_MS * 0.62;
const GRAVITY = 2.2;
const SWIRL = 1.6;
const STAR_START_R = 4.5;
const STAR_IMPACT_R = 16.0;
const GREEN_TAIL_LEN = 0.56;
const WHITE_TAIL_LEN = 0.28;
const STARDUST_COUNT = 72;

function drawPolaris(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rot: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 === 0 ? (i % 4 === 0 ? outerR : outerR * 0.52) : innerR;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function NotifyLaserOverlay({
  geometry,
  bellButtonRef,
  onImpact,
  onComplete,
}: NotifyLaserOverlayProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const onImpactRef = React.useRef(onImpact);
  const onCompleteRef = React.useRef(onComplete);
  onImpactRef.current = onImpact;
  onCompleteRef.current = onComplete;

  React.useEffect(() => {
    if (!geometry) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bellEl = bellButtonRef.current;
    const resetBellStyles = () => {
      if (!bellEl) return;
      bellEl.style.transform = "";
      bellEl.style.boxShadow = "";
      bellEl.style.filter = "";
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(geometry.width * dpr));
    canvas.height = Math.max(1, Math.floor(geometry.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains("dark");
    const emRgb = isDark ? "52, 211, 153" : "0, 108, 76";
    const mintRgb = isDark ? "110, 231, 183" : "16, 185, 129";
    const coreTailRgb = isDark ? "244, 255, 250" : "255, 255, 255";
    const starFill = isDark ? "#ffffff" : "#004d36";
    const starShadow = isDark ? "#34d399" : "#006c4c";
    const dustBrightFill = isDark ? "#ffffff" : "#004d36";
    const dustMintFill = isDark ? "#6ee7b7" : "#006c4c";

    const ctrlX = Math.min(
      geometry.width - 24,
      geometry.startX + Math.min(75, geometry.width * 0.16),
    );
    const ctrlY = Math.max(18, geometry.startY - Math.min(90, geometry.height * 0.22));

    const cometPos = (u: number) => {
      const inv = 1 - u;
      return {
        x: inv * inv * geometry.startX + 2 * inv * u * ctrlX + u * u * geometry.bellX,
        y: inv * inv * geometry.startY + 2 * inv * u * ctrlY + u * u * geometry.bellY,
      };
    };

    const starRadiusAt = (u: number) =>
      STAR_START_R + (STAR_IMPACT_R - STAR_START_R) * Math.pow(u, 1.35);

    const dust: DustParticle[] = Array.from({ length: STARDUST_COUNT }, (_, i) => {
      const x = geometry.cardBox.left + Math.random() * geometry.cardBox.width;
      const y = geometry.cardBox.top + Math.random() * geometry.cardBox.height;
      const dx = x - geometry.startX;
      const dy = y - geometry.startY;
      const d = Math.hypot(dx, dy) || 1;
      return {
        x,
        y,
        px: x,
        py: y,
        vx: (dx / d) * (0.45 + Math.random() * 0.95),
        vy: (dy / d) * (0.35 + Math.random() * 0.8) - 0.35,
        size: 0.9 + Math.random() * 1.9,
        bright: i % 3 === 0,
        twinkle: Math.random() * Math.PI * 2,
        done: false,
        homingBoost: 0.85 + Math.random() * 0.45,
      };
    });

    const embers: Spark[] = [];
    const sparks: Spark[] = [];
    const shockwaves: Shockwave[] = [];
    let bellEnergy = 0;
    let bellPhase = 0;
    let impacted = false;
    let mergeFlash = 0;

    const hitBell = (power: number, sparkCount: number) => {
      bellEnergy = Math.min(1.6, bellEnergy + power);
      bellPhase = 0;
      if (power >= 0.8) {
        shockwaves.push({ r: 6, maxR: 56, alpha: 0.92, lineW: 2.5 });
        shockwaves.push({ r: 4, maxR: 34, alpha: 0.72, lineW: 1.4 });
      } else {
        shockwaves.push({ r: 5, maxR: 22, alpha: 0.45, lineW: 1.0 });
      }
      for (let i = 0; i < sparkCount; i++) {
        const ang = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.45;
        const spd = 1.4 + Math.random() * (2.0 + power * 2.2);
        sparks.push({
          x: geometry.bellX,
          y: geometry.bellY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          r: 1.0 + Math.random() * 1.6,
        });
      }
    };

    const drawTail = (
      u: number,
      tailFade: number,
      lengthParam: number,
      rgbaFn: (alpha: number) => string,
      widthMult: number,
    ) => {
      if (lengthParam <= 0.01 || tailFade <= 0.01 || u <= 0.005) return;
      const segs = 24;
      const activeLen = lengthParam * tailFade;
      for (let s = 0; s < segs; s++) {
        const u1 = Math.max(0, u - (s / segs) * activeLen);
        const u2 = Math.max(0, u - ((s + 1) / segs) * activeLen);
        if (u1 <= u2) continue;
        const p1 = cometPos(u1);
        const p2 = cometPos(u2);
        const frac = 1 - s / segs;
        const localR = starRadiusAt(u1);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = rgbaFn(frac * frac * tailFade);
        ctx.lineWidth = Math.max(0.6, frac * localR * widthMult);
        ctx.lineCap = "round";
        ctx.stroke();
      }
    };

    const startTime = performance.now();
    let lastNow = startTime;
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(34, now - lastNow) / 16.67;
      lastNow = now;
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, geometry.width, geometry.height);

      const p = Math.min(1, elapsed / FLIGHT_MS);
      const u = Math.pow(p, 2.45);
      const head = cometPos(u);
      const curStarR = starRadiusAt(u);

      // 1. Stardust particles: merge into moving star OR keep chasing & crash into Bell
      const postImpact = impacted;
      const targetX = postImpact ? geometry.bellX : head.x;
      const targetY = postImpact ? geometry.bellY : head.y;
      const pullRamp = Math.pow(Math.min(1, p / 0.45), 1.3);
      const baseGrav = (0.14 + GRAVITY * 0.25) * (postImpact ? 1.85 : pullRamp);
      const swirlNow = postImpact ? SWIRL * 0.12 : SWIRL * 0.16 * (1 - p * 0.45);

      for (const d of dust) {
        if (d.done) continue;
        d.px = d.x;
        d.py = d.y;

        const dx = targetX - d.x;
        const dy = targetY - d.y;
        const dist = Math.hypot(dx, dy) || 1;
        const hitRadius = postImpact ? 11 : Math.max(7, curStarR * 0.68);

        if (dist < hitRadius) {
          d.done = true;
          if (postImpact) {
            hitBell(0.14, 2);
          } else {
            mergeFlash = Math.min(1, mergeFlash + 0.08);
          }
          continue;
        }

        const nx = dx / dist;
        const ny = dy / dist;
        const boost = postImpact
          ? Math.min(3.2, 1.3 + (elapsed - FLIGHT_MS) / 280) * d.homingBoost
          : Math.min(2.5, 48 / Math.max(18, dist)) * d.homingBoost;

        d.vx += (nx * baseGrav * boost - ny * swirlNow) * dt;
        d.vy += (ny * baseGrav * boost + nx * swirlNow) * dt;

        const damp = Math.pow(postImpact ? 0.94 : 0.915, dt);
        d.vx *= damp;
        d.vy *= damp;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        const bellProx = Math.max(0, 1 - Math.hypot(geometry.bellX - d.x, geometry.bellY - d.y) / 220);
        const pSize = d.size * (0.85 + bellProx * 0.75);
        const tw = 0.58 + 0.42 * Math.sin(now * 0.02 + d.twinkle);

        if (Math.hypot(d.vx, d.vy) > 2.2) {
          ctx.beginPath();
          ctx.moveTo(d.px - d.vx * 1.1, d.py - d.vy * 1.1);
          ctx.lineTo(d.x, d.y);
          ctx.strokeStyle = d.bright
            ? `rgba(${coreTailRgb}, ${(0.65 * tw).toFixed(2)})`
            : `rgba(${emRgb}, ${(0.72 * tw).toFixed(2)})`;
          ctx.lineWidth = pSize * 1.1;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        ctx.save();
        ctx.globalAlpha = tw;
        ctx.shadowColor = starShadow;
        ctx.shadowBlur = d.bright ? 9 : 5;
        ctx.fillStyle = d.bright ? dustBrightFill : dustMintFill;
        ctx.beginPath();
        ctx.arc(d.x, d.y, pSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. 3D Polaris Star + Independent Green & White Comet Tails
      if (!impacted) {
        const visibility = Math.min(1, p / 0.18);
        const tailFade = Math.min(1, Math.max(0, (p - 0.14) / 0.24));

        drawTail(
          u,
          tailFade,
          GREEN_TAIL_LEN,
          (aVal) => `rgba(${emRgb}, ${(aVal * 0.84).toFixed(3)})`,
          0.72,
        );
        drawTail(
          u,
          tailFade,
          WHITE_TAIL_LEN,
          (aVal) => `rgba(${coreTailRgb}, ${(aVal * 0.96).toFixed(3)})`,
          0.28,
        );

        if (tailFade > 0.2 && p < 0.97) {
          for (let k = 0; k < 2; k++) {
            embers.push({
              x: head.x + (Math.random() - 0.5) * curStarR * 0.5,
              y: head.y + (Math.random() - 0.5) * curStarR * 0.5,
              vx: (Math.random() - 0.5) * 0.65,
              vy: 0.25 + Math.random() * 0.45,
              life: 1,
              r: 0.8 + (curStarR / 16) * 1.4,
            });
          }
        }

        mergeFlash *= Math.pow(0.88, dt);
        const drawR = curStarR * visibility * (1 + mergeFlash * 0.14);
        if (drawR > 0.5) {
          const haloR = drawR * 2.5;
          const rg = ctx.createRadialGradient(head.x, head.y, 0.5, head.x, head.y, haloR);
          rg.addColorStop(0, isDark ? "rgba(255, 255, 255, 0.96)" : "rgba(255, 255, 255, 0.85)");
          rg.addColorStop(0.35, `rgba(${mintRgb}, ${(0.58 * visibility).toFixed(2)})`);
          rg.addColorStop(1, `rgba(${emRgb}, 0)`);
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(head.x, head.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.shadowColor = starShadow;
          ctx.shadowBlur = 12 + drawR * 1.2;
          ctx.fillStyle = starFill;
          drawPolaris(ctx, head.x, head.y, drawR, drawR * 0.24, p * 3.4);
          ctx.restore();
        }

        if (p >= 0.985) {
          impacted = true;
          hitBell(1.35, 16);
          onImpactRef.current?.();
        }
      }

      // 3. Comet embers
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.life -= 0.03 * dt;
        if (e.life <= 0) {
          embers.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = e.life;
        ctx.fillStyle = e.life > 0.45 ? dustBrightFill : dustMintFill;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * e.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Physical Bell shake, scale kick, and emerald glow/flicker
      if (bellEl) {
        if (bellEnergy > 0.01) {
          bellPhase += 0.95 * dt;
          bellEnergy *= Math.pow(0.92, dt);
          const rotDeg = Math.sin(bellPhase * 2.5) * Math.min(26, bellEnergy * 20);
          const scale = 1 + Math.min(0.24, bellEnergy * 0.16);
          const flicker = 0.65 + 0.35 * Math.abs(Math.sin(bellPhase * 3.6));
          bellEl.style.transform = `rotate(${rotDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          bellEl.style.boxShadow = `0 0 ${Math.round(14 + bellEnergy * 24 * flicker)}px rgba(${emRgb}, ${(0.88 * flicker).toFixed(2)}), inset 0 0 8px rgba(255,255,255,0.55)`;
          bellEl.style.filter = `brightness(${(1 + bellEnergy * 0.35 * flicker).toFixed(2)})`;
        } else {
          resetBellStyles();
        }
      }

      // 5. Bell impact shockwaves & sparks
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 2.1 * dt;
        sw.alpha -= 0.042 * dt;
        if (sw.alpha <= 0 || sw.r > sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(geometry.bellX, geometry.bellY, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${mintRgb}, ${sw.alpha.toFixed(2)})`;
        ctx.lineWidth = sw.lineW;
        ctx.stroke();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 0.08 * dt;
        sp.life -= 0.042 * dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.shadowColor = starShadow;
        ctx.shadowBlur = 8;
        ctx.fillStyle = sp.life > 0.5 ? dustBrightFill : dustMintFill;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (elapsed < TOTAL_DURATION_MS * 1.05) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, geometry.width, geometry.height);
        resetBellStyles();
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      resetBellStyles();
    };
  }, [geometry, bellButtonRef]);

  if (!geometry) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}
