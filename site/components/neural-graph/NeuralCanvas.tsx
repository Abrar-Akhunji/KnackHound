"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Domain, Skill } from "@/lib/registry";

type NeuralCanvasProps = {
  skills: Skill[];
  domains: Domain[];
  query: string;
  zoom: number;
  showLabels: boolean;
  showEdges: boolean;
  showSatellites: boolean;
  rotating?: boolean;
  focusDomain?: string | null;
  onSelect: (skill: Skill) => void;
  onDomainFocus: (domain: string) => void;
  onZoomChange: (zoom: number) => void;
};

type Node = {
  key: string;
  label: string;
  kind: "hub" | "skill";
  domain: string;
  skill?: Skill;
  x: number;
  y: number;
  z: number;
  phase: number;
  size: number;
  matched: boolean;
};

type Projected = {
  node: Node;
  sx: number;
  sy: number;
  scale: number;
  depth: number;
};

const HUB_LABELS: Record<string, string> = {
  orchestrator: "Orchestrator",
  planning: "Planning",
  architecture: "Architecture",
  "engineering-ops": "Engineering Ops",
  "ui-ux": "UI / UX",
  frontend: "Frontend",
  mobile: "Mobile",
  "backend-api": "Backend & API",
  "security-bug-bounty": "Security",
  automations: "Automations",
  "scraping-leads": "Scraping",
  "social-media": "Social",
  media: "Media",
  "agent-tooling": "Agent Tooling",
};

function mulberry32(seed: number) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function matches(skill: Skill, query: string) {
  if (!query) return true;
  const needle = query.toLowerCase();
  return [skill.id, skill.displayName, skill.description, ...skill.capabilities]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

export function NeuralCanvas({
  skills,
  domains,
  query,
  zoom,
  showLabels,
  showEdges,
  showSatellites,
  rotating = true,
  focusDomain,
  onSelect,
  onDomainFocus,
  onZoomChange,
}: NeuralCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rotation = useRef({ yaw: 0.35, pitch: -0.12 });
  const drag = useRef({ active: false, x: 0, y: 0, moved: 0 });
  const hovered = useRef<Node | null>(null);
  const screen = useRef<Projected[]>([]);
  const zoomRef = useRef(zoom);
  const smoothZoom = useRef(zoom);
  const rotatingRef = useRef(rotating);
  rotatingRef.current = rotating;
  const centered = useRef<Node | null>(null);
  const camera = useRef({ x: 0, y: 0 });
  const visibleRef = useRef(true);
  const settingsRef = useRef({ showLabels, showEdges, showSatellites });
  const sizeRef = useRef({ width: 800, height: 620, dpr: 1 });

  zoomRef.current = zoom;
  settingsRef.current = { showLabels, showEdges, showSatellites };

  const nodes = useMemo(() => {
    const random = mulberry32(225);
    const hubs: Node[] = domains.map((domain, index) => {
      const count = Math.max(domains.length, 1);
      const offset = 2 / count;
      const increment = Math.PI * (3 - Math.sqrt(5));
      const y = index * offset - 1 + offset / 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const phi = index * increment;
      return {
        key: `hub:${domain.id}`,
        label: HUB_LABELS[domain.id] ?? domain.name,
        kind: "hub",
        domain: domain.id,
        x: Math.cos(phi) * radius * 220,
        y: y * 220,
        z: Math.sin(phi) * radius * 220,
        phase: random() * Math.PI * 2,
        size: 5.5,
        matched: true,
      };
    });

    const hubByDomain = new Map(hubs.map((hub) => [hub.domain, hub]));
    const satellites: Node[] = skills.map((skill) => {
      const hub = hubByDomain.get(skill.domain) ?? hubs[0];
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      const distance = 58 + random() * 92;
      return {
        key: `skill:${skill.id}`,
        label: skill.displayName,
        kind: "skill",
        domain: skill.domain,
        skill,
        x: hub.x + Math.sin(phi) * Math.cos(theta) * distance,
        y: hub.y + Math.cos(phi) * distance * 0.8,
        z: hub.z + Math.sin(phi) * Math.sin(theta) * distance,
        phase: random() * Math.PI * 2,
        size: 1.5 + random() * 1.9,
        matched: matches(skill, query),
      };
    });

    return { hubs, satellites, all: [...hubs, ...satellites] };
  }, [skills, domains, query]);

  useEffect(() => {
    centered.current = focusDomain
      ? (nodes.hubs.find((node) => node.domain === focusDomain) ?? null)
      : null;
  }, [focusDomain, nodes]);

  const pick = useCallback((x: number, y: number) => {
    const candidates = screen.current;
    for (let index = candidates.length - 1; index >= 0; index -= 1) {
      const entry = candidates[index];
      if (
        !entry.node.matched ||
        (entry.node.kind === "skill" && !settingsRef.current.showSatellites)
      )
        continue;
      const radius = Math.max(8, entry.node.size * entry.scale + 7);
      const dx = entry.sx - x;
      const dy = entry.sy - y;
      if (dx * dx + dy * dy <= radius * radius) return entry.node;
    }
    return null;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    let previousTime = 0;
    const intersection = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    intersection.observe(wrap);
    const particles = new Map<
      string,
      { x: number; y: number; z: number; vx: number; vy: number; vz: number }
    >();
    nodes.all.forEach((node) =>
      particles.set(node.key, {
        x: node.x,
        y: node.y,
        z: node.z,
        vx: 0,
        vy: 0,
        vz: 0,
      }),
    );

    const draw = (time: number) => {
      if (!visibleRef.current || document.hidden) {
        previousTime = time;
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(2, previousTime ? (time - previousTime) / 16.67 : 1);
      previousTime = time;
      if (
        !drag.current.active &&
        !hovered.current &&
        !centered.current &&
        !reduce &&
        rotatingRef.current
      )
        rotation.current.yaw += 0.0007 * dt;
      smoothZoom.current +=
        (zoomRef.current - smoothZoom.current) * (reduce ? 1 : 0.14);
      const { width, height, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const perspective = 820;
      const { yaw, pitch } = rotation.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const scaleFactor = Math.min(width, height) / 620;
      const active = hovered.current;

      const projected: Projected[] = [];
      const centerNode = centered.current;
      if (centerNode) {
        const x = centerNode.x * cosY - centerNode.z * sinY;
        const z = centerNode.x * sinY + centerNode.z * cosY;
        const y = centerNode.y * cosP - z * sinP;
        const depth = centerNode.y * sinP + z * cosP;
        const focusScale =
          (perspective / (perspective + depth)) *
          scaleFactor *
          smoothZoom.current;
        camera.current.x +=
          (-x * focusScale - camera.current.x) * (reduce ? 1 : 0.09);
        camera.current.y +=
          (-y * focusScale - camera.current.y) * (reduce ? 1 : 0.09);
      } else {
        camera.current.x *= 0.9;
        camera.current.y *= 0.9;
      }
      // Concentric projection rings provide orientation without claiming extra relationships.
      ctx.strokeStyle = "rgba(255,255,255,0.045)";
      ctx.lineWidth = 0.7;
      [130, 210, 290].forEach((radius) => {
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          radius * scaleFactor,
          radius * scaleFactor * 0.68,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      });
      for (const node of nodes.all) {
        if (node.kind === "skill" && !showSatellites) continue;
        const moving = !reduce && rotatingRef.current;
        const drift = moving ? Math.sin(time * 0.00035 + node.phase) * 9 : 0;
        const particle = particles.get(node.key)!;
        const target = {
          x: node.x + drift * 0.6,
          y: node.y + (moving ? Math.cos(time * 0.00028 + node.phase) * 7 : 0),
          z: node.z + drift * 0.4,
        };
        if (reduce) {
          particle.x = target.x;
          particle.y = target.y;
          particle.z = target.z;
        } else {
          particle.vx =
            (particle.vx + (target.x - particle.x) * 0.035 * dt) * 0.82;
          particle.vy =
            (particle.vy + (target.y - particle.y) * 0.035 * dt) * 0.82;
          particle.vz =
            (particle.vz + (target.z - particle.z) * 0.035 * dt) * 0.82;
          particle.x += particle.vx * dt;
          particle.y += particle.vy * dt;
          particle.z += particle.vz * dt;
        }
        const { x: x0, y: y0, z: z0 } = particle;

        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y1 = y0 * cosP - z1 * sinP;
        const z2 = y0 * sinP + z1 * cosP;
        const depth = perspective + z2;
        if (depth < 120) continue;
        const scale = (perspective / depth) * scaleFactor * smoothZoom.current;
        projected.push({
          node,
          sx: cx + x1 * scale + camera.current.x,
          sy: cy + y1 * scale + camera.current.y,
          scale,
          depth: z2,
        });
      }

      projected.sort((a, b) => b.depth - a.depth);
      screen.current = projected;

      const hubFor = new Map(
        nodes.hubs.map((hub) => [
          hub.domain,
          projected.find((p) => p.node === hub),
        ]),
      );

      if (showEdges) {
        for (const entry of projected) {
          if (entry.node.kind !== "skill") continue;
          const hub = hubFor.get(entry.node.domain);
          if (!hub) continue;
          const node = entry.node;
          const highlighted =
            active?.key === node.key || active?.domain === node.domain;
          const alpha = !node.matched ? 0.02 : highlighted ? 0.42 : 0.08;
          ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
          ctx.lineWidth = node.matched ? 0.7 : 0.4;
          ctx.beginPath();
          ctx.moveTo(hub.sx, hub.sy);
          ctx.lineTo(entry.sx, entry.sy);
          ctx.stroke();
        }
      }

      for (const entry of projected) {
        const { node, sx, sy, scale } = entry;
        const isHover = active?.key === node.key;
        const pulse =
          !reduce &&
          rotatingRef.current &&
          node.kind === "skill" &&
          node.matched &&
          query
            ? 0.55 + 0.45 * Math.sin(time * 0.005 + node.phase)
            : 1;
        const baseAlpha = node.kind === "hub" ? 1 : 0.65;
        const alpha = (!node.matched ? 0.1 : baseAlpha) * pulse;
        const radius = Math.max(0.8, node.size * scale * (isHover ? 1.8 : 1));

        if (node.kind === "hub") {
          ctx.shadowColor = "rgba(255,255,255,0.65)";
          ctx.shadowBlur = isHover ? 22 : 12;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.shadowColor = "rgba(255,255,255,0.9)";
          ctx.shadowBlur = isHover || (query && node.matched) ? 16 : 4;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          if (query && node.matched && !isHover) {
            ctx.strokeStyle = `rgba(255,255,255,${0.28 * pulse})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.arc(sx, sy, radius + 4 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        if (
          (node.kind === "hub" && settingsRef.current.showLabels) ||
          isHover
        ) {
          ctx.font =
            node.kind === "hub"
              ? "10px ui-monospace, SFMono-Regular, Menlo, monospace"
              : "9px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillStyle =
            node.kind === "hub"
              ? "rgba(255,255,255,0.86)"
              : "rgba(255,255,255,0.95)";
          const label =
            node.kind === "hub" ? node.label.toUpperCase() : node.label;
          ctx.fillText(label, sx + radius + 6, sy - (isHover ? 7 : 0));

          if (isHover) {
            ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.fillStyle = "rgba(161,161,170,0.9)";
            ctx.fillText(
              node.kind === "hub" ? "click to focus domain" : node.domain,
              sx + radius + 6,
              sy + 6,
            );
          }
        }
      }

      if (active && active.kind === "skill") {
        const entry = projected.find((item) => item.node.key === active.key);
        if (entry) {
          const widthBox = 210;
          const heightBox = 44;
          const x = Math.min(
            Math.max(entry.sx - widthBox / 2, 8),
            width - widthBox - 8,
          );
          const y = Math.max(entry.sy - 70, 8);
          ctx.fillStyle = "rgba(9,9,11,0.92)";
          ctx.strokeStyle = "rgba(255,255,255,0.16)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x, y, widthBox, heightBox, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(active.label.slice(0, 28), x + 10, y + 17);
          ctx.fillStyle = "rgba(161,161,170,0.9)";
          ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(active.domain, x + 10, y + 31);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();
    };
  }, [nodes, query, showEdges, showSatellites]);

  return (
    <div ref={wrapRef} className="neural-wrap">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        role="img"
        aria-label={`Interactive constellation of ${skills.length} skills across ${domains.length} domains`}
        onPointerDown={(event) => {
          drag.current = {
            active: true,
            x: event.clientX,
            y: event.clientY,
            moved: 0,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;

          if (drag.current.active) {
            const dx = event.clientX - drag.current.x;
            const dy = event.clientY - drag.current.y;
            drag.current.moved += Math.abs(dx) + Math.abs(dy);
            rotation.current.yaw += dx * 0.005;
            rotation.current.pitch = Math.max(
              -1.1,
              Math.min(1.1, rotation.current.pitch + dy * 0.004),
            );
            drag.current.x = event.clientX;
            drag.current.y = event.clientY;
            event.currentTarget.style.cursor = "grabbing";
            return;
          }

          const node = pick(x, y);
          hovered.current = node;
          event.currentTarget.style.cursor = node ? "pointer" : "grab";
        }}
        onPointerUp={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          const node = pick(x, y);
          const wasClick = drag.current.moved < 6;
          drag.current.active = false;
          event.currentTarget.style.cursor = node ? "pointer" : "grab";
          if (wasClick && node) {
            centered.current = node;
            if (node.kind === "skill" && node.skill) onSelect(node.skill);
            else onDomainFocus(node.domain);
          }
        }}
        onPointerCancel={() => {
          drag.current.active = false;
          hovered.current = null;
        }}
        onPointerLeave={() => {
          drag.current.active = false;
          hovered.current = null;
        }}
      />
    </div>
  );
}
