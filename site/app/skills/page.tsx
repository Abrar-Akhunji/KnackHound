import Link from "next/link";
import { CatalogDirectory } from "@/components/CatalogDirectory";
import counts from "../../../catalog/counts.json";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/explorer/CatalogBrowser";
import {
  domains,
  generatedAt,
  resourceCategories,
  resources,
  skills,
} from "@/lib/registry";
const description = "KnackHound skills are reusable instructions for coding agents. Browse by domain and open a skill to read its instructions, source, license and supporting files.";
export const metadata = pageMetadata("/skills", "Agent skills directory | KnackHound", description);
export default function SkillsPage() {
  return (
    <>
      <p className="page-wrap community-callout">
        These are the {counts.curated} curated skills. Find a kit also searches {counts.community.toLocaleString("en-US")} license-checked
        community skills: <Link href="/skills/community">browse community skills</Link>.
      </p>
      <Suspense
        fallback={<div className="page-wrap page-heading">Loading skills…</div>}
      >
        <CatalogBrowser
          mode="skills"
          skills={skills}
          resources={[]}
          domains={domains}
          categories={[]}
          generatedAt={generatedAt}
        />
      </Suspense>
      <CatalogDirectory title="Agent skills directory" description={description} path="/skills" groups={domains.map((group) => ({
        id: `directory-${group.id}`, name: group.name,
        entries: skills.filter((skill) => skill.domain === group.id).map((skill) => ({
          id: skill.id.replace("/", "-"), title: skill.displayName, href: `/skills/${skill.id}`,
        })),
      }))} />
    </>
  );
}
