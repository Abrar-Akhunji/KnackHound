import { JsonLd } from "@/components/CatalogDirectory";
import { absolute, pageMetadata, siteOrigin } from "@/lib/seo";
import { Landing } from "@/components/Landing";
import { publicSiteOrigin, siteName, tagline } from "@/lib/brand";
import { motionEntries } from "@/lib/motion";
import { atlas, frozenBench, openWorld, scorecard } from "@/lib/proof";
import { domains, resources, skills, stats } from "@/lib/registry";
import type { ShowcaseMotionItem } from "@/components/home/PlaybookShowcase";

const description = `${siteName} finds the right skill for your AI agent's task across ${stats.skills} curated skills, ${stats.resources} developer resources and ${motionEntries.length} Motion Playbook animations, and says so when nothing fits.`;
export const metadata = pageMetadata("/", `${siteName} | ${tagline}`, description);
export const dynamic = "force-static";

const origin = siteOrigin ?? publicSiteOrigin;

const SHOWCASE_MOTION_IDS = [
  "dc-aurora",
  "dc-dither-globe",
  "character-sphere",
  "kinetic-type",
];

const FEATURED_RESOURCE_IDS = [
  "ui-skills",
  "motion-canvas",
  "playwright",
  "refactoring-guru",
  "prisma",
  "owasp-top-10",
];

const FEATURED_SKILL_IDS = [
  "orchestrator/gravitas",
  "ui-ux/taste-skill",
  "frontend/vercel-react-best-practices",
  "media/hyperframes",
  "architecture/graphify",
  "engineering-ops/tdd",
];

export default function Page() {
  const motionShowcase: ShowcaseMotionItem[] = SHOWCASE_MOTION_IDS.flatMap((id) => {
    const entry = motionEntries.find((item) => item.id === id);
    if (!entry) return [];
    return [
      {
        id: entry.id,
        title: entry.title,
        group: entry.group,
        render: entry.render,
        summary: entry.summary,
      },
    ];
  });

  const featuredSkills = FEATURED_SKILL_IDS.flatMap(
    (id) => skills.find((skill) => skill.id === id) ?? [],
  );

  const featuredResources = FEATURED_RESOURCE_IDS.flatMap(
    (id) => resources.find((item) => item.id === id) ?? [],
  );

  return (
    <>
      <JsonLd data={{ "@type": "WebSite", name: siteName, url: absolute("/"), description }} />
      <Landing
        featuredSkills={featuredSkills}
        featuredResources={featuredResources}
        domains={domains}
        stats={stats}
        openWorld={openWorld()}
        frozen={frozenBench()}
        scorecard={scorecard()}
        atlas={atlas}
        motionCount={motionEntries.length}
        motionShowcase={motionShowcase}
        mcpUrl={`${origin}/api/mcp`}
        guideUrl={`${origin}/llms.txt`}
      />
    </>
  );
}
