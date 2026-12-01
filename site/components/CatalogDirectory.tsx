import type { ReactNode } from "react";
import { absolute } from "@/lib/seo";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
  }} />;
}

type DirectoryEntry = { id: string; title: string; href: string; description?: string };
type DirectoryGroup = { id: string; name: string; entries: DirectoryEntry[] };

export function CatalogDirectory({ title, description, path, groups, children, primary = false }: {
  title: string;
  description: string;
  path: string;
  groups: DirectoryGroup[];
  children?: ReactNode;
  primary?: boolean;
}) {
  const Heading = primary ? "h1" : "h2";
  const all = groups.flatMap((group) => group.entries);
  return (
    <section className="page-wrap catalog-directory" id="directory" aria-labelledby="directory-title">
      <Heading id="directory-title">{title}</Heading>
      <p>{description}</p>
      {children}
      {groups.map((group) => (
        <details key={group.id} id={group.id}>
          <summary>{group.name} ({group.entries.length})</summary>
          <ul>
            {group.entries.map(({ id, title, href, description: summary }) => (
              <li key={id} id={id}><a href={href}>{title}</a>{summary && <p>{summary}</p>}</li>
            ))}
          </ul>
        </details>
      ))}
      <JsonLd data={{
        "@type": "CollectionPage", name: title, description, url: absolute(path),
        mainEntity: {
          "@type": "ItemList", numberOfItems: all.length,
          itemListElement: all.map(({ title, href }, i) => ({
            "@type": "ListItem", position: i + 1, name: title,
            url: href.startsWith("/") ? absolute(href) : href,
          })),
        },
      }} />
    </section>
  );
}
