import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  FileCode2,
  GitCommitHorizontal,
  Layers2,
  Scale,
} from "lucide-react";
import type { ReactNode } from "react";
import { isValidElement, Children } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CatalogArtwork } from "./CatalogArtwork";
import { SkillBadges } from "./SkillBadges";
import { domainNames, formatDate, skillTitle } from "@/lib/catalog";
import type { SkillDetail } from "@/lib/registry";
import { filmPath, filmRepo } from "@/lib/motion-film-kit";
import {
  SkillExportActions,
  SkillVisitRecorder,
} from "./SkillExportActions";

function stripFrontmatter(markdown: string) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(markdown);
  return match ? markdown.slice(match[0].length) : markdown;
}

function textContent(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : isValidElement<{ children?: ReactNode }>(child)
          ? textContent(child.props.children)
          : "",
    )
    .join("");
}

function headingId(children: ReactNode) {
  return textContent(children)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function sourceField(
  provenance: Record<string, unknown> | null,
  key: string,
  fallback: string,
) {
  return typeof provenance?.[key] === "string"
    ? (provenance[key] as string)
    : fallback;
}

export function SkillDetailPage({ detail }: { detail: SkillDetail }) {
  const { skill, instructions, provenance, quality } = detail;
  const { credit } = skill;
  const sourceUrl = credit?.href;
  const catalogPath = skill.path.split("/").map(encodeURIComponent).join("/");
  const documentBase = credit?.documentBase ??
    `https://github.com/abrar225/KnackHound/blob/main/${catalogPath}/`;
  const resolveLink = (href: string | undefined) => {
    if (
      !href ||
      href.startsWith("#") ||
      /^[a-z][a-z\d+.-]*:/i.test(href) ||
      href.startsWith("//")
    )
      return href;
    try {
      return new URL(href, documentBase).href;
    } catch {
      return href;
    }
  };
  const license = skill.license;
  const origin = credit?.pinnedCommit
    ? "Pinned upstream"
    : sourceUrl
      ? "External source"
      : "Catalog copy";
  const licenseStatus = sourceField(
    provenance,
    "licenseStatus",
    skill.licenseDetail ?? "Recorded in source",
  );
  const sourceDate = sourceField(
    provenance,
    "retrievedAt",
    skill.catalogedAt ?? "",
  );
  return (
    <article className="page-wrap detail-page">
      <SkillVisitRecorder id={skill.id} />
      <nav className="detail-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/skills">
          <ArrowLeft size={15} /> All skills
        </Link>
        <Link href={`/skills?category=${encodeURIComponent(skill.domain)}`}>
          {domainNames[skill.domain] ?? skill.domain}
        </Link>
        <p aria-current="page">{skill.displayName}</p>
      </nav>
      <figure className="detail-skill-cover">
        <CatalogArtwork
          kind="skills"
          id={skill.id}
          name={skillTitle(skill.displayName)}
          label={domainNames[skill.domain] ?? skill.domain}
          feature
        />
        <figcaption>
          <span>KnackHound catalog artwork</span>
          {credit ? (
            <a href={credit.href} target="_blank" rel="noreferrer">
              {credit.label} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ) : <span>Original source unverified</span>}
        </figcaption>
      </figure>
      <header className="detail-header">
        <p className="detail-domain">
          <Layers2 size={15} /> {domainNames[skill.domain] ?? skill.domain}
          {skill.featured && <em>Featured in the library</em>}
        </p>
        <h1>{skillTitle(skill.displayName)}</h1>
        <p className="detail-description">{skill.description}</p>
        {credit?.repository === filmRepo && (
          <aside className="film-link">
            <a href={filmPath + (skill.name === "motion-film-studio" ? "" : "#" + skill.name)}>
              Motion Film Kit <ArrowUpRight size={15} />
            </a>
            This page shows a pinned version. Get current directions and the full kit from GitHub.
          </aside>
        )}
        <SkillBadges license={license} quality={quality} />
        {sourceUrl && (
          <a href={sourceUrl} target="_blank" rel="noreferrer" className="detail-source-link">
            View original source <ArrowUpRight size={15} />
          </a>
        )}
      </header>
      <section className="detail-facts" aria-label="Skill metadata">
        <dl>
          <dt>
            <Scale size={15} /> License
          </dt>
          <dd>{license}</dd>
        </dl>
        <dl>
          <dt>
            <FileCode2 size={15} /> Files
          </dt>
          <dd>{skill.files}</dd>
        </dl>
        <dl>
          <dt>
            <CalendarDays size={15} /> Catalog retrieval
          </dt>
          <dd>
            {sourceDate ? (
              <time dateTime={sourceDate}>{formatDate(sourceDate)}</time>
            ) : (
              "Not recorded"
            )}
          </dd>
        </dl>
        <dl>
          <dt>
            <Layers2 size={15} /> Origin
          </dt>
          <dd>{origin}</dd>
        </dl>
      </section>
      <section className="detail-body">
        <section
          className="detail-instructions"
          id="detail-instructions"
          aria-labelledby="detail-instructions-title"
        >
          <header className="detail-reading-heading">
            <h2 id="detail-instructions-title">{quality.deliverable ? "The instructions" : "Availability"}</h2>
            <p>{quality.deliverable ? "Complete SKILL.md" : "Metadata only"}</p>
          </header>
          <section className="prose-skill detail-markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ node: _node, href, ...props }) => (
                  <a
                    {...props}
                    href={resolveLink(href)}
                    target={href?.startsWith("#") ? undefined : "_blank"}
                    rel={href?.startsWith("#") ? undefined : "noreferrer"}
                  />
                ),
                h1: ({ node: _node, children, ...props }) => (
                  <h2 {...props} id={headingId(children)}>
                    {children}
                  </h2>
                ),
                h2: ({ node: _node, children, ...props }) => (
                  <h2 {...props} id={headingId(children)}>
                    {children}
                  </h2>
                ),
                h3: ({ node: _node, children, ...props }) => (
                  <h3 {...props} id={headingId(children)}>
                    {children}
                  </h3>
                ),
              }}
            >
              {stripFrontmatter(instructions)}
            </ReactMarkdown>
          </section>
        </section>
        <aside
          className="detail-context"
          aria-label="Skill export and source information"
        >
          {quality.deliverable && <SkillExportActions
            id={skill.id}
            slug={skill.path.split("/").at(-1) ?? skill.name}
          />}
          <section className="detail-source" id="detail-source">
            <p className="detail-rail-label">About this source</p>
            <h2>{credit?.label ?? "Original source unverified"}</h2>
            <dl>
              {credit?.maintainer && <><dt>Upstream maintainer</dt><dd>{credit.maintainer}</dd></>}
              <dt>License status</dt>
              <dd>{licenseStatus}</dd>
              <dt>Skill identifier</dt>
              <dd>{skill.id}</dd>
            </dl>
            {credit?.pinnedCommit && (
              <p className="detail-commit">
                <GitCommitHorizontal size={14} />
                <code>{credit.pinnedCommit.slice(0, 12)}</code>
              </p>
            )}
            {sourceUrl && (
              <a href={sourceUrl} target="_blank" rel="noreferrer">
                Inspect original files <ArrowUpRight size={14} />
              </a>
            )}
            {skill.capabilities.length > 0 && (
              <section className="detail-capabilities">
                <h3>Included capabilities</h3>
                <ul>
                  {skill.capabilities.map((capability) => (
                    <li key={capability}>{capability}</li>
                  ))}
                </ul>
              </section>
            )}
          </section>
          <nav className="detail-page-links" aria-label="On this page">
            {quality.deliverable && <a href="#detail-instructions">Read instructions</a>}
            {quality.deliverable && <a href="#detail-export">Export this skill</a>}
            <a href="#detail-source">Source and license</a>
          </nav>
        </aside>
      </section>
    </article>
  );
}
