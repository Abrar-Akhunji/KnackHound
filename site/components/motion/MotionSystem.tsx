"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TelemetryCursor } from "./TelemetryCursor";

gsap.registerPlugin(ScrollTrigger);

export function MotionSystem() {
  const pathname = usePathname();
  const isDiscover = pathname === "/";
  const isPlaybook = pathname === "/playbook";
  const follower = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (isPlaybook) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      dispose = () => {};
      if (media.matches) return;
      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        syncTouch: false,
        anchors: { offset: -100 },
        prevent: (node) =>
          !!node.closest(
            '[role="dialog"],pre,textarea,select,[data-lenis-prevent]',
          ),
      });
      const update = () => ScrollTrigger.update();
      lenis.on("scroll", update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      const syncBodyLock = () => {
        if (document.body.style.overflow === "hidden") lenis.stop();
        else lenis.start();
      };
      const lockObserver = new MutationObserver(syncBodyLock);
      lockObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["style"],
      });
      syncBodyLock();
      dispose = () => {
        lockObserver.disconnect();
        gsap.ticker.remove(tick);
        lenis.off("scroll", update);
        lenis.destroy();
      };
    };
    setup();
    media.addEventListener("change", setup);

    return () => {
      dispose();
      media.removeEventListener("change", setup);
    };
  }, [isPlaybook]);
  useEffect(() => {
    ScrollTrigger.refresh();
    const ring = follower.current;
    if (ring) ring.dataset.visible = "false";
    if (
      isDiscover ||
      !ring ||
      !matchMedia("(pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const x = gsap.quickTo(ring, "x", { duration: 0.22, ease: "power3" });
    const y = gsap.quickTo(ring, "y", { duration: 0.22, ease: "power3" });
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target instanceof Element ? event.target : null;
      const interactive = target?.closest("[data-cursor]");
      ring.dataset.active = interactive ? "true" : "false";
      ring.dataset.visible = interactive ? "true" : "false";
      if (label.current)
        label.current.textContent = interactive
          ? (interactive.getAttribute("data-cursor") ??
            (interactive.tagName === "A" ? "Open" : "Go"))
          : "";
      x(event.clientX);
      y(event.clientY);
    };
    const hide = () => {
      ring.dataset.visible = "false";
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", hide);
    document.addEventListener("keydown", hide);
    document.addEventListener("pointerdown", hide, { passive: true });
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("keydown", hide);
      document.removeEventListener("pointerdown", hide);
      window.removeEventListener("scroll", hide);
      gsap.killTweensOf(ring);
    };
  }, [pathname]);

    useEffect(() => {
      const media = gsap.matchMedia();
      media.add(
        "(pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const elements = Array.from(
            document.querySelectorAll<HTMLElement>("[data-magnetic]"),
          );
          const cleanups = elements.map((element) => {
            const move = (event: PointerEvent) => {
              const rect = element.getBoundingClientRect();
              gsap.to(element, {
                x: (event.clientX - rect.left - rect.width / 2) * 0.12,
                y: (event.clientY - rect.top - rect.height / 2) * 0.18,
                duration: 0.35,
                ease: "power3.out",
              });
            };
            const leave = () => {
              gsap.to(element, {
                x: 0,
                y: 0,
                duration: 0.7,
                ease: "elastic.out(1,.45)",
              });
            };
            element.addEventListener("pointermove", move);
            element.addEventListener("pointerleave", leave);
            return () => {
              element.removeEventListener("pointermove", move);
              element.removeEventListener("pointerleave", leave);
              gsap.killTweensOf(element);
              gsap.set(element, { clearProps: "transform" });
            };
          });
          return () => cleanups.forEach((clean) => clean());
        },
      );
      return () => media.revert();
    }, [pathname, isDiscover]);
  return isDiscover ? (
    <TelemetryCursor />
  ) : (
    <div className="cursor-follower" ref={follower} aria-hidden="true">
      <span ref={label} />
    </div>
  );
}
