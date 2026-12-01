"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

const sessionKey = "knackhound:intro:seen";

export function BrandIntro() {
  const frame = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = frame.current;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!node || preference.matches || window.scrollY > 0 || location.hash) return;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {
      return;
    }

    const markSeen = () => {
      try { sessionStorage.setItem(sessionKey, "true"); } catch { /* The intro can still finish. */ }
    };
    const context = gsap.context(() => {
      const timeline = gsap.timeline();
      timeline
        .set(node, { visibility: "visible" })
        .from(".intro-rule", { scaleX: 0, duration: 0.48, ease: "power3.out" })
        .from(".intro-logo img", { yPercent: 105, duration: 0.55, ease: "power3.out" }, 0.14)
        .to(node, { clipPath: "inset(0 0 100% 0)", duration: 0.46, ease: "power3.inOut" }, 0.85)
        .set(node, { visibility: "hidden" })
        .call(markSeen);
    }, node);

    const dismiss = () => {
      markSeen();
      context.revert();
    };
    const interaction = ["keydown", "pointerdown", "wheel", "touchstart", "scroll"] as const;
    interaction.forEach((event) => window.addEventListener(event, dismiss, { once: true, passive: true }));
    preference.addEventListener("change", dismiss);
    return () => {
      context.revert();
      interaction.forEach((event) => window.removeEventListener(event, dismiss));
      preference.removeEventListener("change", dismiss);
    };
  }, []);

  return (
    <aside className="brand-intro" ref={frame} aria-hidden="true">
      <span className="intro-rule" />
      <span className="intro-logo">
        <img src="/brand/knackhound-logo.svg" width={360} height={107} alt="" />
      </span>
      <span className="intro-rule" />
    </aside>
  );
}
