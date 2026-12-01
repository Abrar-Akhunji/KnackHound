/**
 * Scroll driver: builds a tall wrapper with a sticky stage and reports 0..1 progress.
 *
 * In the Playbook previews the page is isolated in an iframe, so the *iframe* scrolls. In your site,
 * pass your own `scroller` (default: window). With `autoplay` the demo scrubs itself while the user is idle
 * and hands control back the moment they scroll. With reduced motion it renders a finished still.
 */
import { clamp, type Runtime } from "./runtime";

export interface PinnedOptions {
  /** Scroll distance in viewport heights (3 = three screens tall). */
  lengthVh: number;
  /** Scrub by itself while the user is idle. */
  autoplay: boolean;
  /** Auto-scrub speed multiplier. */
  speed: number;
  scroller?: Window | HTMLElement;
}

export interface Pinned {
  wrap: HTMLElement;
  stage: HTMLElement;
  /** Current progress, 0..1. */
  progress(): number;
}

export function pinnedStage(
  rt: Runtime,
  host: HTMLElement,
  o: PinnedOptions,
  onProgress: (p: number, velocity: number) => void,
): Pinned {
  const doc = host.ownerDocument;
  const wrap = doc.createElement("div");
  const stage = doc.createElement("div");
  wrap.style.cssText = "position:relative;width:100%";
  stage.style.cssText = "position:sticky;top:0;height:100vh;width:100%;overflow:hidden";
  wrap.appendChild(stage);
  host.appendChild(wrap);
  rt.onDestroy(() => wrap.remove());

  const scroller = o.scroller ?? window;
  const viewH = () => (scroller instanceof Window ? scroller.innerHeight : scroller.clientHeight);
  let real = 0;
  let auto = 0;
  let dir = 1;
  let userUntil = 0;
  let prev = 0;
  let vel = 0;
  let touched = false;

  const apply = () => {
    wrap.style.height = `${Math.max(1.2, o.lengthVh) * 100}vh`;
  };
  const compute = () => {
    const r = wrap.getBoundingClientRect();
    const top = scroller instanceof Window ? r.top : r.top - scroller.getBoundingClientRect().top;
    real = clamp(-top / Math.max(1, r.height - viewH()));
  };
  apply();
  compute();
  rt.on(scroller, "scroll", () => {
    compute();
    touched = true;
    userUntil = performance.now() + 3500;
    auto = real;
    rt.invalidate();
  }, { passive: true });
  rt.on(window, "resize", () => {
    apply();
    compute();
    rt.invalidate();
  });
  rt.raf((_t, dt) => {
    apply();
    let p = real;
    if (rt.reduced && !touched) p = 0.62;
    else if (o.autoplay && performance.now() > userUntil && !rt.reduced) {
      auto += dir * dt * 0.1 * o.speed;
      if (auto > 1) {
        auto = 1;
        dir = -1;
      } else if (auto < 0) {
        auto = 0;
        dir = 1;
      }
      p = auto;
    }
    vel += ((p - prev) * 60 - vel) * 0.2;
    prev = p;
    onProgress(p, vel);
  });
  return { wrap, stage, progress: () => prev };
}
