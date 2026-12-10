import type { Domain, Resource, Skill } from "@/lib/registry";
import { repositoryUrl } from "@/lib/brand";
import type { FrozenBench, Scorecard } from "@/lib/proof";
import { KitWebMcp } from "./home/KitWebMcp";
import { Reveal } from "./home/Reveal";
import { HeroSection } from "./home/HeroSection";
import { HuntSection } from "./home/HuntSection";
import { BenchmarksSection } from "./home/BenchmarksSection";
import { PlaybookShowcase, type ShowcaseMotionItem } from "./home/PlaybookShowcase";
import { CatalogSpotlight } from "./home/CatalogSpotlight";

type Props = {
  featuredSkills: Skill[];
  featuredResources: Resource[];
  domains: Domain[];
  stats: { skills: number; resources: number; domains: number; featured: number };
  openWorld: { briefs: number; confidentWrong: number; correctReady: number };
  frozen: FrozenBench;
  scorecard: Scorecard;
  atlas: { discovered: number; routable: number };
  motionCount: number;
  motionShowcase: ShowcaseMotionItem[];
  mcpUrl: string;
  guideUrl: string;
};

const number = new Intl.NumberFormat("en");

export function Landing({
  featuredSkills,
  featuredResources,
  domains,
  stats,
  openWorld,
  frozen,
  scorecard,
  atlas,
  motionCount,
  motionShowcase,
  mcpUrl,
  guideUrl,
}: Props) {
  return (
    <div className="kh-home">
      <Reveal />
      <KitWebMcp />

      <HeroSection
        stats={stats}
        atlas={atlas}
        motionCount={motionCount}
        mcpUrl={mcpUrl}
        guideUrl={guideUrl}
      />

      <HuntSection routableCount={number.format(atlas.routable)} />

      <BenchmarksSection openWorld={openWorld} frozen={frozen} scorecard={scorecard} repositoryUrl={repositoryUrl} />

      <PlaybookShowcase items={motionShowcase} motionCount={motionCount} />

      <CatalogSpotlight
        featuredSkills={featuredSkills}
        featuredResources={featuredResources}
        domains={domains}
        stats={stats}
      />

      <section className="kh-trust kh-section" aria-labelledby="kh-trust-title">
        <div data-reveal>
          <p className="kh-eyebrow">Pedigree</p>
          <h2 id="kh-trust-title">Every skill has papers.</h2>
        </div>
        <dl className="kh-trust-list" data-reveal>
          <div>
            <dt>Pinned</dt>
            <dd>Vendored skills are byte-for-byte copies of a recorded upstream commit, checked on every validation run.</dd>
          </div>
          <div>
            <dt>Licensed</dt>
            <dd>Only freely redistributable licenses are delivered. Unverified entries are listed openly, not hidden.</dd>
          </div>
          <div>
            <dt>Scripts never run</dt>
            <dd>Community skills are mirrored as text. Bundled scripts are not copied or executed.</dd>
          </div>
          <div>
            <dt>Open</dt>
            <dd>MIT-licensed code, a public benchmark with its losses, and an llms.txt map any agent can read.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
