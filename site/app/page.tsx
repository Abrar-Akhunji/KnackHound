import { JsonLd } from "@/components/CatalogDirectory";
import { absolute, pageMetadata, siteOrigin } from "@/lib/seo";
import { Landing } from "@/components/Landing";
import { siteName, tagline } from "@/lib/brand";
import { motionEntries } from "@/lib/motion";
import { atlas, demoKits, openWorld } from "@/lib/proof";
import { domains, skills, stats } from "@/lib/registry";

const description = `${siteName} finds the right skill for your AI agent's task across ${stats.skills} curated skills, ${stats.resources} developer resources and ${motionEntries.length} Motion Playbook animations, and says so when nothing fits.`;
export const metadata = pageMetadata("/", `${siteName} | ${tagline}`, description);
export const dynamic = "force-static";

// The deployed origin, or the current public deployment when none is configured.
const origin = siteOrigin ?? "https://knackhound.vercel.app";

export default function Page() {
  return (
    <>
      <JsonLd data={{ "@type": "WebSite", name: siteName, url: absolute("/"), description }} />
      <Landing
        skills={skills}
        domains={domains}
        stats={stats}
        demos={demoKits()}
        openWorld={openWorld()}
        atlas={atlas}
        motionCount={motionEntries.length}
        mcpUrl={`${origin}/api/mcp`}
        guideUrl={`${origin}/llms.txt`}
      />
    </>
  );
}
