"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { domainNames, skillHref, skillTitle } from "@/lib/catalog";
import type { Resource, Skill } from "@/lib/registry";
import { CatalogArtwork } from "./CatalogArtwork";

export function CatalogSpiral({
  mode,
  items,
  busy,
}: {
  mode: "skills" | "resources";
  items: (Skill | Resource)[];
  busy: boolean;
}) {
  const track = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;
    let tween: gsap.core.Tween | undefined;
    let target = node.scrollLeft;
    let lastScroll = target;
    let gestureStart = target;
    const getStep = () => {
      const [first, second] = Array.from(node.children) as HTMLElement[];
      return second ? second.offsetLeft - first.offsetLeft : 1;
    };
    const draw = () => {
      const scroll = node.scrollLeft;
      const step = Math.max(1, getStep());
      const position = scroll / step;
      const velocity = Math.max(-1, Math.min(1, (scroll - lastScroll) / 24));
      lastScroll = scroll;
      setIndex(Math.min(items.length - 1, Math.max(0, Math.round(position))));
      node.style.setProperty("--spiral-wobble", motion.matches ? "0deg" : `${velocity * 6}deg`);
      for (let i = 0; i < node.children.length; i++) {
        const card = node.children[i] as HTMLElement;
        const angle = Math.max(-2, Math.min(2, i - position));
        card.style.setProperty("--spiral-angle", motion.matches ? "0" : String(angle));
        card.style.setProperty("--spiral-depth", motion.matches ? "0" : String(Math.abs(angle)));
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const release = () => {
      clearTimeout(settle);
      tween?.kill();
      delete node.dataset.wheelActive;
      node.style.removeProperty("--spiral-wobble");
    };
    const onWheel = (event: WheelEvent) => {
      if (motion.matches || event.ctrlKey || event.metaKey || event.shiftKey ||
        !event.cancelable || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        event.deltaY === 0 || items.length < 2) return;

      const max = node.scrollWidth - node.clientWidth;
      if (!node.dataset.wheelActive) gestureStart = target = node.scrollLeft;
      const step = getStep();
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? step : 1;
      const delta = event.deltaY * multiplier * 1.25;
      if ((delta < 0 && node.scrollLeft <= 1 && target <= 1) ||
        (delta > 0 && node.scrollLeft >= max - 1 && target >= max - 1)) return;

      event.preventDefault();
      node.dataset.wheelActive = "true";
      target = Math.max(0, Math.min(max, target + delta));
      tween?.kill();
      tween = gsap.to(node, { scrollLeft: target, duration: 0.38, ease: "power3.out" });
      clearTimeout(settle);
      settle = setTimeout(() => {
        tween?.kill();
        const startIndex = Math.round(gestureStart / step);
        let nextIndex = Math.round(target / step);
        if (nextIndex === startIndex && Math.abs(target - gestureStart) >= 24) {
          nextIndex += Math.sign(target - gestureStart);
        }
        const nearest = Math.max(0, Math.min(max, nextIndex * step));
        tween = gsap.to(node, { scrollLeft: nearest, duration: 0.38, ease: "power3.out", onComplete: release });
      }, 180);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    node.addEventListener("scroll", schedule, { passive: true });
    const onMotionChange = () => {
      release();
      schedule();
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    node.addEventListener("pointerdown", release);
    node.addEventListener("spiral-stop", release);
    motion.addEventListener("change", onMotionChange);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      node.removeEventListener("scroll", schedule);
      release();
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("pointerdown", release);
      node.removeEventListener("spiral-stop", release);
      motion.removeEventListener("change", onMotionChange);
    };
  }, [items.length]);

  const goTo = (next: number) => {
    const node = track.current;
    const card = node?.children[next] as HTMLElement | undefined;
    const first = node?.children[0] as HTMLElement | undefined;
    if (!node || !first || !card) return;
    node.dispatchEvent(new Event("spiral-stop"));
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    node.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior });
  };

  return (
    <section className="catalog-spiral" aria-label={`${mode} spiral gallery`} aria-busy={busy}>
      <ol className="spiral-track" data-lenis-prevent-wheel ref={track} aria-label={`Browse ${mode}`}>
        {items.map((item) => {
          const skill = "domain" in item;
          const name = skill ? skillTitle(item.displayName) : item.name;
          const label = skill ? domainNames[item.domain] ?? item.domain : item.type.replace(/-/g, " ");
          const content = (
            <>
              <CatalogArtwork kind={mode} id={item.id} name={name} label={label} feature />
              <strong>{name}</strong>
              <small>{label}</small>
            </>
          );
          return (
            <li key={item.id} className="spiral-slot">
              {skill ? (
                <Link className="spiral-card" href={skillHref(item)}>{content}</Link>
              ) : (
                <a className="spiral-card" href={item.url} target="_blank" rel="noreferrer">
                  {content}
                  <ArrowUpRight size={15} aria-hidden="true" className="spiral-external" />
                </a>
              )}
            </li>
          );
        })}
      </ol>
      <footer className="spiral-controls">
        <button type="button" aria-label="Previous item" disabled={index <= 0} onClick={() => goTo(index - 1)}>
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <output aria-label="Gallery position">{index + 1} / {items.length}</output>
        <button type="button" aria-label="Next item" disabled={index >= items.length - 1} onClick={() => goTo(index + 1)}>
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </footer>
    </section>
  );
}
