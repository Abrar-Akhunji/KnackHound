"use client";

import { useEffect, useRef } from "react";

const NODE_COUNT = 7;
const INTERACTIVE_SELECTOR = "a, button, input, select, textarea, [data-cursor], [role='tab']";

function describeTarget(target: Element | null) {
  if (!target) return null;
  const el = target.closest(INTERACTIVE_SELECTOR);
  if (!el) return null;
  const tag =
    el.tagName === "A"
      ? "LINK"
      : el.tagName === "INPUT"
        ? "INPUT"
        : el.tagName === "BUTTON"
          ? "BUTTON"
          : el.getAttribute("role")?.toUpperCase() || "ITEM";
  const primaryWord = el
    .querySelector(".kh-submit-words > span:first-child, .nav-label > span:first-child")
    ?.textContent?.trim();
  const aria = el.getAttribute("aria-label")?.split(/[—·:]/)[0]?.trim();
  const raw =
    el.getAttribute("data-cursor-label") ||
    aria ||
    primaryWord ||
    el.textContent?.trim() ||
    el.getAttribute("placeholder") ||
    el.getAttribute("data-cursor") ||
    "TARGET";
  const slug = raw
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-]/g, "")
    .toUpperCase()
    .slice(0, 18);
  const state = el.hasAttribute("disabled")
    ? "DISABLED"
    : el.getAttribute("data-cursor")?.toUpperCase() || "READY";
  return { tag, slug: slug || "ACTION", state };
}

/**
 * Vision-tracking reticle cursor + tethered physics trail + telemetry HUD,
 * rendered exclusively on the Discover (/) page for fine pointers.
 */
export function TelemetryCursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const stateDotRef = useRef<HTMLSpanElement>(null);
  const stateTextRef = useRef<HTMLSpanElement>(null);
  const coordsRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<(SVGLineElement | null)[]>([]);
  const boxesRef = useRef<(SVGRectElement | null)[]>([]);
  const coresRef = useRef<(SVGRectElement | null)[]>([]);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = rootRef.current;
    if (!root || !fine.matches || reduced.matches) return;

    let visible = false;
    let raf = 0;
    let lastTime = 0;
    const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45, vx: 0, vy: 0 };
    const reticle = { x: pointer.x, y: pointer.y };
    const nodes = Array.from({ length: NODE_COUNT }, () => ({ x: pointer.x, y: pointer.y }));
    let activeTarget: ReturnType<typeof describeTarget> = null;
    let lastRawTarget: Element | null = null;

    const show = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      root.dataset.visible = next ? "true" : "false";
    };

    const updateHudText = (speed: number, lagDist: number) => {
      const nx = Math.max(0, Math.min(0.999, pointer.x / Math.max(1, window.innerWidth)));
      const ny = Math.max(0, Math.min(0.999, pointer.y / Math.max(1, window.innerHeight)));
      if (coordsRef.current) {
        coordsRef.current.textContent = `X.${nx.toFixed(3).slice(2)} Y.${ny.toFixed(3).slice(2)}`;
      }
      const normSpeed = Math.min(1, speed / 24);
      const lag = Math.min(0.99, Math.max(0.03, lagDist / 36 + normSpeed * 0.42));
      const confidence = activeTarget ? 0.96 : Math.max(0.72, 0.91 - normSpeed * 0.14);
      const accel = Math.min(0.99, normSpeed * 0.85);
      const focus = activeTarget ? 0.92 : Math.max(0.04, 0.24 - normSpeed * 0.16);
      const intensity = activeTarget ? 0.95 : Math.min(0.99, 0.42 + normSpeed * 0.52);

      if (metricsRef.current) {
        metricsRef.current.textContent =
          `L .${lag.toFixed(2).slice(2)} C .${confidence.toFixed(2).slice(2)} ` +
          `A .${accel.toFixed(2).slice(2)} F .${focus.toFixed(2).slice(2)} I .${intensity.toFixed(2).slice(2)}`;
      }
      if (stateTextRef.current && stateDotRef.current) {
        const modeLabel = activeTarget
          ? `${activeTarget.state}-${confidence.toFixed(2)}`
          : normSpeed > 0.35
            ? `HUNTING-${confidence.toFixed(2)}`
            : `TRACKING-${confidence.toFixed(2)}`;
        stateTextRef.current.textContent = modeLabel;
        stateDotRef.current.dataset.mode = activeTarget
          ? activeTarget.state === "DISABLED"
            ? "alert"
            : "locked"
          : normSpeed > 0.35
            ? "hunting"
            : "tracking";
      }
      if (targetRef.current) {
        if (activeTarget) {
          targetRef.current.hidden = false;
          targetRef.current.textContent = `▸ ${activeTarget.tag}-${activeTarget.slug} · ${activeTarget.state}`;
        } else {
          targetRef.current.hidden = true;
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = lastTime ? Math.min(34, now - lastTime) : 16;
      lastTime = now;
      const follow = 1 - Math.exp(-dt / 32);

      reticle.x += (pointer.x - reticle.x) * follow;
      reticle.y += (pointer.y - reticle.y) * follow;

      let maxNodeDelta = 0;
      for (let i = 0; i < NODE_COUNT; i++) {
        const node = nodes[i];
        const stiffness = 1 - Math.exp(-dt / (30 + i * 18));
        const scatterAngle = 2.4 + i * 0.65;
        const speedSpread = Math.min(16, Math.hypot(pointer.vx, pointer.vy) * 0.42);
        const radius = 5 + i * 3.1 + speedSpread;
        const tx = reticle.x + Math.cos(scatterAngle) * radius - pointer.vx * (0.28 * (i + 1));
        const ty = reticle.y + Math.sin(scatterAngle) * radius - pointer.vy * (0.28 * (i + 1));
        const dx = (tx - node.x) * stiffness;
        const dy = (ty - node.y) * stiffness;
        node.x += dx;
        node.y += dy;
        maxNodeDelta = Math.max(maxNodeDelta, Math.hypot(tx - node.x, ty - node.y));

        const line = linesRef.current[i];
        if (line) {
          const anchorX = i === 0 ? reticle.x - 10 : i % 2 === 0 ? reticle.x - 8 : nodes[i - 1].x;
          const anchorY = i === 0 ? reticle.y + 8 : i % 2 === 0 ? reticle.y + 6 : nodes[i - 1].y;
          line.setAttribute("x1", anchorX.toFixed(1));
          line.setAttribute("y1", anchorY.toFixed(1));
          line.setAttribute("x2", node.x.toFixed(1));
          line.setAttribute("y2", node.y.toFixed(1));
        }
        const size = i < 2 ? 6 : i < 5 ? 4.5 : 3;
        const box = boxesRef.current[i];
        if (box) {
          box.setAttribute("x", (node.x - size / 2).toFixed(1));
          box.setAttribute("y", (node.y - size / 2).toFixed(1));
          box.setAttribute("width", String(size));
          box.setAttribute("height", String(size));
        }
        const core = coresRef.current[i];
        if (core) {
          core.setAttribute("x", (node.x - 1).toFixed(1));
          core.setAttribute("y", (node.y - 1).toFixed(1));
        }
      }

      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${reticle.x.toFixed(1)}px, ${reticle.y.toFixed(1)}px, 0)`;
        reticleRef.current.dataset.locked = activeTarget ? "true" : "false";
      }

      if (hudRef.current) {
        const flipLeft = reticle.x > window.innerWidth - 250;
        const flipDown = reticle.y < 110;
        hudRef.current.dataset.flipX = flipLeft ? "true" : "false";
        hudRef.current.dataset.flipY = flipDown ? "true" : "false";
        hudRef.current.style.transform = `translate3d(${reticle.x.toFixed(1)}px, ${reticle.y.toFixed(1)}px, 0)`;
      }

      const speed = Math.hypot(pointer.vx, pointer.vy);
      const lagDist = Math.hypot(pointer.x - reticle.x, pointer.y - reticle.y);
      updateHudText(speed, lagDist);

      pointer.vx *= 0.84;
      pointer.vy *= 0.84;
      const settled = speed < 0.08 && lagDist < 0.25 && maxNodeDelta < 0.35;
      if (!settled) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const schedule = () => {
      if (!raf && visible && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        show(false);
        return;
      }
      if (!visible) {
        reticle.x = event.clientX;
        reticle.y = event.clientY;
        nodes.forEach((n) => {
          n.x = event.clientX;
          n.y = event.clientY;
        });
        show(true);
      }
      pointer.vx = event.clientX - pointer.x;
      pointer.vy = event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;

      const rawTarget = event.target instanceof Element ? event.target : null;
      if (rawTarget !== lastRawTarget) {
        lastRawTarget = rawTarget;
        activeTarget = describeTarget(rawTarget);
        const speed = Math.hypot(pointer.vx, pointer.vy);
        const lagDist = Math.hypot(pointer.x - nodes[NODE_COUNT - 1].x, pointer.y - nodes[NODE_COUNT - 1].y);
        updateHudText(speed, lagDist);
      }
      schedule();
    };

    const onLeave = () => {
      show(false);
      activeTarget = null;
      lastRawTarget = null;
      lastTime = 0;
    };

    const onDown = () => {
      if (reticleRef.current) reticleRef.current.dataset.pressed = "true";
      schedule();
    };

    const onUp = () => {
      if (reticleRef.current) reticleRef.current.dataset.pressed = "false";
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className="kh-telemetry-cursor" data-visible="false" aria-hidden="true">
      <svg className="kh-cursor-tethers" width="100%" height="100%">
        {Array.from({ length: NODE_COUNT }, (_, i) => (
          <g key={i} opacity={Math.max(0.18, 0.85 - i * 0.1)}>
            <line
              ref={(el) => {
                linesRef.current[i] = el;
              }}
              stroke={i < 2 ? "rgba(255, 91, 31, 0.6)" : "rgba(243, 238, 228, 0.32)"}
              strokeWidth="0.9"
            />
            <rect
              ref={(el) => {
                boxesRef.current[i] = el;
              }}
              fill="rgba(13, 12, 10, 0.85)"
              stroke={i < 2 ? "#f3eee4" : "rgba(243, 238, 228, 0.55)"}
              strokeWidth="0.9"
            />
            {i < 3 && (
              <rect
                ref={(el) => {
                  coresRef.current[i] = el;
                }}
                width="2"
                height="2"
                fill="#ff5b1f"
              />
            )}
          </g>
        ))}
      </svg>

      <div ref={reticleRef} className="kh-cursor-reticle" data-locked="false" data-pressed="false">
        <svg viewBox="0 0 28 28" width="28" height="28">
          <path d="M1.5 8V1.5H8M20 1.5H26.5V8M26.5 20V26.5H20M8 26.5H1.5V20" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      </div>

      <div ref={hudRef} className="kh-cursor-hud" data-flip-x="false" data-flip-y="false">
        <svg className="kh-cursor-leader" viewBox="0 0 24 22" width="24" height="22">
          <polyline points="0,21 9,9 23,9" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
        <div className="kh-cursor-readout">
          <div className="kh-cursor-badge">
            <span ref={stateDotRef} className="kh-cursor-dot" data-mode="tracking" />
            <span ref={stateTextRef}>TRACKING-0.84</span>
          </div>
          <div ref={coordsRef} className="kh-cursor-coords">X.500 Y.450</div>
          <div ref={metricsRef} className="kh-cursor-metrics">L .04 C .84 A .00 F .24 I .42</div>
          <div ref={targetRef} className="kh-cursor-target" hidden />
        </div>
      </div>
    </div>
  );
}
