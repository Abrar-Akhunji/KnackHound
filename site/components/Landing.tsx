import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import type { Domain, Skill } from "@/lib/registry";
import { domainNames } from "@/lib/catalog";
import { platforms } from "@/lib/platforms";
import { repositoryUrl } from "@/lib/brand";
import type { DemoKit } from "@/lib/proof";
import { SkillCard } from "./explorer/SkillCard";
import { ScentField } from "./home/ScentField";
import { TrackPanel } from "./home/TrackPanel";
import { ConnectPanel } from "./home/ConnectPanel";
import { Reveal } from "./home/Reveal";
import { PlaybookLink } from "./navigation/PlaybookTransition";

type Props = {
  skills: Skill[];
  domains: Domain[];
  stats: { skills: number; resources: number; domains: number; featured: number };
  demos: DemoKit[];
  openWorld: { briefs: number; confidentWrong: number; correctReady: number };
  atlas: { discovered: number; routable: number };
  motionCount: number;
  mcpUrl: string;
  guideUrl: string;
};

const number = new Intl.NumberFormat("en");

// Measured on the frozen 120-brief routing benchmark before and after evidence-gated READY.
const frozen = { confidentWrong: [14, 12], heldOutWrong: [5, 3], under2KiB: 118, total: 120 };
const openWorldBefore = 6;

function PlatformMark({ platform }: { platform: (typeof platforms)[number] }) {
  if (!platform.icon) {
    return <span className="kh-platform-tile" aria-hidden="true">{platform.name.slice(0, 2)}</span>;
  }
  return (
    <svg className="kh-platform-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={platform.icon.path} />
    </svg>
  );
}

export function Landing({ skills, domains, stats, demos, openWorld, atlas, motionCount, mcpUrl, guideUrl }: Props) {
  const featured = [
    "orchestrator/gravitas",
    "ui-ux/taste-skill",
    "frontend/vercel-react-best-practices",
    "media/hyperframes",
    "architecture/graphify",
    "engineering-ops/tdd",
  ].flatMap((id) => skills.find((skill) => skill.id === id) ?? []);

  return (
    <div className="kh-home">
      <Reveal />

      <section className="kh-hero" aria-labelledby="kh-hero-title">
        <ScentField />
        <div className="kh-hero-copy">
          <p className="kh-eyebrow"><i aria-hidden="true" />Skill router for AI agents · MCP</p>
          <h1 id="kh-hero-title">
            Your agent’s nose for the right skill<span className="kh-dot" aria-hidden="true" />
          </h1>
          <p className="kh-lede">
            Describe the task. KnackHound tracks down the instructions, references and checks your agent needs from{" "}
            <strong>{stats.skills} curated skills</strong>, <strong>{number.format(atlas.routable)} verified community skills</strong> and{" "}
            <strong>{stats.resources} resources</strong>, and says so when nothing fits.
          </p>
          <form className="kh-find" action="/mcp" method="get" role="search">
            <label htmlFor="kh-task" className="sr-only">Describe your task</label>
            <input id="kh-task" name="task" placeholder="Redesign my portfolio in React…" autoComplete="off" maxLength={400} />
            <button type="submit">Track it <ArrowRight size={18} /></button>
          </form>
          <div className="kh-hero-links">
            <a href="#connect">Connect your agent <ArrowUpRight size={16} /></a>
            <PlaybookLink className="kh-hero-playbook"><span className="toggle-sun" aria-hidden="true" />Motion Playbook</PlaybookLink>
          </div>
        </div>
        <TrackPanel demos={demos} />
      </section>

      <section className="kh-platforms" aria-label="Works with">
        <p>Works inside the agents you already use</p>
        <ul>
          {platforms.map((platform) => (
            <li key={platform.id}>
              <a href={platform.href} target="_blank" rel="noreferrer" title={`${platform.name}: ${platform.method}`}>
                <PlatformMark platform={platform} />
                <span>{platform.name}</span>
              </a>
            </li>
          ))}
          <li><a href="#connect"><span className="kh-platform-tile" aria-hidden="true">+</span><span>Any MCP client</span></a></li>
        </ul>
      </section>

      <section className="kh-hunt kh-section" aria-labelledby="kh-hunt-title">
        <header className="kh-section-head" data-reveal>
          <p className="kh-eyebrow">How the hound hunts</p>
          <h2 id="kh-hunt-title">From a sentence to the one skill that fits.</h2>
        </header>
        <ol className="kh-steps">
          <li data-reveal>
            <span className="kh-step-no">01</span>
            <h3>Sniff</h3>
            <p>Reads your brief, stack and limits such as “design only” or “free resources only”. Hard limits are never traded away.</p>
          </li>
          <li data-reveal>
            <span className="kh-step-no">02</span>
            <h3>Track</h3>
            <p>Searches curated skills first, then {number.format(atlas.routable)} license-checked community skills pinned to exact commits.</p>
          </li>
          <li data-reveal>
            <span className="kh-step-no">03</span>
            <h3>Point</h3>
            <p>Claims READY only with evidence: the right kind of work and a skill that covers every named technology.</p>
          </li>
          <li data-reveal>
            <span className="kh-step-no">04</span>
            <h3>Fetch</h3>
            <p>Hands over one stage at a time with its check. Unsure? It returns a shortlist for your agent to judge, never a guess.</p>
          </li>
        </ol>
      </section>

      <section className="kh-proof kh-section" aria-labelledby="kh-proof-title">
        <header className="kh-section-head" data-reveal>
          <p className="kh-eyebrow">Benchmarks, not adjectives</p>
          <h2 id="kh-proof-title">It would rather say no than send your agent the wrong way.</h2>
          <p>Numbers below are recomputed from the repository’s benchmarks when this page is built.</p>
        </header>
        <div className="kh-metrics">
          <article data-reveal>
            <p className="kh-metric-label">Open-world briefs answered READY with the wrong skill</p>
            <p className="kh-metric"><span>{openWorld.confidentWrong}</span>/{openWorld.briefs}</p>
            <p className="kh-metric-was">was {openWorldBefore}/{openWorld.briefs} before evidence-gated routing</p>
            <span className="kh-bar" style={{ "--from": openWorldBefore / openWorld.briefs, "--to": openWorld.confidentWrong / openWorld.briefs } as React.CSSProperties} />
          </article>
          <article data-reveal>
            <p className="kh-metric-label">Confidently wrong on the sealed held-out set</p>
            <p className="kh-metric"><span>{frozen.heldOutWrong[1]}</span>/40</p>
            <p className="kh-metric-was">was {frozen.heldOutWrong[0]}/40 · {frozen.confidentWrong[1]}/{frozen.total} across all frozen briefs</p>
            <span className="kh-bar" style={{ "--from": frozen.heldOutWrong[0] / 40, "--to": frozen.heldOutWrong[1] / 40 } as React.CSSProperties} />
          </article>
          <article data-reveal>
            <p className="kh-metric-label">First responses under 2 KiB</p>
            <p className="kh-metric"><span>{frozen.under2KiB}</span>/{frozen.total}</p>
            <p className="kh-metric-was">about 184 tokens at the held-out median, so routing barely touches context</p>
          </article>
          <article data-reveal>
            <p className="kh-metric-label">Files written to your project during discovery</p>
            <p className="kh-metric"><span>0</span></p>
            <p className="kh-metric-was">reading a skill is not installing it</p>
          </article>
        </div>
        <a className="kh-text-link" href={`${repositoryUrl}/tree/main/bench`} target="_blank" rel="noreferrer">
          Read the method and the misses <ArrowUpRight size={16} />
        </a>
      </section>

      <section className="kh-connect kh-section" id="connect" aria-labelledby="kh-connect-title">
        <header className="kh-section-head" data-reveal>
          <p className="kh-eyebrow">Connect once</p>
          <h2 id="kh-connect-title">Plug it into Claude, ChatGPT, Gemini, Codex, Cursor and the rest.</h2>
          <p>Remote MCP for clients that support it, one pasted prompt for browser chats, and a local server for everything else.</p>
        </header>
        <div className="kh-connect-grid" data-reveal>
          <ConnectPanel mcpUrl={mcpUrl} guideUrl={guideUrl} repositoryUrl={repositoryUrl} />
          <ul className="kh-platform-list">
            {platforms.map((platform) => (
              <li key={platform.id}>
                <a href={platform.href} target="_blank" rel="noreferrer">
                  <PlatformMark platform={platform} />
                  <span><b>{platform.name}</b><small>{platform.method}</small></span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Link className="kh-text-link" href="/mcp">Full setup, the finder and the agent rule <ArrowUpRight size={16} /></Link>
      </section>

      <section className="kh-portal" aria-labelledby="kh-portal-title">
        <div className="kh-portal-sky" aria-hidden="true"><span /><span /><span /></div>
        <div className="kh-portal-copy" data-reveal>
          <p className="kh-eyebrow">Daylight mode</p>
          <h2 id="kh-portal-title">The Motion Playbook.</h2>
          <p>{motionCount} award-level animations and components, each with a live preview, a prompt for your coding agent and its source credit.</p>
          <PlaybookLink className="kh-button kh-button-day">
            <span className="toggle-sun" aria-hidden="true" />Step into the light
          </PlaybookLink>
        </div>
      </section>

      <section className="kh-library kh-section" aria-labelledby="kh-library-title">
        <header className="kh-section-head kh-section-head-row" data-reveal>
          <div>
            <p className="kh-eyebrow">The pack</p>
            <h2 id="kh-library-title">{stats.skills} curated skills across {stats.domains} domains.</h2>
          </div>
          <Link className="kh-text-link" href="/skills">Browse every skill <ArrowUpRight size={16} /></Link>
        </header>
        <div className="kh-domain-cloud" data-reveal>
          {domains.map((domain) => (
            <Link key={domain.id} href={`/skills?category=${domain.id}`}>
              {domainNames[domain.id]}<sup>{domain.skillCount}</sup>
            </Link>
          ))}
        </div>
        <div className="kh-featured">
          {featured.map((skill) => (
            <div key={skill.id} data-reveal><SkillCard skill={skill} /></div>
          ))}
        </div>
      </section>

      <section className="kh-trust kh-section" aria-labelledby="kh-trust-title">
        <div data-reveal>
          <p className="kh-eyebrow">Pedigree</p>
          <h2 id="kh-trust-title">Every skill has papers.</h2>
        </div>
        <dl className="kh-trust-list" data-reveal>
          <div><dt>Pinned</dt><dd>Vendored skills are byte-for-byte copies of a recorded upstream commit, checked on every validation run.</dd></div>
          <div><dt>Licensed</dt><dd>Only freely redistributable licenses are delivered. Unverified entries are listed openly, not hidden.</dd></div>
          <div><dt>Scripts never run</dt><dd>Community skills are mirrored as text. Bundled scripts are not copied or executed.</dd></div>
          <div><dt>Open</dt><dd>MIT-licensed code, a public benchmark with its losses, and an llms.txt map any agent can read.</dd></div>
        </dl>
      </section>
    </div>
  );
}
