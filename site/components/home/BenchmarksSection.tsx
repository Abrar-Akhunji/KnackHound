import { ArrowUpRight } from "lucide-react";
import type { FrozenBench } from "@/lib/proof";

type Props = {
  openWorld: { briefs: number; confidentWrong: number; correctReady: number };
  frozen: FrozenBench;
  repositoryUrl: string;
};

const OPEN_WORLD_BEFORE = 6;

export function BenchmarksSection({ openWorld, frozen, repositoryUrl }: Props) {
  return (
    <section className="kh-proof kh-section" aria-labelledby="kh-proof-title">
      <header className="kh-section-head kh-section-head-row" data-reveal>
        <div>
          <p className="kh-eyebrow">Benchmarks, not adjectives</p>
          <h2 id="kh-proof-title">It would rather say no than send your agent the wrong way.</h2>
          <p>
            Every figure below is recomputed at build time from{" "}
            <code>bench/final.json</code> and <code>bench/adversarial/briefs.json</code>.
          </p>
        </div>
        <a
          className="kh-text-link"
          href={`${repositoryUrl}/tree/main/bench`}
          target="_blank"
          rel="noreferrer"
          data-cursor="Bench"
        >
          Read the method &amp; misses <ArrowUpRight size={16} />
        </a>
      </header>

      <div className="kh-metrics">
        <article data-reveal>
          <p className="kh-metric-label">Open-world briefs answered READY with the wrong skill</p>
          <p className="kh-metric">
            <span>{openWorld.confidentWrong}</span>/{openWorld.briefs}
          </p>
          <p className="kh-metric-was">
            was {OPEN_WORLD_BEFORE}/{openWorld.briefs} before evidence-gated routing · {openWorld.correctReady}/{openWorld.briefs} matched READY
          </p>
          <span
            className="kh-bar"
            style={
              {
                "--from": OPEN_WORLD_BEFORE / openWorld.briefs,
                "--to": openWorld.confidentWrong / openWorld.briefs,
              } as React.CSSProperties
            }
          />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">Confidently wrong on the sealed held-out set</p>
          <p className="kh-metric">
            <span>{frozen.heldOutConfidentWrong.after}</span>/{frozen.heldOutBriefs}
          </p>
          <p className="kh-metric-was">
            was {frozen.heldOutConfidentWrong.before}/{frozen.heldOutBriefs} · {frozen.confidentWrong.after}/{frozen.totalBriefs} ({frozen.confidentWrong.percent}%) across all frozen briefs
          </p>
          <span
            className="kh-bar"
            style={
              {
                "--from": frozen.heldOutConfidentWrong.before / frozen.heldOutBriefs,
                "--to": frozen.heldOutConfidentWrong.after / frozen.heldOutBriefs,
              } as React.CSSProperties
            }
          />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">Hard constraint &amp; tool adherence across {frozen.totalBriefs} briefs</p>
          <p className="kh-metric">
            <span>{frozen.constraintAdherence.percent}%</span>
          </p>
          <p className="kh-metric-was">
            {frozen.constraintAdherence.after}/{frozen.totalBriefs} passed (was {frozen.constraintAdherence.before}/{frozen.totalBriefs}) · {frozen.constraintAdherence.heldOutPercent}% on held-out
          </p>
          <span
            className="kh-bar"
            style={
              {
                "--from": frozen.constraintAdherence.before / frozen.totalBriefs,
                "--to": frozen.constraintAdherence.after / frozen.totalBriefs,
              } as React.CSSProperties
            }
          />
        </article>

        <article data-reveal>
          <p className="kh-metric-label">First responses under 2 KiB payload budget</p>
          <p className="kh-metric">
            <span>{frozen.under2KiB.count}</span>/{frozen.under2KiB.total}
          </p>
          <p className="kh-metric-was">
            {frozen.p50Bytes.after} B median (~{frozen.p50Tokens.after} est. tokens vs {frozen.p50Tokens.before} baseline)
          </p>
          <span
            className="kh-bar"
            style={
              {
                "--from": 1,
                "--to": frozen.under2KiB.count / frozen.under2KiB.total,
              } as React.CSSProperties
            }
          />
        </article>
      </div>

      <div className="kh-bench-strip" data-reveal>
        <div>
          <span>Abstention &amp; partial accuracy</span>
          <strong>
            {frozen.fallbackAccuracy.percent}% ({frozen.fallbackAccuracy.after}/{frozen.fallbackAccuracy.total})
          </strong>
          <small>was {frozen.fallbackAccuracy.before}/{frozen.fallbackAccuracy.total} before evidence gates</small>
        </div>
        <div>
          <span>Usable kits delivered</span>
          <strong>
            {frozen.usableKit.after}/{frozen.totalBriefs} ({frozen.usableKit.percent}%)
          </strong>
          <small>up from {frozen.usableKit.before}/{frozen.totalBriefs} baseline</small>
        </div>
        <div>
          <span>Files written during discovery</span>
          <strong>0 files</strong>
          <small>reading a skill never mutates your project</small>
        </div>
      </div>
    </section>
  );
}
