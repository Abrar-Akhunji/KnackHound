"use client";

import { useEffect } from "react";

// One observer reveals every [data-reveal] element with a CSS transition (transform and opacity only).
export function Reveal() {
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
    document.documentElement.dataset.reveal = "ready";
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => (node.dataset.revealed = "true"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.revealed = "true";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return null;
}
