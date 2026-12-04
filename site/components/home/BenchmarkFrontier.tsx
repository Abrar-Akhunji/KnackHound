"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import { useInView } from "framer-motion";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";

const budgets = [512, 1024, 1536, 2048, 2560];
const budgetLimit = budgets[budgets.length - 1];
const plotWidth = 500;
const plotHeight = 240;
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

type Cohort = "public" | "original";
export type FrontierCohort = { total: number; recorded: number[]; baseline: number[] };

function curve(sizes: number[], x: (bytes: number) => number, y: (count: number) => number) {
  let path = `M0 ${y(0)}`;
  let count = 0;
  for (const bytes of sizes) {
    if (bytes > budgetLimit) break;
    path += `H${x(bytes)}V${y(++count)}`;
  }
  return `${path}H${plotWidth}`;
}

function atBudget(sizes: number[], budget: number) {
  return sizes.filter((bytes) => bytes <= budget).length;
}

export function BenchmarkFrontier({ cohorts }: { cohorts: Record<Cohort, FrontierCohort> }) {
  const [cohort, setCohort] = useState<Cohort>("public");
  const [budget, setBudget] = useState(1024);
  const [hoveredBudget, setHoveredBudget] = useState<number | null>(null);
  const plot = useRef<SVGSVGElement>(null);
  const inView = useInView(plot, { once: true, amount: 0.25 });
  const fillId = useId();
  const { total, recorded, baseline } = cohorts[cohort];
  const activeBudget = hoveredBudget ?? budget;
  const recordedCount = atBudget(recorded, activeBudget);
  const baselineCount = atBudget(baseline, activeBudget);
  const maxShare = Math.max(5, ...Object.values(cohorts).map((item) =>
    Math.ceil(10 * Math.max(atBudget(item.recorded, budgetLimit), atBudget(item.baseline, budgetLimit)) / item.total),
  )) / 10;
  const levels = Array.from({ length: 6 }, (_, index) => (1 - index / 5) * maxShare);
  const x = (bytes: number) => bytes / budgetLimit * plotWidth;
  const y = (count: number) => (1 - count / total / maxShare) * plotHeight;
  const recordedPath = curve(recorded, x, y);
  const baselinePath = curve(baseline, x, y);

  function inspect(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === "touch") return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.round((event.clientX - left) / width * budgets.length) - 1;
    setHoveredBudget(budgets[Math.max(0, Math.min(index, budgets.length - 1))]);
  }

  return (
    <section className="kh-frontier kh-frontier-view" aria-labelledby="kh-frontier-title">
      <header className="kh-bench-panel-head">
        <h3 id="kh-frontier-title">Usable kits by response budget</h3>
        <SegmentedControl
          label="Public benchmark briefs"
          value={cohort}
          size="sm"
          onChange={(value) => setCohort(value === "original" ? "original" : "public")}
        >
          <SegmentedControlItem value="public" label={`All public · ${cohorts.public.total}`} />
          <SegmentedControlItem value="original" label={`Original · ${cohorts.original.total}`} />
        </SegmentedControl>
      </header>
      <p className="kh-bench-intro">Each step adds the usable kits that fit as the first-response budget increases.</p>
      <figure className="kh-frontier-figure" aria-labelledby="kh-frontier-title">
        <p className="kh-frontier-axis">Briefs with a usable kit (%)</p>
        <section className="kh-frontier-chart" aria-label="Response budget chart">
          <ul className="kh-frontier-scale" aria-hidden="true">
            {levels.map((level) => <li key={level}>{percent.format(level)}</li>)}
          </ul>
          <svg
            ref={plot}
            className="kh-frontier-plot"
            data-revealed={inView ? "" : undefined}
            viewBox={`0 0 ${plotWidth} ${plotHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            onPointerMove={inspect}
            onPointerLeave={() => setHoveredBudget(null)}
          >
            <defs>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                <stop className="kh-frontier-gradient" offset="0%" stopOpacity=".35" />
                <stop className="kh-frontier-gradient" offset="100%" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <g className="kh-frontier-grid">
              {levels.map((level, index) => (
                <line key={level} x1="0" y1={index * plotHeight / 5} x2={plotWidth} y2={index * plotHeight / 5} />
              ))}
              <line x1="0" y1="0" x2="0" y2={plotHeight} />
            </g>
            <g key={cohort}>
              <g className="kh-frontier-reveal">
                <path d={`${recordedPath}V${plotHeight}H0Z`} fill={`url(#${fillId})`} />
                <path className="kh-frontier-line" d={recordedPath} />
              </g>
              <path className="kh-frontier-line is-baseline" d={baselinePath} />
              {budgets.map((limit) => {
                const baselineMark = `M${x(limit)} ${y(atBudget(baseline, limit))}h.01`;
                const recordedMark = `M${x(limit)} ${y(atBudget(recorded, limit))}h.01`;
                return (
                  <g key={limit}>
                    <path className="kh-frontier-baseline-point" d={baselineMark} />
                    <path className="kh-frontier-baseline-center" d={baselineMark} />
                    <path className="kh-frontier-point" d={recordedMark} />
                  </g>
                );
              })}
            </g>
            <line className="kh-frontier-guide" x1={x(activeBudget)} x2={x(activeBudget)} y1="0" y2={plotHeight} />
            <path className="kh-frontier-point is-selected" d={`M${x(activeBudget)} ${y(recordedCount)}h.01`} />
          </svg>
          <p className="kh-frontier-zero" aria-hidden="true">0</p>
          <section className="kh-frontier-budgets" aria-label="Inspect a response budget">
            {budgets.map((limit) => (
              <button
                type="button"
                key={limit}
                aria-label={`${limit / 1024} KiB budget`}
                aria-pressed={budget === limit}
                data-preview={activeBudget === limit ? "" : undefined}
                onClick={() => setBudget(limit)}
              >
                {limit / 1024}
              </button>
            ))}
          </section>
          <p className="kh-frontier-axis kh-frontier-x">First-response budget (KiB)</p>
        </section>
        <figcaption className="kh-frontier-readout">
          <p className="kh-frontier-budget"><strong>{activeBudget / 1024} KiB</strong><small>{activeBudget.toLocaleString("en-US")} bytes per response</small></p>
          <p className="kh-frontier-key is-recorded"><strong>{recordedCount} / {total} <small>({percent.format(recordedCount / total)})</small></strong><small>Recorded router</small></p>
          <p className="kh-frontier-key is-baseline"><strong>{baselineCount} / {total} <small>({percent.format(baselineCount / total)})</small></strong><small>Frozen baseline</small></p>
        </figcaption>
      </figure>
      <p className="sr-only" role="status">
        {cohort === "public" ? "All public briefs" : "Original briefs"}, up to {budget / 1024} KiB.
        Recorded router {atBudget(recorded, budget)} of {total}. Baseline {atBudget(baseline, budget)} of {total}.
      </p>
      <p className="kh-bench-intro">A usable kit is marked READY, covers every required component, and passes incompatibility checks. The Routing view includes held-out totals.</p>
    </section>
  );
}
