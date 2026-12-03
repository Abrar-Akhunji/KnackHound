import { ArrowUpRight } from "lucide-react";
import type { FrozenBench, Ratio, Scorecard } from "@/lib/proof";

type Props = {
  openWorld: { briefs: number; confidentWrong: number; correctReady: number };
  frozen: FrozenBench;
  scorecard: Scorecard;
  repositoryUrl: string;
};

// Recorded in bench/adversarial/README.md for the router before evidence-gated READY (both splits).
const OPEN_WORLD_BEFORE = 6;

// A count and its percentage always come from the same record.
const fraction = (ratio: Ratio) => `${ratio.count}/${ratio.total}`;
const share = (ratio: Ratio) => `${ratio.percent}%`;
const bar = (from: number, to: number) => ({ "--from": from, "--to": to }) as React.CSSProperties;

export function BenchmarksSection({ openWorld, frozen, scorecard, repositoryUrl }: Props) {
  return (
    <section className="kh-proof kh-section" aria-labelledby="kh-proof-title">
      <header className="kh-section-head kh-section-head-row" data-reveal>
        <div>
          <p className="kh-eyebrow">Benchmarks, not adjectives</p>
          <h2 id="kh-proof-title">It would rather say no than send your agent the wrong way.</h2>
          <p>
            Open-world figures are recomputed from the current router at build time. The scorecard is the baseline CI
            enforces on every pull request. Frozen figures are a labelled snapshot from <code>bench/final.json</code>.
          </p>
        </div>
        <a className="kh-text-link" href={`${repositoryUrl}/tree/main/bench`} target="_blank" rel="noreferrer" data-cursor="Bench">
          Read the method &amp; misses <ArrowUpRight size={16} />
        </a>
      </header>

      <div className="kh-metrics">
        <article data-reveal>
          <p className="kh-metric-label">Open-world briefs answered READY with the wrong skill · current router</p>
          <p className="kh-metric">
            <span>{openWorld.confidentWrong}</span>/{openWorld.briefs}
          </p>
          <p className="kh-metric-was">
            {OPEN_WORLD_BEFORE}/{openWorld.briefs} on the router before evidence-gated READY · {openWorld.correctReady}/{openWorld.briefs} correct READY ·
            small sample
          </p>
          <span className="kh-bar" style={bar(OPEN_WORLD_BEFORE / openWorld.briefs, openWorld.confidentWrong / openWorld.briefs)} />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">Confidently wrong across {scorecard.briefs} stratified briefs · CI baseline {scorecard.recordedOn}</p>
          <p className="kh-metric">
            <span>{scorecard.confidentWrong}%</span>
          </p>
          <p className="kh-metric-was">
            READY is right {scorecard.readyPrecision}% of the time · abstains correctly on {scorecard.correctAbstain}% of briefs nothing fits
          </p>
          <span className="kh-bar" style={bar(1, scorecard.confidentWrong / 100)} />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">Hard constraint &amp; tool adherence · {frozen.label}</p>
          <p className="kh-metric">
            <span>{share(frozen.constraintAdherence.after)}</span>
          </p>
          <p className="kh-metric-was">
            {fraction(frozen.constraintAdherence.after)} passed (was {fraction(frozen.constraintAdherence.before)}) ·{" "}
            {fraction(frozen.constraintAdherence.heldOut)} on held-out
          </p>
          <span className="kh-bar" style={bar(frozen.constraintAdherence.before.percent / 100, frozen.constraintAdherence.after.percent / 100)} />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">First responses under the 2 KiB budget · {frozen.label}</p>
          <p className="kh-metric">
            <span>{frozen.under2KiB.after.count}</span>/{frozen.under2KiB.after.total}
          </p>
          <p className="kh-metric-was">
            {frozen.p50Bytes.after} B median (~{frozen.p50Tokens.after} est. tokens vs {frozen.p50Tokens.before} baseline)
          </p>
          <span className="kh-bar" style={bar(1, frozen.under2KiB.after.percent / 100)} />
        </article>
      </div>

      <div className="kh-bench-strip" data-reveal>
        <div>
          <span>Retrieval: an acceptable skill in the first five</span>
          <strong>{scorecard.recallAt5}%</strong>
          <small>finding a candidate, not a complete kit · {scorecard.briefs} briefs</small>
        </div>
        <div>
          <span>Usable complete kits · frozen snapshot</span>
          <strong>
            {fraction(frozen.usableKit.after)} ({share(frozen.usableKit.after)})
          </strong>
          <small>was {fraction(frozen.usableKit.before)} · recorded {frozen.recordedOn}</small>
        </div>
        <div>
          <span>Sealed held-out set (private fixture)</span>
          <strong>
            {fraction(frozen.heldOutConfidentWrong.after)} confidently wrong
          </strong>
          <small>
            {frozen.recordedOn} snapshot
            {frozen.heldOutConfidentWrong.later ? `; a later run recorded ${fraction(frozen.heldOutConfidentWrong.later)} (${frozen.heldOutConfidentWrong.laterSource})` : ""}.
            Not recomputed here.
          </small>
        </div>
      </div>
    </section>
  );
}
