"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BootProgressHUD } from "./BootProgressHUD";

export function SitePreloader() {
  const [dismissed, setDismissed] = useState(false);
  const [lifting, setLifting] = useState(false);
  const [progress, setProgress] = useState(12);

  const ceilingRef = useRef(18);
  const liftedRef = useRef(false);

  const lift = useCallback(() => {
    if (liftedRef.current) return;
    liftedRef.current = true;
    document.documentElement.dataset.preload = "lifting";
    setLifting(true);
    window.setTimeout(() => {
      document.documentElement.dataset.preload = "done";
      setDismissed(true);
    }, 460);
  }, []);

  const skip = useCallback(() => {
    ceilingRef.current = 100;
    setProgress(100);
    lift();
  }, [lift]);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.preload !== "active") {
      setDismissed(true);
      return;
    }

    const start = performance.now();
    const minDuration = 980;
    let raf = 0;
    let holdTimer = 0;
    let mounted = true;

    const raiseCeiling = (next: number) => {
      if (next > ceilingRef.current) ceilingRef.current = next;
    };

    raiseCeiling(24);

    // 1. Track self-hosted webfont readiness (display, body, mono)
    document.fonts?.ready
      .then(() => {
        if (!mounted) return;
        raiseCeiling(54);
      })
      .catch(() => {
        if (!mounted) return;
        raiseCeiling(54);
      });

    // 2. Track full window load + initial hero paint frames
    const markPageLoaded = () => {
      if (!mounted) return;
      raiseCeiling(82);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!mounted) return;
          raiseCeiling(100);
        });
      });
    };

    if (document.readyState === "complete") {
      markPageLoaded();
    } else {
      window.addEventListener("load", markPageLoaded, { once: true });
    }

    // Hard fail-safe watchdog so no hung subresource ever blocks the viewport
    const watchdog = window.setTimeout(() => {
      if (!mounted) return;
      raiseCeiling(100);
      setProgress(100);
      lift();
    }, 2400);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKeyDown);

    // Drive smooth counter toward real milestone ceiling, releasing right at 100
    let displayValue = 12;
    const step = (now: number) => {
      if (!mounted || liftedRef.current) return;
      const elapsed = now - start;
      const timeCap = ceilingRef.current >= 100 ? Math.min(100, Math.round((elapsed / minDuration) * 100)) : ceilingRef.current;
      const target = Math.min(ceilingRef.current, Math.max(ceilingRef.current >= 100 ? timeCap : ceilingRef.current, displayValue));

      const diff = target - displayValue;
      displayValue += diff > 0.25 ? diff * 0.16 : diff;
      const rounded = Math.min(100, Math.round(displayValue));
      setProgress(rounded);

      if (rounded >= 100 && ceilingRef.current >= 100 && elapsed >= minDuration) {
        holdTimer = window.setTimeout(lift, 140);
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);

    return () => {
      mounted = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(holdTimer);
      window.clearTimeout(watchdog);
      window.removeEventListener("load", markPageLoaded);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lift, skip]);

  if (dismissed) return null;

  return (
    <div
      className={`kh-preloader ${lifting ? "is-lifting" : ""}`}
      aria-label="Loading KnackHound"
      aria-busy={!lifting}
    >
      <div className="kh-preloader-aura" aria-hidden="true" />
      <div className="kh-preloader-grid" aria-hidden="true" />
      <div className="kh-preloader-stage">
        <BootProgressHUD mode="boot" theme="night" progress={progress} onSkip={skip} />
      </div>
    </div>
  );
}
