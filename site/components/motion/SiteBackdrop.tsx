"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const colors = ["#ff8a4c", "#c9b8a0", "#8f8577"];
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

type Point = { x: number; y: number };

export function SiteBackdrop() {
  const pathname = usePathname();
  // The home hero draws its own field and the Playbook has its own art direction.
  const playbook = pathname === "/playbook" || pathname === "/";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (playbook) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let scroll = window.scrollY;
    let easedScroll = scroll;
    let pointer: Point | null = null;
    let position: Point | null = null;
    let ripple: (Point & { time: number }) | null = null;
    let presence = 0;

    function draw(now: number) {
      frame = 0;
      if (!ctx || document.hidden) return;
      const reduced = motion.matches;
      const dt = previous ? Math.min(48, now - previous) : 16;
      previous = now;
      const spring = 1 - Math.exp(-dt / 100);
      easedScroll += (scroll - easedScroll) * spring;
      presence += ((pointer && !reduced ? 1 : 0) - presence) * spring;
      if (pointer && !reduced) {
        position ??= { ...pointer };
        position.x += (pointer.x - position.x) * spring;
        position.y += (pointer.y - position.y) * spring;
      }
      if (ripple && now - ripple.time > 1050) ripple = null;

      ctx.clearRect(0, 0, width, height);
      const gap = width < 600 ? 36 : 43;
      const radius = Math.min(260, width * 0.54);
      const phase = reduced ? 0 : easedScroll / 290;
      const scrollEnergy = reduced ? 0 : clamp((scroll - easedScroll) / 190, -1, 1);

      for (let row = 0; row <= Math.ceil(height / gap); row++) {
        const y = row * gap + gap * 0.35;
        for (let col = 0; col <= Math.ceil(width / gap); col++) {
          const x = col * gap + (row % 2) * gap * 0.5;
          const crest = Math.sin(col * 0.26 + row * 0.54 - phase);
          const distance = position ? Math.hypot(position.x - x, position.y - y) : Infinity;
          const pull = reduced ? 0 : Math.max(0, 1 - distance / radius) ** 2 * presence;
          let pulse = 0;
          if (ripple && !reduced) {
            const age = now - ripple.time;
            const front = Math.hypot(ripple.x - x, ripple.y - y) - age * 0.53;
            pulse = Math.max(0, 1 - Math.abs(front) / 69) * (1 - age / 1050);
          }
          const energy = clamp(pull * 1.25 + pulse * 0.65 + Math.abs(scrollEnergy) * (crest + 1) * 0.16, 0, 1);
          const length = 2.1 + energy * 10;
          const angle = crest * 0.44 + energy * Math.PI * 0.6;
          const dx = Math.cos(angle) * length;
          const dy = Math.sin(angle) * length;
          const offset = reduced ? 0 : scrollEnergy * crest * 8;
          ctx.globalAlpha = 0.10 + (crest + 1) * 0.024 + energy * 0.49;
          ctx.strokeStyle = colors[Math.floor((col + row * 2) / 5) % colors.length];
          ctx.lineWidth = 1 + energy * 0.55;
          ctx.beginPath();
          ctx.moveTo(x - dx, y - dy + offset);
          ctx.lineTo(x, y + offset);
          ctx.lineTo(x + dx * 0.75 + dy * 0.4, y + dy * 0.75 - dx * 0.4 + offset);
          ctx.stroke();
        }
      }
      const pointerSettled = !pointer || !position ||
        Math.hypot(position.x - pointer.x, position.y - pointer.y) < 0.5;
      if (!reduced && (ripple || !pointerSettled || Math.abs(scroll - easedScroll) > 0.5 ||
        Math.abs(presence - (pointer ? 1 : 0)) > 0.01)) {
        schedule();
      } else {
        previous = 0;
      }
    }

    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      schedule();
    };
    const onMove = (event: PointerEvent) => {
      if (motion.matches || event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const onLeave = () => {
      pointer = null;
      schedule();
    };
    const onPress = (event: PointerEvent) => {
      if (motion.matches || !event.isPrimary || event.button !== 0) return;
      ripple = { x: event.clientX, y: event.clientY, time: performance.now() };
      schedule();
    };
    const onScroll = () => {
      if (motion.matches) return;
      scroll = window.scrollY;
      schedule();
    };
    const onPreference = () => {
      pointer = position = ripple = null;
      presence = 0;
      scroll = easedScroll = window.scrollY;
      schedule();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onPress, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", onPreference);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", onPreference);
    };
  }, [playbook]);

  return playbook ? null : <canvas ref={canvasRef} className="site-signal-field" aria-hidden="true" />;
}
