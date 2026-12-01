import { absolute, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/CatalogDirectory";
import { siteName } from "@/lib/brand";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SkillDetailPage } from "@/components/explorer/SkillDetailPage";
import { getSkillDetail, skills } from "@/lib/registry";
import { skillTitle } from "@/lib/catalog";

type Params = { domain: string; slug: string };
type Props = { params: Promise<Params> };
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return skills.map((skill) => ({
    domain: skill.domain,
    slug: skill.id.slice(skill.domain.length + 1),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain, slug } = await params;
  const skill = skills.find((entry) => entry.id === `${domain}/${slug}`);
  if (!skill) return { title: `Skill not found | ${siteName}` };
  return pageMetadata(`/skills/${skill.id}`, `${skillTitle(skill.displayName)} agent skill | ${siteName}`, skill.description);
}

export default async function Page({ params }: Props) {
  const { domain, slug } = await params;
  const detail = getSkillDetail(`${domain}/${slug}`);
  if (!detail) notFound();
  return <>
    <JsonLd data={{
      "@type": "WebPage", name: skillTitle(detail.skill.displayName), description: detail.skill.description,
      url: absolute(`/skills/${detail.skill.id}`), isPartOf: { "@type": "CollectionPage", url: absolute("/skills"), name: "Agent skills" },
    }} />
    <SkillDetailPage detail={detail} />
  </>;
}
