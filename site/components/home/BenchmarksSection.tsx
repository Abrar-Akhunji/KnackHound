import { ArrowUpRight } from "lucide-react";
import baselineBench from "../../../bench/baseline.json";
import finalBench from "../../../bench/final.json";
import knackHound from "../../../bench/competitors/knackhound.json";
import skillsSh from "../../../bench/competitors/skills-sh.json";
import skillsMp from "../../../bench/competitors/skillsmp.json";
import skillKit from "../../../bench/competitors/rohitg00.json";
import type { FrozenBench, OpenWorldStats, Scorecard } from "@/lib/proof";
import type { ComparisonRow } from "./BenchmarkComparison";
import { DeferredBenchmarkExplorer } from "./DeferredBenchmarkExplorer";

type Props = {
  openWorld: OpenWorldStats;
  frozen: FrozenBench;
  scorecard: Scorecard;
  repositoryUrl: string;
};

function searchResult(result: { eligible: number; responses: number; allComponentsTop3Metadata: number; anyResults: number }) {
  return result.eligible && result.responses === result.eligible
    ? { complete: result.allComponentsTop3Metadata, any: result.anyResults, total: result.eligible }
    : null;
}

function usableSizes(rows: { id: string; usable: boolean; bytes: number }[], original: boolean) {
  return rows
    .filter((row) => row.usable && (!original || row.id.startsWith("review-")))
    .map((row) => row.bytes)
    .sort((a, b) => a - b);
}

const frontier = {
  public: {
    total: finalBench.publicCases.length,
    recorded: usableSizes(finalBench.publicCases, false),
    baseline: usableSizes(baselineBench.publicCases, false),
  },
  original: {
    total: finalBench.groups.originalReview.briefs,
    recorded: usableSizes(finalBench.publicCases, true),
    baseline: usableSizes(baselineBench.publicCases, true),
  },
};

const peers: ComparisonRow[] = [
  ...[
    { name: "KnackHound", method: "Router skill shortlist", data: knackHound },
    { name: "skills.sh", method: "Search endpoint", data: skillsSh },
    { name: "SkillsMP", method: "Keyword API", data: skillsMp },
    { name: "SkillKit", method: "Local marketplace v1.24.0", data: skillKit },
  ].map(({ name, method, data }) => ({
    name,
    method,
    original: searchResult(data.originalReview),
    heldOut: searchResult(data.heldOut),
  })),
  { name: "Superpowers", method: "Host-driven workflow", original: null, heldOut: null },
  { name: "Tessl", method: "Skill search and evaluation", original: null, heldOut: null },
];

function routingMetrics(group: "all" | "heldOut") {
  return ([
    ["usableKit", "Usable kits", "Every required component covered by a READY kit."],
    ["confidentWrong", "Incorrect READY calls", "Lower is better."],
    ["correctNoMatchOrPartial", "Correct abstention or partial", "Measured on briefs expected to have a gap."],
    ["constraintAdherence", "Constraint checks passed", "Tools, formats, actions, and budgets."],
    ["responsesUnder2KiB", "First responses under 2 KiB", "Counted across the entire selected set."],
  ] as const).map(([metric, label, note]) => ({
    label,
    note,
    recorded: finalBench.groups[group][metric],
    baseline: finalBench.baseline[group][metric],
  }));
}

const routing = { all: routingMetrics("all"), heldOut: routingMetrics("heldOut") };

export function BenchmarksSection({ openWorld, frozen, scorecard, repositoryUrl }: Props) {
  const original = knackHound.originalReview;
  const bestPeer = Math.max(skillsSh.originalReview.allComponentsTop3Metadata,
    skillsMp.originalReview.allComponentsTop3Metadata, skillKit.originalReview.allComponentsTop3Metadata);

  return (
    <section className="kh-proof kh-section" aria-labelledby="kh-proof-title">
      <header className="kh-section-head kh-section-head-row">
        <section>
          <p className="kh-eyebrow">Benchmark results</p>
          <h2 id="kh-proof-title">Find more of what your task needs.</h2>
          <p>Compare how completely each tested tool finds skills for a brief, and see how much context KnackHound needs to deliver a usable kit.</p>
        </section>
        <a className="kh-text-link" href={`${repositoryUrl}/tree/main/bench`} data-cursor="Bench">
          Benchmark methodology <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      <section className="kh-bench-takeaway" aria-labelledby="kh-bench-takeaway-title">
        <h3 id="kh-bench-takeaway-title">Most complete matches in the recorded peer test</h3>
        <p>
          KnackHound’s first three skill results covered every required component on
          {" "}<strong>{original.allComponentsTop3Metadata} of {original.eligible} original briefs</strong>.
          The next measured platform covered <strong>{bestPeer} of {original.eligible}</strong>.
        </p>
        <p>
          The {frozen.recordedOn} routing snapshot recorded a median first response of <strong>{frozen.p50Bytes.after} bytes</strong> across {frozen.briefs} briefs.
          On the current router’s open-world check, <strong>{openWorld.confidentWrong} of {openWorld.briefs}</strong> briefs received an incorrect READY result.
        </p>
        <a className="kh-text-link" href={`${repositoryUrl}/tree/main/bench/competitors`}>
          Peer methods and raw results <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </section>
      <DeferredBenchmarkExplorer frontier={frontier} peers={peers} routing={routing} snapshotLabel={frozen.label} />
      <p className="kh-bench-intro">
        The {scorecard.briefs}-brief CI baseline ({scorecard.recordedOn}) records {scorecard.recallAt5}% recall in the first five
        and {scorecard.readyPrecision}% precision on READY results.
        {frozen.heldOutConfidentWrong.later && (
          <> A later held-out run recorded {frozen.heldOutConfidentWrong.later.count} incorrect READY calls out of{" "}
            {frozen.heldOutConfidentWrong.later.total}. <a href={`${repositoryUrl}/blob/main/docs/BENCHMARKS.md`}>Later benchmark results</a></>
        )}
      </p>
    </section>
  );
}
