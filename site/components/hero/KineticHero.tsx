"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ActionLink } from "../motion/ActionLink";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight, Search } from "lucide-react";
import { HeroField } from "../motion/HeroField";
import { siteName } from "@/lib/brand";
import { formatDate } from "@/lib/catalog";

gsap.registerPlugin(ScrollTrigger);
export function KineticHero({
  resources,
  generatedAt,
}: {
  resources: number;
  generatedAt: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const media = gsap.matchMedia(node);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".hero-title-line > span", {
        yPercent: 100, opacity: 0, duration: 0.75, stagger: 0.075, ease: "power3.out",
      });
      gsap.from(".hero-art-surface", { opacity: 0.3, scale: 0.94, duration: 1.1, ease: "power2.out" });
      gsap.to(".hero-art-surface", {
        opacity: 0.28,
        ease: "none",
        scrollTrigger: { trigger: node, start: "center top", end: "bottom top", scrub: 0.7 },
      });
    });
    return () => media.revert();
  }, []);
  return (
    <section ref={ref} className="studio-hero">
      <div className="page-wrap">
        <div className="hero-coordinate">
          <span>{siteName} / open catalog</span>
          <span>
            Edition <time dateTime={generatedAt}>{formatDate(generatedAt)}</time>
          </span>
        </div>
        <div className="hero-composition">
          <div className="hero-copy">
            <span className="hero-small-label">
              <i /> Agent skills & developer tools
            </span>
            <h1 aria-label="Give your agent a playbook.">
              <span className="hero-title-line">
                <span>Give your</span>
              </span>
              <span className="hero-title-line">
                <span>agent a</span>
              </span>
              <span className="hero-title-line hero-title-outline">
                <span>playbook.</span>
              </span>
            </h1>
            <p>
              Describe your task to find the skills and references your agent can use, one stage at a time.
              For animation examples and reusable prompts, open the{" "}
              <Link href="/playbook" prefetch={false} className="underline underline-offset-4">Motion Playbook</Link>.
            </p>
            <div className="hero-action-row">
              <ActionLink href="/mcp">Find my task kit</ActionLink>
              <Link href="/resources" className="hero-secondary">
                {resources} resources <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          <HeroField />
        </div>
        <div className="hero-bottom-row">
          <form
            className="studio-search"
            onSubmit={(event) => {
              event.preventDefault();
              router.push(
                `/mcp${query ? `?task=${encodeURIComponent(query)}` : ""}`,
              );
            }}
          >
            <Search size={18} />
            <input
              aria-label="Describe your task"
              placeholder="What are you making or changing?"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button aria-label="Find a task kit">
              <ArrowUpRight size={18} />
            </button>
          </form>
          <a className="scroll-cue" href="#browse">
            Browse the collection <ArrowDown size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
