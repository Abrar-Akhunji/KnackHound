import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, GitCommitHorizontal } from "lucide-react";
import { absolute, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/CatalogDirectory";
import { siteName } from "@/lib/brand";
import { federatedSkills } from "@/lib/registry";
import { SkillBadges } from "@/components/explorer/SkillBadges";
import { cliSupportsAdd, publishedCli } from "@/lib/release";

type Params = { id: string[] };
type Props = { params: Promise<Params> };
export const dynamicParams = false;

const byId = new Map(federatedSkills.map((skill) => [skill.id, skill]));
const lookup = (segments: string[]) => byId.get(["federated", ...segments.map(decodeURIComponent)].join("/"));

export function generateStaticParams(): Params[] {
  return federatedSkills.map((skill) => ({ id: skill.id.split("/").slice(1) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = lookup((await params).id);
  if (!skill) return { title: `Skill not found | ${siteName}` };
  return pageMetadata(`/skills/${skill.id}`, `${skill.title} agent skill | ${siteName}`, skill.description);
}

export default async function Page({ params }: Props) {
  const skill = lookup((await params).id);
  if (!skill) notFound();
  const references = skill.files.filter(({ kind }) => kind !== "script");
  const scripts = skill.files.filter(({ kind }) => kind === "script");
  return (
    <article className="page-wrap detail-page">
      <JsonLd data={{
        "@type": "WebPage", name: skill.title, description: skill.description,
        url: absolute(`/skills/${skill.id}`), isPartOf: { "@type": "CollectionPage", url: absolute("/skills"), name: "Agent skills" },
      }} />
      <nav className="detail-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/skills"><ArrowLeft size={15} /> All skills</Link>
        <p>{skill.upstream.repo}</p>
        <p aria-current="page">{skill.title}</p>
      </nav>
      <header className="detail-header">
        <p className="detail-domain">Community skill · {skill.stage}</p>
        <h1>{skill.title}</h1>
        <p className="detail-description">{skill.description}</p>
        <SkillBadges license={skill.license} quality={skill.quality} />
        <a href={skill.url} target="_blank" rel="noreferrer" className="detail-source-link">
          Read the pinned SKILL.md <ArrowUpRight size={15} />
        </a>
      </header>
      <section className="detail-body">
        <section className="detail-instructions">
          <header className="detail-reading-heading">
            <h2>Get this skill</h2>
            <p>Pinned to the upstream commit below and checked against its recorded SHA-256.</p>
          </header>
          <p>
            <a className="detail-source-link" href={"/api/kit?" + new URLSearchParams({ id: skill.id, format: "archive" })}>
              Download the skill folder <ArrowUpRight size={15} />
            </a>
          </p>
          <p>
            Agents connected to KnackHound over MCP can read it directly with <code>get_skill</code> and the ID{" "}
            <code>{skill.id}</code>.
          </p>
          {cliSupportsAdd() && <pre className="federated-install"><code>npx knackhound@{publishedCli} add {skill.id}</code></pre>}
          <p>This is third-party content: review it before relying on it.</p>
          {(references.length > 0 || scripts.length > 0) && (
            <>
              <h2>Files</h2>
              <ul>
                {references.map(({ name }) => <li key={name}><code>{name}</code></li>)}
                {scripts.map(({ name }) => (
                  <li key={name}><code>{name}</code> (script, installed only with --include-scripts, never run)</li>
                ))}
              </ul>
            </>
          )}
        </section>
        <aside className="detail-context" aria-label="Source information">
          <section className="detail-source">
            <p className="detail-rail-label">About this source</p>
            <h2>{skill.upstream.repo}</h2>
            <dl>
              <dt>License</dt>
              <dd>{skill.license}</dd>
              <dt>Skill identifier</dt>
              <dd>{skill.id}</dd>
              {skill.lastVerified && <><dt>Last verified</dt><dd>{skill.lastVerified.slice(0, 10)}</dd></>}
              {skill.scanFlags.length > 0 && <><dt>Trust scan notes</dt><dd>{skill.scanFlags.join(", ")}</dd></>}
            </dl>
            <p className="detail-commit">
              <GitCommitHorizontal size={14} /> <code>{skill.upstream.commit.slice(0, 12)}</code>
            </p>
            <a href={`https://github.com/${skill.upstream.repo}`} target="_blank" rel="noreferrer">
              Repository <ArrowUpRight size={14} />
            </a>
          </section>
        </aside>
      </section>
    </article>
  );
}
