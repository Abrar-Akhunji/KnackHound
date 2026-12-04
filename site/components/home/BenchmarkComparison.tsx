"use client";

import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { BenchmarkMeasure } from "./BenchmarkMeasure";

type Cohort = "original" | "heldOut";
type DiscoveryResult = { total: number; complete: number; any: number };

export type ComparisonRow = {
  name: string;
  method: string;
} & Record<Cohort, DiscoveryResult | null>;

export function PeerDiscovery({ rows }: { rows: ComparisonRow[] }) {
  const [cohort, setCohort] = useState<Cohort>("original");
  const [metric, setMetric] = useState<"complete" | "any">("complete");
  const ranked = [...rows].sort((a, b) => (b[cohort]?.[metric] ?? -1) - (a[cohort]?.[metric] ?? -1));

  return (
    <section className="kh-frontier-view" aria-labelledby="kh-peer-title">
      <header className="kh-bench-panel-head">
        <h3 id="kh-peer-title">Skill discovery by platform</h3>
        <SegmentedControl label="Peer benchmark briefs" value={cohort} size="sm"
          onChange={(value) => setCohort(value === "heldOut" ? "heldOut" : "original")}>
          <SegmentedControlItem value="original" label="Original · 12" />
          <SegmentedControlItem value="heldOut" label="Held-out · 40" />
        </SegmentedControl>
      </header>
      <label className="kh-bench-select">
        Scoring rule
        <select value={metric} onChange={(event) => setMetric(event.target.value === "any" ? "any" : "complete")}>
          <option value="complete">Every component in the first three</option>
          <option value="any">At least one result</option>
        </select>
      </label>
      <p className="kh-bench-intro">
        {metric === "complete"
          ? "A match means the first three skill results name every component required by the brief."
          : "This counts briefs that returned a skill result, including results that missed the required components."}
        {" "}Each platform received the same brief text. Scores use metadata from the tested search surfaces.
      </p>
      <ul className="kh-bench-chart" role="list" aria-label="Peer results from highest to lowest">
        {ranked.map((row) => {
          const result = row[cohort];
          return (
            <li key={row.name} data-knackhound={row.name === "KnackHound" ? "" : undefined}>
              <p className="kh-bench-platform">
                <strong>{row.name}</strong>
                <small>{row.method}</small>
              </p>
              {result ? (
                <p className="kh-bench-measure" key={`${cohort}-${metric}`}>
                  <BenchmarkMeasure count={result[metric]} total={result.total} />
                </p>
              ) : <p className="kh-bench-unmeasured">Unmeasured</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
