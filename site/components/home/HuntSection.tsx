"use client";

import type { PointerEvent } from "react";

type Step = {
  no: string;
  title: string;
  body: string;
  tag: string;
};

export function HuntSection({ routableCount }: { routableCount: string }) {
  const steps: Step[] = [
    {
      no: "01",
      title: "Sniff",
      tag: "Parse constraints",
      body: "Reads your brief, stack and hard boundaries such as “design only” or “free resources only”. Limits are never traded away.",
    },
    {
      no: "02",
      title: "Track",
      tag: "Curated + verified",
      body: `Searches curated skills first, then ${routableCount} license-checked community skills pinned to exact immutable commits.`,
    },
    {
      no: "03",
      title: "Point",
      tag: "Evidence gate",
      body: "Claims READY only with evidence: the right kind of task and verified coverage for every named technology.",
    },
    {
      no: "04",
      title: "Fetch",
      tag: "Stage by stage",
      body: "Hands over one stage at a time with its verification check. Unsure? Returns a transparent shortlist, never a blind guess.",
    },
  ];

  const handleMove = (event: PointerEvent<HTMLLIElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--sx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--sy", `${event.clientY - rect.top}px`);
  };

  return (
    <section className="kh-hunt kh-section" aria-labelledby="kh-hunt-title">
      <header className="kh-section-head" data-reveal>
        <p className="kh-eyebrow">How the hound hunts</p>
        <h2 id="kh-hunt-title">From a sentence to the one skill that fits.</h2>
      </header>
      <ol className="kh-steps">
        {steps.map((step) => (
          <li key={step.no} data-reveal onPointerMove={handleMove}>
            <div className="kh-step-head">
              <span className="kh-step-no">{step.no}</span>
              <span className="kh-step-tag">{step.tag}</span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
