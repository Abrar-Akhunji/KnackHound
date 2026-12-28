import Link from "next/link";
import { CatalogDirectory } from "@/components/CatalogDirectory";
import { pageMetadata } from "@/lib/seo";
import { federatedSkills } from "@/lib/registry";
import counts from "../../../../catalog/counts.json";
import snapshot from "../../../../catalog/federated/snapshot.json";

const description = "Community agent skills KnackHound can route to: each one license-checked and pinned to an exact upstream commit. Pinned and licensed is not the same as proven effective; read a skill before relying on it.";
export const metadata = pageMetadata("/skills/community", "Community agent skills | KnackHound", description);

export default function CommunitySkillsPage() {
  const byRepo = new Map<string, typeof federatedSkills>();
  for (const skill of federatedSkills) {
    const list = byRepo.get(skill.upstream.repo) ?? [];
    list.push(skill);
    byRepo.set(skill.upstream.repo, list);
  }
  const verifiedAt = (snapshot as { verifiedAt?: string }).verifiedAt?.slice(0, 10) ?? "unknown";
  return (
    <>
      <section className="page-wrap page-heading">
        <h1>Community skills</h1>
        <p>{description}</p>
        <dl className="community-definitions">
          <dt>Curated · {counts.curated}</dt>
          <dd>{counts.curatedDeliverable} are available for delivery. The rest are listed for reference. <Link href="/skills">Browse curated skills</Link>.</dd>
          <dt>Community, deliverable · {counts.community.toLocaleString("en-US")}</dt>
          <dd>Listed below. Each has a permissive license found in its own folder or frontmatter, a pinned upstream commit and SHA-256, and passed a static scan for risky patterns. Find a kit searches all of them.</dd>
          <dt>Indexed · {counts.indexed.toLocaleString("en-US")}</dt>
          <dd>Everything discovered, including metadata-only entries whose license could not be verified and quarantined ones. Those are never delivered.</dd>
          <dt>What “verified” does not mean</dt>
          <dd>None of these checks shows that a skill works for your task or that its scripts are safe to run. KnackHound never runs bundled scripts.</dd>
          <dt>Snapshot</dt>
          <dd>Catalog verified on {verifiedAt}.</dd>
        </dl>
      </section>
      <CatalogDirectory title="Community skills by source repository" description={description} path="/skills/community"
        groups={[...byRepo.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([repo, list]) => ({
          id: "repo-" + repo.replace(/[^a-z0-9]+/gi, "-").toLowerCase(), name: repo,
          entries: list.map((skill) => ({ id: skill.id.replace(/[^a-z0-9]+/gi, "-"), title: skill.title, href: `/skills/${skill.id}` })),
        }))} />
    </>
  );
}
