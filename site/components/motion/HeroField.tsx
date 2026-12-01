"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Position = readonly [x: number, y: number, z: number];

const forms: { name: string; shape: (t: number, u: number, index: number) => Position }[] = [
  {
    name: "Knot",
    shape(t, u) {
      const radius = 205 + 62 * Math.cos(3 * t) + 21 * Math.cos(u);
      return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), 102 * Math.sin(3 * t) + 24 * Math.sin(u)];
    },
  },
  {
    name: "Halo",
    shape(t, u, index) {
      const band = index % 5;
      const radius = 106 + band * 37 + 12 * Math.cos(u);
      return [radius * Math.cos(t), radius * Math.sin(t), 50 * Math.sin(3 * t + band * 0.7) + 16 * Math.sin(u)];
    },
  },
  {
    name: "Helix",
    shape(t, u, index) {
      const side = index % 2 === 0 ? 1 : -1;
      const rung = index % 7 === 0 ? Math.cos(u) : side;
      return [
        175 * Math.cos(2.5 * t) * rung + 14 * Math.cos(u),
        (t / Math.PI - 1) * 245,
        175 * Math.sin(2.5 * t) * rung + 14 * Math.sin(u),
      ];
    },
  },
  {
    name: "Bloom",
    shape(t, u) {
      const radius = (155 + 90 * Math.cos(6 * t)) * (0.66 + 0.34 * Math.cos(u / 2) ** 2);
      return [radius * Math.cos(t), radius * Math.sin(t), 88 * Math.sin(3 * t) + 30 * Math.sin(u)];
    },
  },
];

const cycleLength = 6100;
const morphLength = 1450;
const tone = ["#def5a2", "#b8aff4", "#f4d6aa"];
const mix = (a: number, b: number, fraction: number) => a + (b - a) * fraction;

export function HeroField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const settings = useRef({ target: 0, paused: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !stage || !context) return;

    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 750px)");
    const points = Array.from({ length: 2400 }, (_, index) => {
      const t = (index / 2400) * Math.PI * 2;
      const u = index * 2.3999632297;
      const positions = forms.map((form) => form.shape(t, u, index));
      const anchor = [...positions[0]];
      return {
        positions, anchor, shape: [...anchor],
        x: 0, y: 0, vx: 0, vy: 0,
        size: 0.9 + (index % 7) * 0.14,
      };
    });

    let frame = 0;
    let previous = 0;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let visible = true;
    let dirty = true;
    let active = 0;
    let cycle = 0;
    let morph = morphLength;
    let phase = 0.32;
    let pointerX = -1000;
    let pointerY = -1000;
    let burst = 0;
    let pointerTick = -Infinity;
    let pointerPresent = false;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      pixelRatio = Math.min(devicePixelRatio, 1.75);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      dirty = true;
    };
    const onPreference = () => {
      setReduced(preference.matches);
      dirty = true;
    };
    const locate = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) * width / rect.width;
      pointerY = (event.clientY - rect.top) * height / rect.height;
      pointerTick = performance.now();
      pointerPresent = true;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") locate(event);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      locate(event);
      burst = 4;
    };
    const onLeave = () => { pointerPresent = false; };

    const paint = (time: number) => {
      frame = requestAnimationFrame(paint);
      if (!visible || document.hidden || !width || !height) {
        previous = 0;
        return;
      }
      const step = Math.min(previous ? time - previous : 16, 34);
      previous = time;
      const motionAllowed = !preference.matches;
      const playing = motionAllowed && !settings.current.paused;

      if (playing) {
        cycle += step;
        phase += step * 0.00018;
        if (cycle >= cycleLength) {
          settings.current.target = (settings.current.target + 1) % forms.length;
          setSelected(settings.current.target);
        }
      } else {
        cycle = 0;
      }

      if (active !== settings.current.target) {
        active = settings.current.target;
        cycle = 0;
        morph = 0;
        for (const point of points) {
          for (let axis = 0; axis < 3; axis++) point.anchor[axis] = point.shape[axis];
        }
        dirty = true;
      }
      if (!dirty && (!motionAllowed || (!playing && morph >= morphLength + 280 && time - pointerTick > 1500))) return;

      morph = motionAllowed ? Math.min(morph + step, morphLength + 280) : morphLength;
      const t = Math.min(1, morph / morphLength);
      const blend = t * t * (3 - 2 * t);
      const cos = Math.cos(phase);
      const sin = Math.sin(phase);
      const tilt = compact.matches ? -Math.PI / 15 : 0;
      const tiltCos = Math.cos(tilt);
      const tiltSin = Math.sin(tilt);
      const scale = Math.min(width / 645, height / 605);
      const pointerActive = motionAllowed && pointerPresent && time - pointerTick < 850;
      const interactionRadius = Math.min(150, width * 0.27);
      const snap = dirty || !motionAllowed;
      dirty = false;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      for (const point of points) {
        const target = point.positions[active];
        for (let axis = 0; axis < 3; axis++) {
          point.shape[axis] = mix(point.anchor[axis], target[axis], blend);
        }
        const [x, y, z] = point.shape;
        const rx = x * cos - z * sin;
        const depth = x * sin + z * cos;
        const perspective = 1100 / (1100 + depth);
        const ry = y * 0.93 - depth * 0.28;
        const px = width * 0.5 + (rx * tiltCos - ry * tiltSin) * scale * perspective;
        const py = height * 0.5 + (rx * tiltSin + ry * tiltCos) * scale * perspective;
        if (snap) {
          point.x = px;
          point.y = py;
          point.vx = 0;
          point.vy = 0;
        }

        const dx = point.x - pointerX;
        const dy = point.y - pointerY;
        const distance = pointerActive ? Math.hypot(dx, dy) : Infinity;
        const force = distance < interactionRadius ? (1 - distance / interactionRadius) * (1.6 + burst) : 0;
        point.vx = (point.vx + (px - point.x) * 0.055 + (force ? dx / Math.max(1, distance) * force : 0)) * 0.79;
        point.vy = (point.vy + (py - point.y) * 0.055 + (force ? dy / Math.max(1, distance) * force : 0)) * 0.79;
        point.x += point.vx * step / 16.67;
        point.y += point.vy * step / 16.67;

        context.globalAlpha = Math.max(0.28, Math.min(0.96, 0.73 - depth / 680));
        context.fillStyle = depth < -45 ? tone[0] : depth > 100 ? tone[2] : tone[1];
        const size = Math.max(0.85, point.size * scale * perspective * 1.22);
        context.fillRect(point.x, point.y, size, size);
      }
      burst *= 0.86;
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    resize();
    onPreference();
    resizeObserver.observe(canvas);
    intersection.observe(stage);
    preference.addEventListener("change", onPreference);
    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);
    frame = requestAnimationFrame(paint);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", onPreference);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const choose = (index: number) => {
    settings.current = { target: index, paused: true };
    setSelected(index);
    setPaused(true);
  };
  const toggle = () => {
    settings.current.paused = !settings.current.paused;
    setPaused(settings.current.paused);
  };

  return (
    <figure className="hero-forms" ref={stageRef}>
      <span className="hero-art-surface">
        <canvas ref={canvasRef} className="hero-field" aria-hidden="true" />
      </span>
      <figcaption className="hero-form-controls">
        <span role="group" aria-label="Particle form">
          {forms.map(({ name }, index) => (
            <button key={name} type="button" aria-pressed={selected === index} onClick={() => choose(index)}>
              {name}
            </button>
          ))}
        </span>
        {!reduced && (
          <button type="button" className="hero-play-toggle" aria-label={paused ? "Play automatic rotation" : "Pause automatic rotation"} onClick={toggle}>
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
