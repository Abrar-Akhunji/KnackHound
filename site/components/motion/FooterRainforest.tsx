"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

export function FooterRainforest({ children }: { children: ReactNode }) {
  const artwork = useRef<HTMLElement>(null);

  useEffect(() => {
    const figure = artwork.current;
    if (!figure) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let observer: IntersectionObserver | undefined;
    let stop: (() => void) | undefined;
    let replay: (() => void) | undefined;

    const load = async () => {
      observer?.disconnect();
      const [piece, { play }] = await Promise.all([
        import("ascii-magic-art/pieces/rainforest-falls-mist.js"),
        import("ascii-magic-art/runtime/player.js"),
      ]);
      if (disposed) return;

      const source = document.createElement("pre");
      figure.append(source);
      replay = () => {
        stop?.();
        stop = play(source, piece, { still: motion.matches });
      };
      replay();
      motion.addEventListener("change", replay);
    };

    const showArtwork = () => {
      // The banner background remains visible if the optional art chunk fails to load.
      void load().catch(() => {
        if (!disposed) figure.replaceChildren();
      });
    };

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) showArtwork();
      }, { rootMargin: "192px" });
      observer.observe(figure);
    } else {
      showArtwork();
    }

    return () => {
      disposed = true;
      observer?.disconnect();
      if (replay) motion.removeEventListener("change", replay);
      stop?.();
      figure.replaceChildren();
    };
  }, []);

  function track(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType === "touch" ||
      !window.matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)").matches
    ) return;

    const footer = event.currentTarget;
    const bounds = footer.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    footer.style.setProperty("--falls-x", `${(x - 0.5) * 1.2}rem`);
    footer.style.setProperty("--falls-y", `${(y - 0.5) * 0.8}rem`);
    footer.style.setProperty("--falls-light-x", `${x * 100}%`);
    footer.style.setProperty("--falls-light-y", `${y * 100}%`);
    footer.setAttribute("data-tracking", "");
  }

  function reset(event: PointerEvent<HTMLElement>) {
    const footer = event.currentTarget;
    footer.style.removeProperty("--falls-x");
    footer.style.removeProperty("--falls-y");
    footer.removeAttribute("data-tracking");
  }

  return (
    <footer
      className="site-footer kh-footer"
      onPointerMove={track}
      onPointerLeave={reset}
    >
      <figure ref={artwork} className="kh-footer-art" aria-hidden="true" />
      {children}
    </footer>
  );
}
