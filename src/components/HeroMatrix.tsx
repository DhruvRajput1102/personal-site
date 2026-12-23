"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, Loader2, Sparkles } from "lucide-react";

export type NodeKind = "polaris" | "pillar" | "project" | "blog" | "life";
export type LinkStyle = "solid" | "dotted" | "curve" | "magnetic" | "laser";
export type ColorMode = "categorical" | "emerald";
export type RootShape = "sparkle" | "star8" | "compass" | "logpose";
export type RootLabel = "Polaris" | "North Star" | "Origin" | "Log Pose";

export interface MindMapSeedNode {
  label: string;
  href?: string;
  kind: Exclude<NodeKind, "polaris">;
  tier: 1 | 2 | 3;
}

interface LabConfig {
  linkStyle: LinkStyle;
  colorMode: ColorMode;
  rootShape: RootShape;
  rootLabel: RootLabel;
  needleTrack: boolean;
  gyroRings: boolean;
  sonarPulse: boolean;
  magneticPull: boolean;
  targetLock: boolean;
  nodeScale: number; // 0.6 .. 1.8
  density: number; // 0.5 .. 1.4
  radius: number; // 100 .. 320
  speed: number; // 0 .. 2.5
  intensity: number; // 0.2 .. 1.6
}

const ROOT_SHAPES: Array<{ id: RootShape; label: string }> = [
  { id: "sparkle", label: "4-Point" },
  { id: "star8", label: "8-Point" },
  { id: "compass", label: "Compass" },
  { id: "logpose", label: "Log Pose" },
];

const ROOT_LABELS: RootLabel[] = ["Log Pose", "Polaris", "North Star", "Origin"];

const LINK_STYLES: Array<{ id: LinkStyle; label: string }> = [
  { id: "solid", label: "Solid" },
  { id: "dotted", label: "Dotted" },
  { id: "curve", label: "Curve" },
  { id: "magnetic", label: "Magnetic" },
  { id: "laser", label: "Laser" },
];

const KIND_COLORS: Record<
  NodeKind,
  { darkRgb: string; lightRgb: string; label: string }
> = {
  polaris: { darkRgb: "167, 243, 208", lightRgb: "0, 108, 76", label: "Origin" },
  pillar: { darkRgb: "74, 222, 168", lightRgb: "0, 108, 76", label: "Core" },
  project: { darkRgb: "56, 189, 248", lightRgb: "2, 132, 199", label: "Projects" },
  blog: { darkRgb: "251, 191, 36", lightRgb: "217, 119, 6", label: "Writing" },
  life: { darkRgb: "167, 139, 250", lightRgb: "124, 58, 237", label: "Life" },
};

interface GraphNode {
  bx: number;
  by: number;
  x: number;
  y: number;
  label: string;
  href?: string;
  kind: NodeKind;
  tier: 0 | 1 | 2 | 3;
  phase: number;
  speed: number;
  radius: number;
  spawnDelay: number;
}

export function HeroMatrix({
  name,
  location,
  mindMapSeeds,
}: {
  name: string;
  location: string;
  mindMapSeeds: MindMapSeedNode[];
}) {
  const router = useRouter();
  const heroRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerRef = React.useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const genesisStartRef = React.useRef<number | null>(null);
  const sonarRipplesRef = React.useRef<Array<{ start: number }>>([]);
  const graphNodesRef = React.useRef<GraphNode[]>([]);
  const hoveredHrefRef = React.useRef<string | null>(null);
  const [cursorStyle, setCursorStyle] = React.useState<"default" | "pointer">("default");

  const [config] = React.useState<LabConfig>({
    linkStyle: "laser",
    colorMode: "categorical",
    rootShape: "star8",
    rootLabel: "Origin",
    needleTrack: false,
    gyroRings: true,
    sonarPulse: false,
    magneticPull: true,
    targetLock: true,
    nodeScale: 1.0,
    density: 1.4,
    radius: 200,
    speed: 1.3,
    intensity: 1.6,
  });
  const configRef = React.useRef<LabConfig>(config);
  configRef.current = config;

  const [prompt, setPrompt] = React.useState("");
  const [reply, setReply] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const triggerGenesis = React.useCallback(() => {
    const now = performance.now();
    genesisStartRef.current = now;
    if (configRef.current.sonarPulse) {
      sonarRipplesRef.current.push({ start: now });
    }
  }, []);

  React.useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let graphNodes: GraphNode[] = [];
    let graphEdges: Array<[number, number]> = [];

    const buildScene = () => {
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const dens = configRef.current.density;
      const polarisX = width * 0.5;
      const polarisY = width < 640 ? Math.max(138, height * 0.16) : Math.max(88, height * 0.12);

      graphNodes = [
        {
          bx: polarisX,
          by: polarisY,
          x: polarisX,
          y: polarisY,
          label: "Polaris · Dhruv",
          kind: "polaris",
          tier: 0,
          phase: 0,
          speed: 0.0004,
          radius: 5.4,
          spawnDelay: 0,
        },
      ];

      const visibleCount = Math.max(
        6,
        Math.min(mindMapSeeds.length, Math.round(mindMapSeeds.length * dens)),
      );
      const visibleSeeds = mindMapSeeds.slice(0, visibleCount);
      const total = visibleSeeds.length;

      for (let i = 0; i < total; i++) {
        const seed = visibleSeeds[i];
        const angle = (i / total) * Math.PI * 2 - Math.PI / 2 + (i % 2 === 0 ? 0.08 : -0.08);
        const stagger = i % 2 === 0 ? 1.0 : 0.88;
        const rx =
          (seed.tier === 1
            ? width * 0.34
            : seed.tier === 2
              ? width * 0.41
              : width * 0.45) * stagger;
        const ry =
          (seed.tier === 1
            ? height * 0.31
            : seed.tier === 2
              ? height * 0.38
              : height * 0.43) * stagger;

        const bx = Math.min(width - 80, Math.max(80, width * 0.5 + Math.cos(angle) * rx));
        const by = Math.min(height - 56, Math.max(86, height * 0.52 + Math.sin(angle) * ry));

        graphNodes.push({
          bx,
          by,
          x: bx,
          y: by,
          label: seed.label,
          href: seed.href,
          kind: seed.kind,
          tier: seed.tier,
          phase: i * 0.7,
          speed: 0.0004 + (i % 5) * 0.0001,
          radius: seed.tier === 1 ? 4.5 : seed.tier === 2 ? 3.7 : 3.2,
          spawnDelay: seed.tier === 1 ? 0.14 : seed.tier === 2 ? 0.36 : 0.58,
        });
      }

      graphEdges = [];
      for (let i = 1; i < graphNodes.length; i++) {
        if (graphNodes[i].tier === 1) graphEdges.push([0, i]);
      }
      for (let i = 1; i < graphNodes.length; i++) {
        let links = 0;
        for (let j = i + 1; j < graphNodes.length; j++) {
          const d = Math.hypot(
            graphNodes[i].bx - graphNodes[j].bx,
            graphNodes[i].by - graphNodes[j].by,
          );
          if (d < Math.min(width, height) * 0.35 && links < 3) {
            graphEdges.push([i, j]);
            links++;
          }
        }
        if (links === 0 && i > 1) {
          graphEdges.push([i, 1 + (i % Math.max(1, Math.min(4, graphNodes.length - 1)))]);
        }
      }
      graphNodesRef.current = graphNodes;
    };

    const getRgbForKind = (kind: NodeKind, isDark: boolean) => {
      if (configRef.current.colorMode === "emerald") {
        return isDark ? "52, 211, 153" : "0, 108, 76";
      }
      const entry = KIND_COLORS[kind];
      return isDark ? entry.darkRgb : entry.lightRgb;
    };

    const drawEdge = (
      na: GraphNode,
      nb: GraphNode,
      edgeIdx: number,
      edgeProx: number,
      vis: number,
      isDark: boolean,
      time: number,
    ) => {
      const { linkStyle, intensity, speed } = configRef.current;
      const rgb = getRgbForKind(nb.kind, isDark);

      const strokeColor =
        edgeProx > 0.05
          ? `rgba(${rgb}, ${Math.min(0.95, (0.26 + edgeProx * 0.68) * intensity) * vis})`
          : isDark
            ? `rgba(${rgb}, ${0.14 * vis})`
            : `rgba(${rgb}, ${0.2 * vis})`;

      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = edgeProx > 0.05 ? 1.15 + edgeProx * 1.1 : 1;

      if (linkStyle === "dotted") {
        ctx.setLineDash([3, 5]);
        if (!reducedMotion) {
          ctx.lineDashOffset = -(time * 0.015 * speed);
        }
      }

      if (linkStyle === "solid" || linkStyle === "dotted") {
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      } else if (linkStyle === "curve") {
        const mx = (na.x + nb.x) * 0.5;
        const my = (na.y + nb.y) * 0.5;
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const sign = edgeIdx % 2 === 0 ? 1 : -1;
        const cx = mx - dy * 0.14 * sign;
        const cy = my + dx * 0.14 * sign;

        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.quadraticCurveTo(cx, cy, nb.x, nb.y);
        ctx.stroke();
      } else if (linkStyle === "magnetic") {
        const mx = (na.x + nb.x) * 0.5;
        const my = (na.y + nb.y) * 0.5;
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        for (const sign of [-1, 1]) {
          const cx = mx - dy * 0.22 * sign;
          const cy = my + dx * 0.22 * sign;
          ctx.beginPath();
          ctx.moveTo(na.x, na.y);
          ctx.quadraticCurveTo(cx, cy, nb.x, nb.y);
          ctx.stroke();
        }
      } else if (linkStyle === "laser") {
        if (edgeProx > 0.1) {
          ctx.shadowColor = `rgba(${rgb}, ${0.75 * intensity})`;
          ctx.shadowBlur = 10 * intensity;
        }
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();

        // Traveling laser pulse dot along the edge
        if (!reducedMotion) {
          const t = ((time * 0.0007 * Math.max(0.4, speed) + edgeIdx * 0.17) % 1 + 1) % 1;
          const px = na.x + (nb.x - na.x) * t;
          const py = na.y + (nb.y - na.y) * t;
          ctx.beginPath();
          ctx.arc(px, py, 1.8 + edgeProx * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, (0.45 + edgeProx * 0.55) * intensity) * vis})`;
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const { radius, speed, intensity, nodeScale: sizeMult } = configRef.current;
      const pointer = pointerRef.current;

      let genesisT = 1;
      if (genesisStartRef.current !== null && !reducedMotion) {
        const elapsed = (time - genesisStartRef.current) / 2200;
        if (elapsed >= 1) {
          genesisStartRef.current = null;
          genesisT = 1;
        } else {
          genesisT = Math.max(0, elapsed);
        }
      }

      const root = graphNodes[0];
      if (!root) return;

      const nodeVis = new Array<number>(graphNodes.length).fill(1);
      for (let i = 0; i < graphNodes.length; i++) {
        const n = graphNodes[i];
        const drift = reducedMotion ? 0 : speed;
        const amp = n.tier === 0 ? 2 : 9;
        const driftX = Math.cos(time * n.speed * drift + n.phase) * amp;
        const driftY = Math.sin(time * n.speed * 1.1 * drift + n.phase) * amp;

        if (genesisT < 1 && n.tier > 0) {
          const localP = Math.min(1, Math.max(0, (genesisT - n.spawnDelay) / 0.38));
          const eased = 1 - Math.pow(1 - localP, 3);
          nodeVis[i] = eased;
          n.x = root.x + (n.bx + driftX - root.x) * eased;
          n.y = root.y + (n.by + driftY - root.y) * eased;
        } else {
          n.x += (n.bx + driftX - n.x) * 0.1;
          n.y += (n.by + driftY - n.y) * 0.1;
        }
      }

      const nodeProx = graphNodes.map((n, i) => {
        if (!pointer.active || nodeVis[i] < 0.25) return 0;
        const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        return d < radius ? 1 - d / radius : 0;
      });

      let bestHref: string | null = null;
      let bestNodeIdx: number | null = null;
      let bestDist = 30;
      if (pointer.active) {
        for (let i = 0; i < graphNodes.length; i++) {
          const n = graphNodes[i];
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          if (d < bestDist && (n.href || n.tier === 0)) {
            bestDist = d;
            bestNodeIdx = i;
            bestHref = n.tier === 0 ? "__polaris__" : n.href ?? null;
          }
        }
      }
      if (hoveredHrefRef.current !== bestHref) {
        hoveredHrefRef.current = bestHref;
        setCursorStyle(bestHref ? "pointer" : "default");
      }

      // Magnetic Pull on root node (tier 0)
      if (configRef.current.magneticPull && pointer.active && !reducedMotion) {
        const dx = pointer.x - root.x;
        const dy = pointer.y - root.y;
        const d = Math.hypot(dx, dy);
        if (d < radius * 1.4 && d > 1) {
          const pull = (1 - d / (radius * 1.4)) * 12;
          root.x += (dx / d) * pull * 0.2;
          root.y += (dy / d) * pull * 0.2;
        }
      }

      // Target Lock beam from root to hovered node
      if (
        configRef.current.targetLock &&
        bestNodeIdx !== null &&
        bestNodeIdx !== 0
      ) {
        const targetNode = graphNodes[bestNodeIdx];
        const rgb = getRgbForKind(targetNode.kind, isDark);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(root.x, root.y);
        ctx.lineTo(targetNode.x, targetNode.y);
        ctx.strokeStyle = `rgba(${rgb}, ${Math.min(0.9, 0.55 * intensity)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        if (!reducedMotion) ctx.lineDashOffset = -(time * 0.03 * speed);
        ctx.shadowColor = `rgba(${rgb}, 0.7)`;
        ctx.shadowBlur = 10 * intensity;
        ctx.stroke();
        ctx.restore();
      }

      // Sonar Pulse ripples from root
      if (configRef.current.sonarPulse && sonarRipplesRef.current.length > 0) {
        const rootRgb = getRgbForKind("polaris", isDark);
        sonarRipplesRef.current = sonarRipplesRef.current.filter((rip) => {
          const age = (time - rip.start) / 1400;
          if (age >= 1) return false;
          const rRadius = age * Math.max(width, height) * 0.65;
          const alpha = (1 - age) * 0.55;
          ctx.save();
          ctx.beginPath();
          ctx.arc(root.x, root.y, rRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${rootRgb}, ${alpha})`;
          ctx.lineWidth = 2 * (1 - age) + 0.5;
          ctx.stroke();
          ctx.restore();
          return true;
        });
      }

      for (let eIdx = 0; eIdx < graphEdges.length; eIdx++) {
        const [a, b] = graphEdges[eIdx];
        const vis = Math.min(nodeVis[a], nodeVis[b]);
        if (vis <= 0.02) continue;
        const edgeProx = Math.max(nodeProx[a], nodeProx[b]);
        drawEdge(graphNodes[a], graphNodes[b], eIdx, edgeProx, vis, isDark, time);
      }

      ctx.font = "500 10.5px var(--font-jetbrains-mono), ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      for (let i = 0; i < graphNodes.length; i++) {
        const n = graphNodes[i];
        const vis = nodeVis[i];
        if (vis <= 0.02) continue;
        const p = nodeProx[i];
        const rgb = getRgbForKind(n.kind, isDark);

        ctx.save();
        const r = n.radius * sizeMult * (1 + p * 0.65 * intensity) * vis;

        if (n.tier === 0) {
          const shape = configRef.current.rootShape;
          const glowAlpha = (isDark ? 0.95 : 0.65) * intensity;
          ctx.shadowColor = isDark
            ? `rgba(167, 243, 208, ${Math.min(1, glowAlpha)})`
            : `rgba(${rgb}, ${Math.min(1, glowAlpha)})`;
          ctx.shadowBlur = 24 * intensity;
          ctx.strokeStyle = isDark ? "rgba(236, 253, 245, 0.95)" : `rgba(${rgb}, 0.95)`;
          ctx.fillStyle = isDark ? "#ecfdf5" : `rgb(${rgb})`;

          // Dotted Gyro / Astrolabe rings matching laser pulse dots
          if (configRef.current.gyroRings) {
            const rotBase = reducedMotion ? 0 : time * 0.0009 * (speed + 0.3) * (1 + p * 1.4);
            for (const ringCfg of [
              { r: 20 * sizeMult, count: 12, dotR: 1.5, dir: 1, alpha: 0.65 },
              { r: 27 * sizeMult, count: 16, dotR: 1.1, dir: -1, alpha: 0.42 },
            ]) {
              ctx.save();
              ctx.translate(n.x, n.y);
              ctx.rotate(rotBase * ringCfg.dir);
              ctx.fillStyle = isDark
                ? `rgba(167, 243, 208, ${Math.min(1, ringCfg.alpha + p * 0.35)})`
                : `rgba(${rgb}, ${Math.min(1, ringCfg.alpha + p * 0.35)})`;
              for (let d = 0; d < ringCfg.count; d++) {
                const a = (d / ringCfg.count) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * ringCfg.r, Math.sin(a) * ringCfg.r, ringCfg.dotR, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          }

          // Determine needle target angle (Target Lock -> hovered node, or Needle Track -> cursor)
          let needleAngle = -Math.PI / 2 + Math.sin(time * 0.0012 * speed) * 0.22;
          if (
            configRef.current.targetLock &&
            bestNodeIdx !== null &&
            bestNodeIdx !== 0
          ) {
            const tn = graphNodes[bestNodeIdx];
            needleAngle = Math.atan2(tn.y - n.y, tn.x - n.x);
          } else if (configRef.current.needleTrack && pointer.active) {
            needleAngle = Math.atan2(pointer.y - n.y, pointer.x - n.x);
          }

          if (shape === "sparkle") {
            const ray = (16 + p * 12) * intensity;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(n.x - ray, n.y);
            ctx.lineTo(n.x + ray, n.y);
            ctx.moveTo(n.x, n.y - ray);
            ctx.lineTo(n.x, n.y + ray);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
            ctx.fill();
          } else if (shape === "star8") {
            const outer = (14 + p * 7) * sizeMult;
            const inner = outer * 0.32;
            // Outer white-emerald star
            ctx.beginPath();
            for (let k = 0; k < 16; k++) {
              const ang = (k * Math.PI) / 8;
              const rad = k % 2 === 0 ? (k % 4 === 0 ? outer : outer * 0.68) : inner;
              const sx = n.x + Math.cos(ang) * rad;
              const sy = n.y + Math.sin(ang) * rad;
              if (k === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();

            // Bright white-hot star core
            if (isDark) {
              ctx.beginPath();
              ctx.arc(n.x, n.y, 3.2 * sizeMult, 0, Math.PI * 2);
              ctx.fillStyle = "#ffffff";
              ctx.shadowColor = "rgba(255, 255, 255, 0.95)";
              ctx.shadowBlur = 16 * intensity;
              ctx.fill();
            }
          } else if (shape === "compass") {
            const ringR = (11 + p * 4) * sizeMult;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(n.x, n.y, ringR, 0, Math.PI * 2);
            ctx.stroke();
            // Cardinal needle pointing North
            ctx.beginPath();
            ctx.moveTo(n.x, n.y - ringR + 2);
            ctx.lineTo(n.x + 3.5, n.y);
            ctx.lineTo(n.x, n.y + ringR - 2);
            ctx.lineTo(n.x - 3.5, n.y);
            ctx.closePath();
            ctx.fill();
          } else {
            // Log Pose: glass dome ring + floating magnetic needle tracking cursor
            const domeR = (12 + p * 4) * sizeMult;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(n.x, n.y, domeR, 0, Math.PI * 2);
            ctx.stroke();
            // Subtle inner glass arc
            ctx.beginPath();
            ctx.arc(n.x, n.y, domeR * 0.68, -Math.PI * 0.85, -Math.PI * 0.25);
            ctx.strokeStyle = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,108,76,0.45)";
            ctx.lineWidth = 1;
            ctx.stroke();

            const nx = Math.cos(needleAngle) * (domeR * 0.78);
            const ny = Math.sin(needleAngle) * (domeR * 0.78);
            ctx.beginPath();
            ctx.moveTo(n.x - nx * 0.45, n.y - ny * 0.45);
            ctx.lineTo(n.x + nx, n.y + ny);
            ctx.strokeStyle = `rgb(${rgb})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);

          if (p > 0.05) {
            ctx.fillStyle = isDark && n.kind === "pillar" ? "#6ee7b7" : `rgb(${rgb})`;
            ctx.shadowColor = `rgba(${rgb}, ${Math.min(1, (isDark ? 0.9 : 0.55) * intensity)})`;
            ctx.shadowBlur = 18 * intensity;
          } else {
            ctx.fillStyle = `rgba(${rgb}, ${(isDark ? 0.6 : 0.66) * vis})`;
          }
          ctx.fill();
        }

        const displayLabel =
          n.tier === 0 ? `${configRef.current.rootLabel} · Dhruv` : n.label;
        const labelAlpha =
          n.tier === 0
            ? 0.94
            : p > 0.05
              ? Math.min(1, (0.55 + p * 0.45) * intensity) * vis
              : (isDark ? 0.38 : 0.58) * vis;

        ctx.fillStyle = isDark
          ? `rgba(244, 244, 245, ${labelAlpha})`
          : `rgba(9, 9, 11, ${labelAlpha})`;
        const labelOffset = n.tier === 0 ? 18 : r + 5;
        ctx.fillText(n.href && p > 0.3 ? `${displayLabel} ↗` : displayLabel, n.x + labelOffset, n.y);
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    buildScene();
    if (reducedMotion) {
      render(0);
    } else {
      rafId = requestAnimationFrame(render);
    }

    const handleResize = () => buildScene();
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [config.density, mindMapSeeds]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const hero = heroRef.current;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    hoveredHrefRef.current = null;
    setCursorStyle("default");
  };

  const handleHeroClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button, input, form")) return;

    let target = hoveredHrefRef.current;

    // On mobile touchscreens there is no prior pointermove, so hit-test the tap directly
    if (!target && heroRef.current) {
      const rect = heroRef.current.getBoundingClientRect();
      const tapX = e.clientX - rect.left;
      const tapY = e.clientY - rect.top;
      let bestDist = 40;
      for (const n of graphNodesRef.current) {
        if (!n.href && n.tier !== 0) continue;
        // Check distance to node dot and slightly to the right (where its label sits)
        const dDot = Math.hypot(n.x - tapX, n.y - tapY);
        const dLabel = Math.hypot(n.x + 32 - tapX, n.y - tapY);
        const d = Math.min(dDot, dLabel);
        if (d < bestDist) {
          bestDist = d;
          target = n.tier === 0 ? "__polaris__" : n.href ?? null;
        }
      }
    }

    if (target === "__polaris__") {
      triggerGenesis();
    } else if (target) {
      router.push(target);
    }
  };

  const handleQuickAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = prompt.trim() || "What makes Dhruv stand out?";
    if (isLoading) return;

    setIsLoading(true);
    setError(null);
    setReply("");

    try {
      let sid = "";
      let prevMsgs: Array<{ id: string; role: "user" | "assistant"; content: string }> = [];
      try {
        const raw = sessionStorage.getItem("dhruv_twin_session_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            sessionId?: string;
            messages?: Array<{ id: string; role: "user" | "assistant"; content: string }>;
          };
          sid = parsed.sessionId || "";
          if (Array.isArray(parsed.messages)) prevMsgs = parsed.messages;
        }
      } catch {
        // ignore
      }
      if (!sid) {
        sid =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? `sess_${crypto.randomUUID()}`
            : `sess_${Date.now()}`;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          messages: [{ role: "user", content: question }],
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Unable to reach the AI Digital Twin right now.");
      }

      if (!res.body) throw new Error("Empty response stream.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setReply(accumulated);
      }

      try {
        const base =
          prevMsgs.length > 0
            ? prevMsgs
            : [
                {
                  id: "welcome",
                  role: "assistant" as const,
                  content:
                    "Hi! I'm **Dhruv's AI Digital Twin**. Ask me about his career journey, Power BI & reconciliation work, WMS UAT experience, what he's learning right now, or ask me to **notify Dhruv directly** with your message.",
                },
              ];
        sessionStorage.setItem(
          "dhruv_twin_session_v1",
          JSON.stringify({
            sessionId: sid,
            messages: [
              ...base,
              { id: `user-${Date.now()}`, role: "user", content: question },
              { id: `assistant-${Date.now() + 1}`, role: "assistant", content: accumulated },
            ],
          }),
        );
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      ref={heroRef}
      id="hero"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleHeroClick}
      style={{ borderBottom: "1px dashed var(--grid-line)", cursor: cursorStyle }}
      className="relative -mt-24 flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pt-24 pb-16 sm:-mt-20 sm:px-6 sm:pt-20"
    >
      {/* Full-viewport 60fps Mind Map Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Tight radial clear vignette behind center text only (keeps top/bottom nodes 100% un-dimmed) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 380px 190px at 50% 50%, color-mix(in srgb, var(--surface-bg) 86%, transparent) 0%, transparent 100%)",
        }}
      />

      {/* Centered Open Typography & Liquid Glass Twin Bar */}
      <div className="relative z-10 mx-auto w-full max-w-4xl space-y-6 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={triggerGenesis}
            title="Click to animate how the Mind Map grows from a single guiding point"
            className="liquid-glass-accent m3-ease inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] font-semibold"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {config.rootShape === "logpose" ? (
                <>
                  <circle cx="12" cy="12" r="8" />
                  <path d="M12 12 L15 7" strokeLinecap="round" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                </>
              ) : config.rootShape === "compass" ? (
                <>
                  <circle cx="12" cy="12" r="8" />
                  <polygon points="12,5 14.5,12 12,19 9.5,12" fill="currentColor" stroke="none" />
                </>
              ) : (
                <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" fill="currentColor" stroke="none" />
              )}
            </svg>
            <span>{config.rootLabel} · Replay Growth</span>
          </button>

          <div
            className="liquid-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono text-[11px]"
            style={{ color: "var(--ink-muted)" }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--emerald)" }}
              aria-hidden="true"
            />
            <span>{location.replace(", Canada", "")} · Billing, Data &amp; Practical AI</span>
          </div>
        </div>

        <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
          {name}
        </h1>

        <p
          className="mx-auto max-w-2xl text-base leading-relaxed sm:text-lg"
          style={{ color: "var(--ink-muted)" }}
        >
          Turning messy operational workflows into clear Power BI dashboards, traceable WMS
          systems, and Gemini-powered automation.
        </p>

        {/* Liquid Glass Inline AI Twin Prompt Bar */}
        <form
          onSubmit={handleQuickAsk}
          className="liquid-glass mx-auto flex max-w-xl items-center gap-2 rounded-full p-1.5 transition-shadow focus-within:ring-2 focus-within:ring-accent/50"
        >
          <Sparkles
            className="ml-3.5 h-4 w-4 shrink-0"
            style={{ color: "var(--emerald)" }}
            aria-hidden="true"
          />
          <input
            type="text"
            autoComplete="off"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Dhruv's AI Digital Twin anything…"
            aria-label="Ask Dhruv's AI Digital Twin"
            className="w-full bg-transparent px-1 py-2.5 text-sm outline-none focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            style={{ color: "var(--ink)" }}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="m3-ease inline-flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-70 sm:text-sm"
            style={{
              backgroundColor: "var(--emerald)",
              color: "var(--on-emerald)",
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Asking
              </>
            ) : (
              <>
                Ask
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/projects"
            className="liquid-glass m3-ease rounded-full px-5 py-2 text-xs font-semibold hover:opacity-90 sm:text-sm"
            style={{ color: "var(--ink)" }}
          >
            Explore Projects
          </Link>
          <Link
            href="/about"
            className="liquid-glass-accent m3-ease rounded-full px-5 py-2 font-mono text-xs font-semibold"
          >
            ★ 2025 Employee of the Year
          </Link>
        </div>

        {error ? (
          <div
            className="mx-auto max-w-xl rounded-2xl px-4 py-3 text-left text-xs"
            style={{
              backgroundColor: "var(--surface-container)",
              border: "1px solid var(--line)",
              color: "var(--ink-muted)",
            }}
          >
            {error}
          </div>
        ) : null}

        {reply ? (
          <div
            className="mx-auto max-w-xl space-y-2 rounded-3xl px-5 py-4 text-left text-xs leading-relaxed sm:text-sm"
            style={{
              backgroundColor: "var(--emerald-container)",
              color: "var(--on-emerald-container)",
            }}
          >
            <div className="whitespace-pre-wrap">{reply}</div>
            <div className="pt-1">
              <Link
                href="/chat"
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold underline-offset-4 hover:underline"
              >
                Continue in full AI Twin chat
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {/* Subtle Scroll Cue */}
      <a
        href="#statement"
        aria-label="Scroll to statement"
        className="liquid-glass m3-ease absolute bottom-6 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full opacity-75 hover:opacity-100"
        style={{ color: "var(--ink-muted)" }}
      >
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      </a>
    </section>
  );
}
