"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BootProgressHUD } from "../motion/BootProgressHUD";

export const playbookPath = "/playbook";
export const playbookReadyEvent = "knackhound:playbook-ready";
type Direction = "dawn" | "dusk";
type Go = (href: string, from?: { x: number; y: number }) => void;

type ActiveTransition = {
  fullHref: string;
  targetPath: string;
  toPlaybook: boolean;
  riseDone: boolean;
  arrived: boolean;
  playbookReady: boolean;
  counterDone: boolean;
  revealing: boolean;
};

const TransitionContext = createContext<Go | null>(null);
const cover = 0.58; // Share of the sun's radius that is solid colour; the rest is its glowing rim.
const sunSize = 160;

// Night (KnackHound) turns into day (Motion Playbook) as the hound's nose dot rises like a sun.
// Only transform and opacity animate, so the sweep stays on the compositor on every device.
export function PlaybookTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const sun = useRef<HTMLSpanElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const activeRef = useRef<ActiveTransition | null>(null);
  const timersRef = useRef<number[]>([]);
  const progressRafRef = useRef<number>(0);
  const readyCleanupRef = useRef<(() => void) | null>(null);
  const [direction, setDirection] = useState<Direction | null>(null);
  const [hudProgress, setHudProgress] = useState(0);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (progressRafRef.current) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = 0;
    }
    readyCleanupRef.current?.();
    readyCleanupRef.current = null;
  }, []);

  const hardReset = useCallback(() => {
    clearTimers();
    const layer = veil.current;
    const node = sun.current;
    if (layer) {
      layer.dataset.state = "idle";
      delete layer.dataset.revealing;
      layer.getAnimations().forEach((a) => a.cancel());
    }
    if (node) {
      node.getAnimations().forEach((a) => a.cancel());
    }
    activeRef.current = null;
    running.current = false;
    setDirection(null);
    setHudProgress(0);
  }, [clearTimers]);

  const tryReveal = useCallback(() => {
    const t = activeRef.current;
    if (!t || t.revealing || !t.riseDone || !t.arrived || !t.counterDone) return;
    if (t.toPlaybook && !t.playbookReady) return;
    t.revealing = true;

    const layer = veil.current;
    if (!layer || typeof layer.animate !== "function") {
      hardReset();
      return;
    }
    layer.dataset.revealing = "true";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reduced ? 140 : 420,
      easing: "ease-out",
      fill: "forwards",
    });
    const guard = window.setTimeout(hardReset, reduced ? 240 : 620);
    timersRef.current.push(guard);
    fade.onfinish = hardReset;
    fade.oncancel = hardReset;
  }, [hardReset]);

  useEffect(() => {
    document.documentElement.dataset.daylight = pathname === playbookPath ? "true" : "false";
    const t = activeRef.current;
    if (t && pathname === t.targetPath) {
      t.arrived = true;
      tryReveal();
    }
  }, [pathname, tryReveal]);

  useEffect(() => hardReset, [hardReset]);

  const go = useCallback<Go>(
    (href, from) => {
      let targetUrl: URL;
      try {
        targetUrl = new URL(href, location.origin);
      } catch {
        router.push(href);
        return;
      }
      if (targetUrl.origin !== location.origin) {
        location.assign(href);
        return;
      }

      const fullTarget = targetUrl.pathname + targetUrl.search + targetUrl.hash;
      const currentFull = location.pathname + location.search + location.hash;
      if (fullTarget === currentFull) {
        hardReset();
        return;
      }

      // If an earlier animation got interrupted cleanly reset before starting the new redirect.
      if (running.current) hardReset();

      const node = sun.current;
      const layer = veil.current;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!node || !layer || typeof node.animate !== "function") {
        router.push(fullTarget);
        return;
      }

      const toPlaybook = targetUrl.pathname === playbookPath;
      const transition: ActiveTransition = {
        fullHref: fullTarget,
        targetPath: targetUrl.pathname,
        toPlaybook,
        riseDone: false,
        arrived: targetUrl.pathname === pathname,
        playbookReady: false,
        counterDone: reduced,
        revealing: false,
      };
      activeRef.current = transition;
      running.current = true;
      setDirection(toPlaybook ? "dawn" : "dusk");
      setHudProgress(reduced ? 100 : 8);

      const x = from?.x ?? innerWidth - 120;
      const y = from?.y ?? 40;
      const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const full = ((reach / cover) * 2) / sunSize;
      Object.assign(node.style, {
        width: `${sunSize}px`,
        height: `${sunSize}px`,
        left: `${x - sunSize / 2}px`,
        top: `${y - sunSize / 2}px`,
      });
      layer.dataset.state = "covering";
      delete layer.dataset.revealing;

      let navigated = false;
      const navigate = () => {
        if (navigated) return;
        navigated = true;
        router.push(fullTarget);
      };

      try {
        router.prefetch(fullTarget);
      } catch { /* ignore prefetch errors */ }

      layer.getAnimations().forEach((a) => a.cancel());
      const riseDuration = reduced ? 160 : 680;
      const rise = reduced
        ? node.animate(
            [{ transform: `scale(${full})`, opacity: 0 }, { transform: `scale(${full})`, opacity: 1 }],
            { duration: riseDuration, fill: "forwards" },
          )
        : node.animate(
            [
              { transform: `scale(${full * 0.012})` },
              { transform: `scale(${full * 0.22})`, offset: 0.24 },
              { transform: `scale(${full})` },
            ],
            { duration: riseDuration, easing: "cubic-bezier(.72,0,.18,1)", fill: "forwards" },
          );

      if (!reduced) {
        const startTime = performance.now();
        let displayPct = 8;
        const stepHud = (now: number) => {
          if (activeRef.current !== transition || transition.revealing) return;
          let targetPct = 8 + Math.min(40, Math.round(((now - startTime) / riseDuration) * 40));
          if (transition.riseDone && !transition.arrived) targetPct = Math.max(targetPct, 58);
          else if (transition.arrived && toPlaybook && !transition.playbookReady) targetPct = Math.max(targetPct, 78);
          else if (transition.riseDone && transition.arrived && (!toPlaybook || transition.playbookReady)) targetPct = 100;

          const diff = targetPct - displayPct;
          displayPct += diff > 0.35 ? diff * 0.24 : diff;
          const rounded = Math.min(100, Math.round(displayPct));
          setHudProgress(rounded);

          if (rounded >= 100 && targetPct >= 100) {
            transition.counterDone = true;
            tryReveal();
            return;
          }
          progressRafRef.current = requestAnimationFrame(stepHud);
        };
        progressRafRef.current = requestAnimationFrame(stepHud);
      }

      // Start router navigation early so RSC resolution runs in parallel with the GPU sun sweep.
      timersRef.current.push(window.setTimeout(navigate, reduced ? 40 : 120));

      // Watchdog: force hard navigation if the client router stalls beyond 2.8s, and always clear state.
      timersRef.current.push(
        window.setTimeout(() => {
          if (activeRef.current !== transition) return;
          if (!transition.arrived) {
            window.location.assign(fullTarget);
            return;
          }
          transition.playbookReady = true;
          transition.riseDone = true;
          transition.counterDone = true;
          setHudProgress(100);
          tryReveal();
        }, 2800),
      );
      timersRef.current.push(
        window.setTimeout(() => {
          if (activeRef.current === transition) hardReset();
        }, 4200),
      );

      rise.onfinish = () => {
        if (activeRef.current !== transition) return;
        navigate();
        transition.riseDone = true;

        if (!toPlaybook) {
          tryReveal();
          return;
        }

        const markReady = () => {
          if (activeRef.current !== transition) return;
          transition.playbookReady = true;
          readyCleanupRef.current?.();
          readyCleanupRef.current = null;
          tryReveal();
        };
        const readyTimer = window.setTimeout(markReady, 1200);
        window.addEventListener(playbookReadyEvent, markReady);
        readyCleanupRef.current = () => {
          window.clearTimeout(readyTimer);
          window.removeEventListener(playbookReadyEvent, markReady);
        };
      };
    },
    [hardReset, pathname, router, tryReveal],
  );

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <div
        ref={veil}
        className="weather-veil"
        data-direction={direction ?? "none"}
        data-state="idle"
        aria-hidden={direction === null}
      >
        <span ref={sun} className="weather-sun" />
        {direction && (
          <div className="weather-caption">
            <BootProgressHUD
              mode={direction}
              theme={direction === "dawn" ? "day" : "night"}
              progress={hudProgress}
              compact
            />
          </div>
        )}
      </div>
    </TransitionContext.Provider>
  );
}

export function usePlaybookTransition() {
  return useContext(TransitionContext);
}

// A link that plays the weather change for plain left clicks and behaves like a normal link otherwise.
export function PlaybookLink({
  href = playbookPath,
  className,
  children,
  onNavigate,
  ...rest
}: {
  href?: string;
  className?: string;
  children: React.ReactNode;
  onNavigate?: () => void;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick">) {
  const go = usePlaybookTransition();
  const router = useRouter();
  return (
    <a
      {...rest}
      href={href}
      className={className}
      onPointerEnter={() => router.prefetch(href)}
      onFocus={() => router.prefetch(href)}
      onClick={(event) => {
        if (!go || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
        onNavigate?.();
        const box = event.currentTarget.getBoundingClientRect();
        const pointer = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : undefined;
        go(href, pointer ?? { x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
    >
      {children}
    </a>
  );
}
