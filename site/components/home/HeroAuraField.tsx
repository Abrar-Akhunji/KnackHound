"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };

/**
 * Interactive 3-color radial gradient aura (dark #0d0c0a, blaze #ff5b1f, warm white #f3eee4)
 * paired with a reactive dot-matrix field that responds smoothly to pointer movement.
 */
export function HeroAuraField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !host || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let gap = 32;
    let cols = 0;
    let rows = 0;
    let heat = new Float32Array(0);
    let raf = 0;
    let last = 0;
    let visible = true;
    let idleSince = 0;
    let pointer: Point | null = null;
    const focus: Point = { x: 0, y: 0 };
    const trail: Point[] = [];
    const trailLimit = 36;

    const syncCssFocus = (x: number, y: number) => {
      if (!width || !height) return;
      const px = Math.max(8, Math.min(92, (x / width) * 100));
      const py = Math.max(8, Math.min(88, (y / height) * 100));
      host.style.setProperty("--mx", `${px.toFixed(2)}%`);
      host.style.setProperty("--my", `${py.toFixed(2)}%`);
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = width < 640 ? 26 : 32;
      cols = Math.ceil(width / gap) + 1;
      rows = Math.ceil(height / gap) + 1;
      heat = new Float32Array(cols * rows);
      focus.x = width * 0.5;
      focus.y = height * 0.34;
      trail.length = 0;
      syncCssFocus(focus.x, focus.y);
    };

    const wander = (now: number): Point => {
      const t = now / 1000;
      return {
        x: width * (0.5 + 0.24 * Math.sin(t * 0.42) + 0.06 * Math.cos(t * 1.15)),
        y: height * (0.36 + 0.16 * Math.sin(t * 0.65 + 0.9)),
      };
    };

    const step = (now: number, dt: number) => {
      const activePointer = pointer && now - idleSince < 2800 ? pointer : null;
      const target = activePointer ?? wander(now);
      const spring = 1 - Math.exp(-dt / (activePointer ? 85 : 280));
      focus.x += (target.x - focus.x) * spring;
      focus.y += (target.y - focus.y) * spring;
      syncCssFocus(focus.x, focus.y);

      const tail = trail[trail.length - 1];
      if (!tail || Math.hypot(tail.x - focus.x, tail.y - focus.y) > 6) {
        trail.push({ x: focus.x, y: focus.y });
        if (trail.length > trailLimit) trail.shift();
      }

      const cool = Math.exp(-dt / 1200);
      for (let i = 0; i < heat.length; i++) heat[i] *= cool;

      const reach = 128;
      const c0 = Math.max(0, Math.floor((focus.x - reach) / gap));
      const c1 = Math.min(cols - 1, Math.ceil((focus.x + reach) / gap));
      const r0 = Math.max(0, Math.floor((focus.y - reach) / gap));
      const r1 = Math.min(rows - 1, Math.ceil((focus.y + reach) / gap));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const dist = Math.hypot(c * gap - focus.x, r * gap - focus.y);
          if (dist < reach) {
            const energy = 1 - dist / reach;
            heat[r * cols + c] = Math.max(heat[r * cols + c], energy * energy);
          }
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Faint ambient grid in warm paper tone.
      ctx.fillStyle = "rgba(243, 238, 228, 0.11)";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (heat[r * cols + c] <= 0.03) {
            ctx.fillRect(c * gap - 0.75, r * gap - 0.75, 1.5, 1.5);
          }
        }
      }

      // Energized dots shift from blaze orange (#ff5b1f) to warm paper white (#f3eee4) at peak.
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = heat[r * cols + c];
          if (v <= 0.03) continue;
          const size = 1.6 + v * 2.8;
          const g = Math.round(91 + v * 147);
          const b = Math.round(31 + v * 197);
          ctx.fillStyle = `rgba(255, ${g}, ${b}, ${0.22 + v * 0.7})`;
          ctx.fillRect(c * gap - size / 2, r * gap - size / 2, size, size);
        }
      }

      if (trail.length > 2) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < trail.length; i++) {
          const share = i / trail.length;
          ctx.strokeStyle =
            share > 0.78
              ? `rgba(243, 238, 228, ${(share - 0.5) * 0.5})`
              : `rgba(255, 91, 31, ${share * 0.42})`;
          ctx.lineWidth = 0.6 + share * 1.9;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.stroke();
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(48, now - last) : 16;
      last = now;
      step(now, dt);
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || reduced.matches) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const still = () => {
      for (let i = 0; i < 60; i++) step(i * 45, 45);
      syncCssFocus(width * 0.5, height * 0.34);
      draw();
    };

    resize();
    if (reduced.matches) still();
    else start();

    const sizeObs = new ResizeObserver(() => {
      resize();
      if (reduced.matches) still();
    });
    sizeObs.observe(canvas);

    const viewObs = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    viewObs.observe(canvas);

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      idleSince = performance.now();
    };
    const onLeave = () => {
      pointer = null;
    };
    const onVis = () => {
      if (!document.hidden) start();
    };
    const onMotion = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduced.matches) still();
      else start();
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    reduced.addEventListener("change", onMotion);

    return () => {
      cancelAnimationFrame(raf);
      sizeObs.disconnect();
      viewObs.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      reduced.removeEventListener("change", onMotion);
    };
  }, []);

  return (
    <>
      <div className="kh-hero-aura" aria-hidden="true" />
      <canvas ref={canvasRef} className="kh-scent-field" aria-hidden="true" />
    </>
  );
}
