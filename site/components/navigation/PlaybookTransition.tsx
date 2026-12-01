"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export const playbookPath = "/playbook";
export const playbookReadyEvent = "knackhound:playbook-ready";
type Direction = "dawn" | "dusk";
type Go = (href: string, from?: { x: number; y: number }) => void;

const TransitionContext = createContext<Go | null>(null);
const cover = 0.58; // Share of the sun's radius that is solid colour; the rest is its glowing rim.
// The sun is rasterised small and scaled on the GPU: a soft gradient loses nothing when enlarged,
// and a small layer keeps the sweep cheap on phones.
const sunSize = 160;

// Night (KnackHound) turns into day (Motion Playbook) as the hound's nose dot rises like a sun.
// Only transform and opacity animate, so the sweep stays on the compositor on every device.
export function PlaybookTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const sun = useRef<HTMLSpanElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const [direction, setDirection] = useState<Direction | null>(null);

  useEffect(() => {
    document.documentElement.dataset.daylight = pathname === playbookPath ? "true" : "false";
  }, [pathname]);

  const go = useCallback<Go>((href, from) => {
    if (running.current) return;
    const toPlaybook = href === playbookPath;
    const node = sun.current;
    const layer = veil.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!node || !layer || typeof node.animate !== "function") {
      router.push(href);
      return;
    }
    running.current = true;
    const next: Direction = toPlaybook ? "dawn" : "dusk";
    setDirection(next);
    const x = from?.x ?? innerWidth - 120;
    const y = from?.y ?? 40;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const full = (reach / cover) * 2 / sunSize;
    Object.assign(node.style, { width: `${sunSize}px`, height: `${sunSize}px`, left: `${x - sunSize / 2}px`, top: `${y - sunSize / 2}px` });
    layer.dataset.state = "covering";

    let navigated = false;
    const navigate = () => {
      if (navigated) return;
      navigated = true;
      router.push(href);
    };
    const reveal = () => {
      const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 160 : 520, easing: "ease-out", fill: "forwards" });
      fade.onfinish = () => {
        layer.dataset.state = "idle";
        fade.cancel();
        node.getAnimations().forEach((animation) => animation.cancel());
        running.current = false;
        setDirection(null);
      };
    };

    layer.getAnimations().forEach((animation) => animation.cancel());
    const rise = reduced
      ? node.animate([{ transform: `scale(${full})`, opacity: 0 }, { transform: `scale(${full})`, opacity: 1 }], { duration: 180, fill: "forwards" })
      : node.animate(
        [{ transform: `scale(${full * 0.012})` }, { transform: `scale(${full * 0.16})`, offset: 0.22 }, { transform: `scale(${full})` }],
        { duration: 980, easing: "cubic-bezier(.72,0,.18,1)", fill: "forwards" },
      );
    const midpoint = setTimeout(navigate, reduced ? 180 : 600);

    rise.onfinish = () => {
      clearTimeout(midpoint);
      navigate();
      if (!toPlaybook) {
        setTimeout(reveal, 140);
        return;
      }
      // Hold the daylight until the Playbook has painted, but never longer than 1.4 s.
      const ready = () => { clearTimeout(limit); removeEventListener(playbookReadyEvent, ready); reveal(); };
      const limit = setTimeout(ready, 1400);
      addEventListener(playbookReadyEvent, ready);
    };
  }, [router]);

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <div ref={veil} className="weather-veil" data-direction={direction ?? "none"} data-state="idle" aria-hidden="true">
        <span ref={sun} className="weather-sun" />
        <span className="weather-caption">
          <i />
          {direction === "dusk" ? "Back to the hunt" : "Motion Playbook"}
        </span>
      </div>
    </TransitionContext.Provider>
  );
}

export function usePlaybookTransition() {
  return useContext(TransitionContext);
}

// A link that plays the weather change for plain left clicks and behaves like a normal link otherwise.
export function PlaybookLink({ href = playbookPath, className, children, onNavigate, ...rest }:
  { href?: string; className?: string; children: React.ReactNode; onNavigate?: () => void } &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick">) {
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
        if (!go || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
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
