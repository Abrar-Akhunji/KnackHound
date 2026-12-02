"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Play, Pause } from "lucide-react";
import { PlaybookLink } from "@/components/navigation/PlaybookTransition";

export type ShowcaseMotionItem = {
  id: string;
  title: string;
  group: string;
  render: string;
  summary: string;
};

function LiveEffectCard({ item }: { item: ShowcaseMotionItem }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "140px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const previewKind = item.render === "react" ? "react" : item.render;
  const previewId = item.render === "react" ? item.id.replace(/^dc-/, "") : item.id;
  const src = `/motion-playbook/preview.html?id=${encodeURIComponent(previewId)}&k=${encodeURIComponent(previewKind)}&theme=dark`;

  return (
    <article className="kh-motion-card" data-reveal>
      <div
        ref={hostRef}
        className={`kh-motion-stage ${interactive ? "is-interactive" : ""}`}
      >
        {mounted ? (
          <iframe
            ref={frameRef}
            src={src}
            title={`${item.title} live preview`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
          />
        ) : (
          <div className="kh-motion-placeholder">Loading live preview…</div>
        )}
        <button
          type="button"
          className="kh-motion-toggle"
          aria-pressed={interactive}
          onClick={() => setInteractive((v) => !v)}
          data-cursor={interactive ? "Release" : "Interact"}
        >
          {interactive ? <Pause size={12} /> : <Play size={12} />}
          <span>{interactive ? "Release" : "Interact"}</span>
        </button>
      </div>

      <div className="kh-motion-meta">
        <div className="kh-motion-badges">
          <span className="kh-tag-pill">{item.group}</span>
          <span className="kh-tag-pill is-subtle">{item.render}</span>
        </div>
        <h3>
          <Link href={`/playbook/${item.id}`} data-cursor="Inspect">
            {item.title}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </h3>
        <p>{item.summary}</p>
      </div>
    </article>
  );
}

export function PlaybookShowcase({
  items,
  motionCount,
}: {
  items: ShowcaseMotionItem[];
  motionCount: number;
}) {
  return (
    <section className="kh-playbook-band kh-section" aria-labelledby="kh-playbook-title">
      <header className="kh-section-head kh-section-head-row" data-reveal>
        <div>
          <p className="kh-eyebrow">
            <i aria-hidden="true" />
            Live from Motion Playbook
          </p>
          <h2 id="kh-playbook-title">
            {motionCount} award-level animations, running live inside KnackHound.
          </h2>
          <p>
            Interact with real shaders, dithered globes, kinetic typography and 3D physics directly here—or step into the full light-theme Playbook.
          </p>
        </div>
        <PlaybookLink className="kh-button kh-button-blaze" data-cursor="Dawn">
          <span className="toggle-sun is-dark-dot" aria-hidden="true" />
          <span>Open Motion Playbook</span>
        </PlaybookLink>
      </header>

      <div className="kh-motion-grid">
        {items.map((item) => (
          <LiveEffectCard key={item.id} item={item} />
        ))}
      </div>

      <div className="kh-portal" aria-labelledby="kh-portal-title">
        <div className="kh-portal-sky" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="kh-portal-copy" data-reveal>
          <p className="kh-eyebrow">Daylight mode</p>
          <h2 id="kh-portal-title">The Motion Playbook.</h2>
          <p>
            {motionCount} live previews, parameter controls, reusable agent prompts and recorded source attribution in one daylight workspace.
          </p>
          <PlaybookLink className="kh-button kh-button-day" data-cursor="Enter">
            <span className="toggle-sun" aria-hidden="true" />
            <span>Step into the light</span>
          </PlaybookLink>
        </div>
      </div>
    </section>
  );
}
