"use client";

import "@astryxdesign/core/astryx.css";
import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { BenchmarkFrontier, type FrontierCohort } from "./BenchmarkFrontier";
import { BenchmarkMeasure, type BenchmarkResult } from "./BenchmarkMeasure";
import { PeerDiscovery, type ComparisonRow } from "./BenchmarkComparison";

type View = "budget" | "routing" | "peers";
export type RoutingMetric = { label: string; note: string; recorded: BenchmarkResult; baseline: BenchmarkResult };

export type BenchmarkExplorerProps = {
  frontier: Record<"public" | "original", FrontierCohort>;
  peers: ComparisonRow[];
  snapshotLabel: string;
  routing: Record<"all" | "heldOut", RoutingMetric[]>;
};

function RoutingQuality({ routing }: { routing: BenchmarkExplorerProps["routing"] }) {
  const [cohort, setCohort] = useState<"all" | "heldOut">("all");
  return (
    <section className="kh-frontier-view" aria-labelledby="kh-routing-title">
      <header className="kh-bench-panel-head">
        <h3 id="kh-routing-title">Routing quality against baseline</h3>
        <SegmentedControl label="Routing benchmark briefs" value={cohort} size="sm"
          onChange={(value) => setCohort(value === "heldOut" ? "heldOut" : "all")}>
          <SegmentedControlItem value="all" label="All · 120" />
          <SegmentedControlItem value="heldOut" label="Held-out · 40" />
        </SegmentedControl>
      </header>
      <ul className="kh-bench-stats" role="list">
        {routing[cohort].map(({ label, note, recorded, baseline }) => (
          <li key={label}>
            <h4>{label}</h4>
            <p className="kh-bench-note">{note}</p>
            <p className="kh-bench-cohort">Recorded</p>
            <p className="kh-bench-measure" key={cohort}><BenchmarkMeasure {...recorded} /></p>
            <p className="kh-bench-cohort">Baseline</p>
            <p className="kh-bench-measure is-baseline"><BenchmarkMeasure {...baseline} /></p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BenchmarkExplorer({ frontier, peers, routing, snapshotLabel }: BenchmarkExplorerProps) {
  const [view, setView] = useState<View>("budget");
  return (
    <section className="kh-bench-panel kh-bench-explorer" aria-label="Benchmark explorer">
      <header className="kh-bench-panel-head kh-bench-view-buttons">
        <SegmentedControl label="Benchmark view" value={view}
          onChange={(value) => setView(value === "peers" ? "peers" : value === "routing" ? "routing" : "budget")}>
          <SegmentedControlItem value="budget" label="Budget" />
          <SegmentedControlItem value="routing" label="Routing" />
          <SegmentedControlItem value="peers" label="Peer discovery" />
        </SegmentedControl>
      </header>
      <section hidden={view !== "budget"}><BenchmarkFrontier cohorts={frontier} /><p className="kh-bench-intro">{snapshotLabel}.</p></section>
      <section hidden={view !== "routing"}><RoutingQuality routing={routing} /><p className="kh-bench-intro">{snapshotLabel}.</p></section>
      <section hidden={view !== "peers"}><PeerDiscovery rows={peers} /></section>
    </section>
  );
}
