"use client";

import { useEffect, useRef, useState } from "react";
import type { DemoKit } from "@/lib/proof";

const statusLabel: Record<string, string> = { ready: "READY", partial: "PARTIAL", no_match: "NO MATCH" };

// Real find_kit results computed at build time, replayed as a short terminal session.
export function TrackPanel({ demos }: { demos: DemoKit[] }) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(demos[0]?.brief.length ?? 0);
  const [paused, setPaused] = useState(false);
  const reduced = useRef(false);
  const demo = demos[index];

  useEffect(() => {
    reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (reduced.current) { setTyped(demo.brief.length); return; }
    setTyped(0);
    let count = 0;
    const timer = setInterval(() => {
      count += 1;
      setTyped(count);
      if (count >= demo.brief.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [demo.brief]);

  useEffect(() => {
    if (paused || reduced.current) return;
    const timer = setTimeout(() => setIndex((value) => (value + 1) % demos.length), 6200);
    return () => clearTimeout(timer);
  }, [index, paused, demos.length]);

  const done = typed >= demo.brief.length;
  return (
    <figure
      className="kh-track"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="kh-track-bar">
        <span className="kh-track-lights" aria-hidden="true"><i /><i /><i /></span>
        <span>find_kit</span>
        <span className="kh-track-live">live result</span>
      </div>
      <div role="tablist" aria-label="Example briefs" className="kh-track-tabs">
        {demos.map((item, position) => (
          <button
            key={item.brief}
            role="tab"
            aria-selected={position === index}
            onClick={() => setIndex(position)}
          >
            {position + 1}
          </button>
        ))}
      </div>
      <div className="kh-track-body" aria-live="polite">
        <p className="kh-track-brief">
          <span className="kh-track-prompt" aria-hidden="true">›</span>
          <span className="sr-only">{demo.brief}</span>
          <span aria-hidden="true">{demo.brief.slice(0, typed)}</span>
          {!done && <span className="kh-caret" aria-hidden="true" />}
        </p>
        <div className="kh-track-result" data-show={done} key={index}>
          <p className="kh-track-status" data-status={demo.status}>
            <i aria-hidden="true" />
            {statusLabel[demo.status] ?? demo.status}
            {demo.stages.length > 0 && <span>{demo.stages.join("  →  ")}</span>}
          </p>
          {demo.picks.length > 0 ? (
            <ul>
              {demo.picks.map((pick, position) => (
                <li key={pick} style={{ "--i": position } as React.CSSProperties}>{pick}</li>
              ))}
            </ul>
          ) : (
            <p className="kh-track-honest">No skill claimed. {demo.note}</p>
          )}
          <p className="kh-track-note">{demo.status === "ready" ? demo.note : "An honest no is part of the product."}</p>
        </div>
      </div>
      <figcaption className="sr-only">Example KnackHound results for three briefs.</figcaption>
    </figure>
  );
}
