import { JsonLd } from "@/components/CatalogDirectory";
import { absolute, pageMetadata } from "@/lib/seo";
import { Landing } from "@/components/Landing";
import { domains, generatedAt, resources, skills, stats } from "@/lib/registry";
const description = `Browse ${stats.skills} agent skills, ${stats.resources} developer resources, and Motion Playbook animations. Find source credits and implementation prompts for your next project.`;
export const metadata = pageMetadata("/", "KnackHound | Agent skills, developer resources and motion", description);
export const dynamic = "force-static";
export default function Page() {
  return (
    <>
      <JsonLd data={{ "@type": "WebSite", name: "KnackHound", url: absolute("/"), description }} />
      <Landing
        skills={skills}
        domains={domains}
        resources={resources}
        stats={stats}
        generatedAt={generatedAt}
      />
    </>
  );
}
