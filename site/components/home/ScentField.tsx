"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };
const trailLength = 46;

// A field of catalog dots. A blaze-orange scent trail follows the pointer (or wanders on its own),
// and the dots it passes warm up and slowly cool. Only nearby dots are touched each frame.
export function ScentField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, gap = 30, cols = 0, rows = 0;
    let heat = new Float32Array(0);
    let frame = 0, last = 0, visible = true, idleSince = 0;
    let pointer: Point | null = null;
    const head: Point = { x: 0, y: 0 };
    const trail: Point[] = [];

    function resize() {
      const box = canvas!.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      gap = width < 640 ? 24 : 30;
      cols = Math.ceil(width / gap) + 1;
      rows = Math.ceil(height / gap) + 1;
      heat = new Float32Array(cols * rows);
      head.x = width * 0.72;
      head.y = height * 0.45;
      trail.length = 0;
    }

    function wander(time: number): Point {
      const t = time / 1000;
      return {
        x: width * (0.5 + 0.4 * Math.sin(t * 0.33) + 0.05 * Math.sin(t * 1.7)),
        y: height * (0.52 + 0.34 * Math.sin(t * 0.57 + 1.2) + 0.05 * Math.cos(t * 2.1)),
      };
    }

    function step(time: number, dt: number) {
      const target = pointer && time - idleSince < 2600 ? pointer : wander(time);
      const pull = 1 - Math.exp(-dt / (pointer ? 90 : 260));
      head.x += (target.x - head.x) * pull;
      head.y += (target.y - head.y) * pull;
      const tail = trail[trail.length - 1];
      if (!tail || Math.hypot(tail.x - head.x, tail.y - head.y) > 5) {
        trail.push({ x: head.x, y: head.y });
        if (trail.length > trailLength) trail.shift();
      }
      // Warm the dots near the head, cool everything else.
      const cool = Math.exp(-dt / 1400);
      for (let index = 0; index < heat.length; index++) heat[index] *= cool;
      const reach = 92;
      const c0 = Math.max(0, Math.floor((head.x - reach) / gap)), c1 = Math.min(cols - 1, Math.ceil((head.x + reach) / gap));
      const r0 = Math.max(0, Math.floor((head.y - reach) / gap)), r1 = Math.min(rows - 1, Math.ceil((head.y + reach) / gap));
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const distance = Math.hypot(col * gap - head.x, row * gap - head.y);
          if (distance < reach) heat[row * cols + col] = Math.max(heat[row * cols + col], 1 - distance / reach);
        }
      }
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height);
      // Cold dots share one colour, so set it once; warm dots are few and drawn individually.
      ctx!.fillStyle = "rgba(243, 238, 228, 0.13)";
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          if (heat[row * cols + col] <= 0.04) ctx!.fillRect(col * gap - 0.75, row * gap - 0.75, 1.5, 1.5);
        }
      }
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const value = heat[row * cols + col];
          if (value <= 0.04) continue;
          const size = 1.6 + value * 2.6;
          ctx!.fillStyle = `rgba(255, ${Math.round(150 - value * 60)}, ${Math.round(80 - value * 50)}, ${0.25 + value * 0.75})`;
          ctx!.fillRect(col * gap - size / 2, row * gap - size / 2, size, size);
        }
      }
      if (trail.length > 2) {
        ctx!.lineCap = "round";
        ctx!.lineJoin = "round";
        for (let index = 1; index < trail.length; index++) {
          const share = index / trail.length;
          ctx!.strokeStyle = `rgba(255, 91, 31, ${share * 0.9})`;
          ctx!.lineWidth = 0.6 + share * 2.6;
          ctx!.beginPath();
          ctx!.moveTo(trail[index - 1].x, trail[index - 1].y);
          ctx!.lineTo(trail[index].x, trail[index].y);
          ctx!.stroke();
        }
        ctx!.fillStyle = "rgba(255, 91, 31, 0.16)";
        ctx!.beginPath();
        ctx!.arc(head.x, head.y, 16, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = "#ff5b1f";
        ctx!.beginPath();
        ctx!.arc(head.x, head.y, 5, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function tick(time: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(48, time - last) : 16;
      last = time;
      step(time, dt);
      draw();
      frame = requestAnimationFrame(tick);
    }

    function start() {
      if (frame || reduced.matches) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    }

    function still() {
      // One composed frame for reduced motion: a settled trail across the field.
      for (let index = 0; index < 160; index++) step(index * 40, 40);
      draw();
    }

    resize();
    if (reduced.matches) still(); else start();
    const sizeObserver = new ResizeObserver(() => { resize(); if (reduced.matches) still(); });
    sizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    viewObserver.observe(canvas);
    const host = canvas.parentElement!;
    const move = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      idleSince = performance.now();
    };
    const leave = () => { pointer = null; };
    const visibility = () => { if (!document.hidden) start(); };
    const motion = () => { cancelAnimationFrame(frame); frame = 0; if (reduced.matches) still(); else start(); };
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", motion);
    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", motion);
    };
  }, []);

  return <canvas ref={canvasRef} className="kh-scent-field" aria-hidden="true" />;
}
