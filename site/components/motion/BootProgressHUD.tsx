"use client";

import counts from "../../../catalog/counts.json";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

export type BootHudMode = "boot" | "dawn" | "dusk";

type Stage = {
  min: number;
  label: string;
  glyph: "spark" | "search" | "wave" | "lock" | "ready";
};

const BOOT_STAGES: readonly Stage[] = [
  { min: 0, label: "Thinking..", glyph: "spark" },
  { min: 22, label: "Indexing..", glyph: "search" },
  { min: 48, label: "Warming..", glyph: "wave" },
  { min: 76, label: "Locking..", glyph: "lock" },
  { min: 96, label: "Ready.", glyph: "ready" },
];

const DAWN_STAGES: readonly Stage[] = [
  { min: 0, label: "Igniting..", glyph: "spark" },
  { min: 28, label: "Framing..", glyph: "wave" },
  { min: 65, label: "Decoding..", glyph: "search" },
  { min: 96, label: "Playbook.", glyph: "ready" },
];

const DUSK_STAGES: readonly Stage[] = [
  { min: 0, label: "Dimming..", glyph: "lock" },
  { min: 42, label: "Tracking..", glyph: "search" },
  { min: 92, label: "Back to hunt.", glyph: "ready" },
];

const FIELD_TIPS: readonly string[] = [
  `Describe any engineering or creative goal once — KnackHound searches ${counts.deliverable.toLocaleString("en-US")} deliverable skills (${counts.curated} curated) and says so when nothing fits.`,
  "Grab or flick any outer sphere above while modules hydrate, or enter Motion Playbook to toggle every canvas in full daylight.",
  "Every Playbook card previews instantly on hover and opens into a split-screen inspector with copy-ready Claude, Codex, and MCP prompts.",
  "Connect KnackHound straight to Claude Code, Cursor, Gemini, or Antigravity via MCP so your agent picks workflows deterministically.",
  "Use crisp monochrome intent verbs like debug, animate, benchmark, or audit in the hero prompt rail to preview live provider routing.",
];

// 5x5 pixel art coordinates matching retro terminal micro-sprites (reference UI pattern).
const GLYPH_CELLS: Record<Stage["glyph"], readonly [number, number][]> = {
  spark: [
    [2, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
    [2, 3],
    [2, 4],
  ],
  search: [
    [1, 0],
    [2, 0],
    [3, 0],
    [0, 1],
    [2, 1],
    [4, 1],
    [1, 2],
    [2, 2],
    [3, 2],
    [3, 3],
    [4, 4],
  ],
  wave: [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [0, 3],
    [1, 3],
  ],
  lock: [
    [0, 0],
    [1, 0],
    [3, 0],
    [4, 0],
    [0, 1],
    [4, 1],
    [2, 2],
    [0, 3],
    [4, 3],
    [0, 4],
    [1, 4],
    [3, 4],
    [4, 4],
  ],
  ready: [
    [4, 0],
    [3, 1],
    [4, 1],
    [0, 2],
    [2, 2],
    [1, 3],
    [2, 3],
  ],
};

function resolveStage(stages: readonly Stage[], progress: number): Stage {
  let current = stages[0];
  for (const s of stages) {
    if (progress >= s.min) current = s;
  }
  return current;
}

/**
 * Interactive 5-sphere damped Newton's Cradle with pointer drag & flick physics.
 * Outer spheres (0 and 4) swing freely; middle spheres transfer elastic impulse
 * and pulse the recessed center track channel as kinetic energy passes through.
 */
function NewtonsCradle({
  theme,
  compact,
  impulseSeed,
}: {
  theme: "night" | "day";
  compact?: boolean;
  impulseSeed?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");
  const gradSphereId = `${uid}-sphere`;
  const gradGlowId = `${uid}-glow`;

  const stateRef = useRef({
    // Angles in radians (+right, -left) for the two outer balls; middle 3 absorb tremor.
    leftAngle: -0.62,
    leftVel: 0,
    rightAngle: 0,
    rightVel: 0,
    tremor: 0,
    pulseSide: 0, // -1 left hit, +1 right hit
    dragging: null as "left" | "right" | null,
  });

  const wireRefs = useRef<(SVGLineElement | null)[]>([]);
  const ballRefs = useRef<(SVGGElement | null)[]>([]);
  const coreRef = useRef<SVGCircleElement>(null);

  const spacing = compact ? 22 : 28;
  const radius = compact ? 10.6 : 13.4;
  const ropeLen = compact ? 68 : 94;
  const barY = 12;
  const centerX = 140;
  const pivots = useMemo(
    () => [-2, -1, 0, 1, 2].map((i) => centerX + i * spacing),
    [spacing],
  );

  // Add subtle kinetic energy boost whenever boot stage advances.
  useEffect(() => {
    const s = stateRef.current;
    if (s.dragging) return;
    if (Math.abs(s.leftAngle) + Math.abs(s.rightAngle) + Math.abs(s.leftVel) + Math.abs(s.rightVel) < 0.08) {
      s.leftAngle = -0.46;
      s.leftVel = 0;
    }
  }, [impulseSeed]);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gravity = 28; // tuned for snappy editorial tempo
    let raf = 0;
    let last = performance.now();

    const syncDom = () => {
      const st = stateRef.current;
      const tremorPx = Math.sin(st.tremor * 28) * Math.min(1.4, Math.abs(st.tremor) * 0.5);
      for (let i = 0; i < 5; i++) {
        const px = pivots[i];
        let angle = 0;
        if (i === 0) angle = st.leftAngle;
        else if (i === 4) angle = st.rightAngle;
        else angle = tremorPx * 0.018 * (i - 2 === 0 ? 1 : 0.7);

        const bx = px + Math.sin(angle) * ropeLen;
        const by = barY + Math.cos(angle) * ropeLen;
        const wire = wireRefs.current[i];
        const ball = ballRefs.current[i];
        if (wire) {
          wire.setAttribute("x1", String(px));
          wire.setAttribute("y1", String(barY));
          wire.setAttribute("x2", bx.toFixed(2));
          wire.setAttribute("y2", by.toFixed(2));
        }
        if (ball) {
          ball.setAttribute("transform", `translate(${bx.toFixed(2)}, ${by.toFixed(2)})`);
        }
      }
      if (coreRef.current) {
        const energy = Math.min(1, Math.max(0.22, Math.abs(st.leftVel) * 0.28 + Math.abs(st.rightVel) * 0.28));
        const shift = st.pulseSide * Math.min(spacing * 0.78, Math.abs(st.tremor) * 3.5);
        coreRef.current.setAttribute("cx", (centerX + shift).toFixed(2));
        coreRef.current.setAttribute("opacity", energy.toFixed(2));
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (!reduced) {
        if (st.dragging !== "left") {
          const accL = -(gravity / (ropeLen / 16)) * Math.sin(st.leftAngle);
          st.leftVel = (st.leftVel + accL * dt) * 0.9965;
          st.leftAngle += st.leftVel * dt;
        }
        if (st.dragging !== "right") {
          const accR = -(gravity / (ropeLen / 16)) * Math.sin(st.rightAngle);
          st.rightVel = (st.rightVel + accR * dt) * 0.9965;
          st.rightAngle += st.rightVel * dt;
        }

        // Elastic Newton collision across stationary core balls.
        if (st.dragging !== "left" && st.leftAngle > 0 && st.leftVel > 0.02) {
          st.rightVel += st.leftVel * 0.975;
          st.tremor = st.leftVel;
          st.pulseSide = 1;
          st.leftAngle = 0;
          st.leftVel = -st.leftVel * 0.04;
        }
        if (st.dragging !== "right" && st.rightAngle < 0 && st.rightVel < -0.02) {
          st.leftVel += st.rightVel * 0.975;
          st.tremor = Math.abs(st.rightVel);
          st.pulseSide = -1;
          st.rightAngle = 0;
          st.rightVel = -st.rightVel * 0.04;
        }

        // Clamp soft resting overlap when left/right balls collide past rest.
        if (st.leftAngle > 0 && st.dragging !== "left") st.leftAngle = 0;
        if (st.rightAngle < 0 && st.dragging !== "right") st.rightAngle = 0;
        st.tremor *= 0.88;

        // Keep slight playful idle swing so the HUD stays alive during longer loads.
        const totalEnergy = Math.abs(st.leftAngle) + Math.abs(st.rightAngle) + Math.abs(st.leftVel) + Math.abs(st.rightVel);
        if (!st.dragging && totalEnergy < 0.04) {
          st.leftAngle = -0.34;
          st.leftVel = 0;
        }
      } else {
        st.leftAngle = -0.28;
        st.rightAngle = 0;
      }

      syncDom();
      raf = requestAnimationFrame(tick);
    };

    syncDom();
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pivots, ropeLen, spacing]);

  const toSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: centerX, y: barY + ropeLen };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 280,
      y: ((clientY - rect.top) / rect.height) * (compact ? 112 : 140),
    };
  }, [compact, ropeLen]);

  const flickSphere = useCallback((index: number, pointerX?: number) => {
    const st = stateRef.current;
    if (index <= 1) {
      st.leftAngle = Math.min(-0.38, st.leftAngle - 0.35);
      st.leftVel = -0.4;
    } else if (index >= 3) {
      st.rightAngle = Math.max(0.38, st.rightAngle + 0.35);
      st.rightVel = 0.4;
    } else {
      const side = pointerX !== undefined && pointerX < centerX ? -1 : 1;
      if (side < 0) st.leftAngle = -0.48;
      else st.rightAngle = 0.48;
    }
  }, []);

  const height = compact ? 112 : 140;
  const grooveY = barY + ropeLen;
  const grooveW = spacing * 1.65;

  return (
    <div className={`kh-cradle kh-cradle-${theme}`}>
      <svg
        ref={svgRef}
        className="kh-cradle-svg"
        viewBox={`0 0 280 ${height}`}
        role="img"
        aria-label="Interactive Newton's Cradle kinetic loader"
        onPointerMove={(e) => {
          const st = stateRef.current;
          if (!st.dragging) return;
          const pt = toSvgCoords(e.clientX, e.clientY);
          const pivotX = st.dragging === "left" ? pivots[0] : pivots[4];
          const raw = Math.atan2(pt.x - pivotX, Math.max(12, pt.y - barY));
          if (st.dragging === "left") {
            st.leftAngle = Math.max(-1.05, Math.min(-0.02, raw));
            st.leftVel = 0;
          } else {
            st.rightAngle = Math.min(1.05, Math.max(0.02, raw));
            st.rightVel = 0;
          }
        }}
        onPointerUp={() => {
          stateRef.current.dragging = null;
        }}
        onPointerCancel={() => {
          stateRef.current.dragging = null;
        }}
      >
        <defs>
          <radialGradient id={gradSphereId} cx="35%" cy="30%" r="68%">
            {theme === "day" ? (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#d9d4cb" />
                <stop offset="86%" stopColor="#9d968c" />
                <stop offset="100%" stopColor="#6f6960" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#f3eee4" />
                <stop offset="32%" stopColor="#a69f93" />
                <stop offset="76%" stopColor="#2e2a24" />
                <stop offset="100%" stopColor="#12100d" />
              </>
            )}
          </radialGradient>
          <radialGradient id={gradGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff5b1f" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ffc56b" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ff5b1f" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Recessed kinetic toggle track behind the middle spheres (inspo: Newton's Cradle switch) */}
        <rect
          className="kh-cradle-slot"
          x={centerX - grooveW / 2}
          y={grooveY - radius * 0.92}
          width={grooveW}
          height={radius * 1.84}
          rx={radius * 0.92}
        />
        <circle ref={coreRef} cx={centerX} cy={grooveY} r={radius * 0.72} fill={`url(#${gradGlowId})`} />

        {/* Top horizontal suspension rail */}
        <line
          className="kh-cradle-rail"
          x1={pivots[0] - 28}
          y1={barY}
          x2={pivots[4] + 28}
          y2={barY}
          strokeLinecap="round"
        />

        {pivots.map((px, i) => (
          <g key={px}>
            <line
              ref={(el) => {
                wireRefs.current[i] = el;
              }}
              className="kh-cradle-wire"
              x1={px}
              y1={barY}
              x2={px}
              y2={barY + ropeLen}
            />
            <rect className="kh-cradle-knot" x={px - 2} y={barY - 2} width={4} height={4} rx={1} />
          </g>
        ))}

        {pivots.map((px, i) => (
          <g
            key={`ball-${px}`}
            ref={(el) => {
              ballRefs.current[i] = el;
            }}
            className={i === 0 || i === 4 ? "kh-cradle-ball is-interactive" : "kh-cradle-ball"}
            transform={`translate(${px}, ${barY + ropeLen})`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (i === 0 || i === 4) {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch { /* ignore */ }
                stateRef.current.dragging = i === 0 ? "left" : "right";
                return;
              }
              flickSphere(i, toSvgCoords(e.clientX, e.clientY).x);
            }}
            onClick={() => flickSphere(i)}
          >
            <circle r={radius} fill={`url(#${gradSphereId})`} />
            <circle className="kh-cradle-rim" r={radius - 0.5} fill="none" />
            {(i === 0 || i === 4) && <circle r={2.2} cy={0} fill="#ff5b1f" opacity="0.88" />}
          </g>
        ))}
      </svg>
      <span className="kh-cradle-hint">Drag or tap spheres</span>
    </div>
  );
}

/**
 * Shared interactive boot/transition telemetry HUD:
 * 1) Interactive Newton's Cradle physics widget
 * 2) Pixel-sprite phase morph + horizontal shimmer text
 * 3) PUBG / Free Fire-style clickable cycling guidance tip directly above the rail
 * 4) Event-driven 00..100 numeric readout + glowing progress bar
 */
export function BootProgressHUD({
  mode,
  theme,
  progress,
  compact = false,
  onSkip,
}: {
  mode: BootHudMode;
  theme: "night" | "day";
  progress: number;
  compact?: boolean;
  onSkip?: () => void;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const stages = mode === "dawn" ? DAWN_STAGES : mode === "dusk" ? DUSK_STAGES : BOOT_STAGES;
  const stage = resolveStage(stages, pct);
  const cells = GLYPH_CELLS[stage.glyph];

  const [tipIndex, setTipIndex] = useState(() => (mode === "dawn" ? 2 : mode === "dusk" ? 3 : 0));

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % FIELD_TIPS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const paddedPct = String(pct).padStart(2, "0");

  return (
    <div
      className={`kh-hud kh-hud-${theme} ${compact ? "is-compact" : ""}`}
      data-mode={mode}
      role="status"
      aria-live="polite"
    >
      <div className="kh-hud-top">
        <span className="kh-hud-brand">
          <i className="kh-hud-dot" aria-hidden="true" />
          <span>{mode === "dawn" ? "Motion Playbook · Daylight" : mode === "dusk" ? "KnackHound · Night Hunt" : "KnackHound · System Boot"}</span>
        </span>
        {onSkip ? (
          <button type="button" className="kh-hud-skip" onClick={onSkip}>
            Skip <kbd>Esc</kbd>
          </button>
        ) : (
          <span className="kh-hud-channel">
            {mode === "dawn" ? "SOLAR SWEEP" : "RETURN TRACK"}
          </span>
        )}
      </div>

      <NewtonsCradle theme={theme} compact={compact} impulseSeed={stages.indexOf(stage)} />

      {/* Pixel-art micro-sprite + monospace shimmer phase indicator */}
      <div className="kh-hud-phase" key={stage.glyph}>
        <svg className="kh-pixel-sprite" viewBox="0 0 24 24" aria-hidden="true" data-glyph={stage.glyph}>
          {cells.map(([gx, gy], idx) => (
            <rect
              key={`${gx}-${gy}`}
              x={gx * 4 + 2}
              y={gy * 4 + 2}
              width="3.2"
              height="3.2"
              rx="0.6"
              style={{ animationDelay: `${(idx % 5) * 90}ms` }}
            />
          ))}
        </svg>
        <span className="kh-shimmer-label">{stage.label}</span>
      </div>

      {/* PUBG / Free Fire-inspired rotating guidance tip directly above the progress bar */}
      <button
        type="button"
        className="kh-hud-tip"
        onClick={() => setTipIndex((i) => (i + 1) % FIELD_TIPS.length)}
        title="Next field tip"
      >
        <span className="kh-hud-tip-head">
          <b>FIELD TIP {String(tipIndex + 1).padStart(2, "0")}/{String(FIELD_TIPS.length).padStart(2, "0")}</b>
          <em>Tap for next ↻</em>
        </span>
        <span className="kh-hud-tip-copy" key={tipIndex}>
          {FIELD_TIPS[tipIndex]}
        </span>
      </button>

      {/* Precision 00 -> 100 tabular readout + progress bar */}
      <div className="kh-hud-meter">
        <div className="kh-hud-meter-meta">
          <span className="kh-hud-meter-caption">
            {mode === "dawn"
              ? "Hydrating 182 live animations"
              : mode === "dusk"
                ? "Restoring dark workbench"
                : "Warming router & skill registry"}
          </span>
          <span className="kh-hud-pct">
            <strong>{paddedPct}</strong>
            <small>%</small>
          </span>
        </div>
        <div className="kh-hud-track" aria-hidden="true">
          <span className="kh-hud-fill" style={{ width: `${pct}%` }} />
          <span className="kh-hud-head" style={{ left: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
