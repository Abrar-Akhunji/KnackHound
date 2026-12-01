/**
 * Motion Playbook runtime: a tiny, dependency-free lifecycle helper shared by every effect.
 *
 * It owns the things that usually leak: the requestAnimationFrame loop, event listeners,
 * observers, timers and injected CSS. It also gives every effect the same behaviour for
 * pause / replay, off-screen culling and `prefers-reduced-motion` (a still frame, no loop).
 *
 * Copy this file next to any effect that imports it. It has no dependencies.
 */

export type ParamDef =
  | { key: string; label: string; type: "range"; min: number; max: number; step: number; default: number }
  | { key: string; label: string; type: "color"; default: string }
  | { key: string; label: string; type: "select"; options: readonly string[]; default: string }
  | { key: string; label: string; type: "bool"; default: boolean }
  | { key: string; label: string; type: "text"; default: string };

/** What every `mount()` returns. */
export interface Handle<O> {
  /** Apply new options live (the playground calls this on every control change). */
  update(next: Partial<O>): void;
  /** Restart the entrance / timeline from the beginning. */
  replay(): void;
  pause(): void;
  play(): void;
  /** Remove listeners, observers, loops, injected CSS and GPU resources. */
  destroy(): void;
}

/** Build the `defaults` object from a parameter list so metadata and defaults can never drift apart. */
export const defaultsOf = <O>(ps: readonly ParamDef[]) => Object.fromEntries(ps.map((p) => [p.key, p.default])) as O;

export type Loop = (t: number, dt: number) => void;

const styleRefs = new Map<string, { el: HTMLStyleElement; n: number }>();

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  expo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  back: (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};

export interface Runtime {
  readonly host: HTMLElement;
  /** True when the user asked the OS for reduced motion (effects render a still frame). */
  readonly reduced: boolean;
  /** Seconds of un-paused animation time since mount / last replay. */
  time(): number;
  /** Register a per-frame callback. Returns an unregister function. */
  raf(fn: Loop): () => void;
  /** Ask for another frame even if the loop is idle (reduced motion, or after an interaction). */
  invalidate(): void;
  on<E extends Event = Event>(target: EventTarget, type: string, fn: (e: E) => void, opts?: AddEventListenerOptions): void;
  resize(cb: (w: number, h: number) => void): void;
  timeout(fn: () => void, ms: number): number;
  interval(fn: () => void, ms: number): number;
  /** Inject a <style> once per id (reference counted) and remove it when the last user is destroyed. */
  style(id: string, css: string): void;
  onDestroy(fn: () => void): void;
  /** Replace the host content with a readable fallback message (e.g. WebGL unavailable). */
  fail(message: string): void;
  resetClock(): void;
  handle<O>(impl: { update?: (next: Partial<O>) => void; replay?: () => void }): Handle<O>;
}

export function createRuntime(host: HTMLElement, opts: { forceMotion?: boolean } = {}): Runtime {
  const preference = !opts.forceMotion && typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
  let reduced = preference?.matches ?? false;
  const loops = new Set<Loop>();
  const cleanups: Array<() => void> = [];
  let paused = false;
  let visible = true;
  let destroyed = false;
  let rafId = 0;
  let last = 0;
  let clock = 0;
  let stillFrames = 2;

  const wants = () => !destroyed && loops.size > 0 && !paused && visible && !host.ownerDocument.hidden && (!reduced || stillFrames > 0);
  const schedule = () => {
    if (!rafId && wants()) rafId = requestAnimationFrame(frame);
  };
  function frame(now: number) {
    rafId = 0;
    if (!wants()) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (!reduced) clock += dt;
    else stillFrames--;
    loops.forEach((fn) => fn(clock, reduced ? 0 : dt));
    schedule();
  }

  function sync() {
    last = 0;
    if (!wants() && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    schedule();
  }
  const onPreference = () => {
    reduced = preference?.matches ?? false;
    stillFrames = 2;
    sync();
  };
  preference?.addEventListener("change", onPreference);
  cleanups.push(() => preference?.removeEventListener("change", onPreference));
  host.ownerDocument.addEventListener("visibilitychange", sync);
  cleanups.push(() => host.ownerDocument.removeEventListener("visibilitychange", sync));

  if (typeof IntersectionObserver === "function") {
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      sync();
    });
    io.observe(host);
    cleanups.push(() => io.disconnect());
  }

  const rt: Runtime = {
    host,
    get reduced() { return reduced; },
    time: () => clock,
    raf(fn) {
      loops.add(fn);
      schedule();
      return () => void loops.delete(fn);
    },
    invalidate() {
      stillFrames = 2;
      schedule();
    },
    on(target, type, fn, o) {
      target.addEventListener(type, fn as EventListener, o);
      cleanups.push(() => target.removeEventListener(type, fn as EventListener, o));
    },
    resize(cb) {
      if (typeof ResizeObserver !== "function") return;
      const ro = new ResizeObserver(() => cb(host.clientWidth, host.clientHeight));
      ro.observe(host);
      cleanups.push(() => ro.disconnect());
      requestAnimationFrame(() => !destroyed && cb(host.clientWidth, host.clientHeight));
    },
    timeout(fn, ms) {
      const id = window.setTimeout(fn, ms);
      cleanups.push(() => clearTimeout(id));
      return id;
    },
    interval(fn, ms) {
      const id = window.setInterval(fn, ms);
      cleanups.push(() => clearInterval(id));
      return id;
    },
    style(id, css) {
      const doc = host.ownerDocument;
      const key = id;
      let ref = styleRefs.get(key);
      if (!ref || !ref.el.isConnected) {
        const el = doc.createElement("style");
        el.dataset.pb = id;
        el.textContent = css;
        doc.head.appendChild(el);
        ref = { el, n: 0 };
        styleRefs.set(key, ref);
      }
      ref.n++;
      cleanups.push(() => {
        const r = styleRefs.get(key);
        if (r && --r.n <= 0) {
          r.el.remove();
          styleRefs.delete(key);
        }
      });
    },
    onDestroy(fn) {
      cleanups.push(fn);
    },
    fail(message) {
      host.replaceChildren();
      const d = host.ownerDocument.createElement("div");
      d.setAttribute("role", "status");
      d.style.cssText = "display:grid;place-items:center;min-height:100%;padding:24px;text-align:center;font:14px/1.5 system-ui,sans-serif;opacity:.7";
      d.textContent = message;
      host.appendChild(d);
    },
    resetClock() {
      clock = 0;
      last = 0;
      stillFrames = 2;
      schedule();
    },
    handle(impl) {
      return {
        update: (next) => {
          impl.update?.(next);
          rt.invalidate();
        },
        replay: () => {
          rt.resetClock();
          impl.replay?.();
          rt.invalidate();
        },
        pause: () => {
          paused = true;
          sync();
        },
        play: () => {
          paused = false;
          sync();
        },
        destroy: () => {
          if (destroyed) return;
          destroyed = true;
          loops.clear();
          if (rafId) cancelAnimationFrame(rafId);
          cleanups.splice(0).reverse().forEach((f) => {
            try {
              f();
            } catch {
              /* best-effort cleanup */
            }
          });
        },
      };
    },
  };
  return rt;
}
