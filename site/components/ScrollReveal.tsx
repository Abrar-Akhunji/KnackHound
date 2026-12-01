"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
export function ScrollReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const match = gsap.matchMedia();
    match.add("(prefers-reduced-motion: no-preference)", () => {
      const node = ref.current!;
      const context = gsap.context(() => {
        const title = node.querySelector(".section-heading");
        if (title)
          gsap.from(title, {
            y: 45,
            opacity: 0.3,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: node,
              start: "top 88%",
              toggleActions: "play none none none",
            },
          });
        const cards = node.querySelectorAll(".catalog-art-link");
        if (cards.length)
          gsap.from(cards, {
            clipPath: "inset(12% 0 0 0)",
            y: 35,
            stagger: 0.09,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: cards[0],
              start: "top 92%",
              toggleActions: "play none none none",
            },
          });
      }, node);
      return () => context.revert();
    });
    return () => match.revert();
  }, []);
  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}
