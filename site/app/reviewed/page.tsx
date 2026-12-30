import Link from "next/link";
import { searchReviewed } from "@/lib/community-db";
import { pageMetadata } from "@/lib/seo";
import type { Results } from "@/lib/community";

export const metadata = pageMetadata("/reviewed", "Reviewed collection | KnackHound",
  "Browse recently approved skills and developer resources submitted by the KnackHound community.");
export const dynamic = "force-dynamic";

export default async function ReviewedPage({ searchParams }: {
  searchParams: Promise<{ kind?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const kind = params.kind === "skill" || params.kind === "resource" ? params.kind : "";
  const q = typeof params.q === "string" ? params.q.slice(0, 160) : "";
  const page = /^\d{1,5}$/.test(String(params.page)) ? Number(params.page) : 0;
  const href = (p: number) => "/reviewed?" + new URLSearchParams({ q, kind, page: String(p) });
  let results: Results | undefined;
  try { results = await searchReviewed({ q, kind, page }); }
  catch { /* The curated catalog stays available independently. */ }
  return (
    <article className="page-wrap kh-community">
      <nav><Link href="/skills">← Skills</Link><Link href="/resources">Resources</Link>
        <Link href="/submit" className="kh-submit">Submit a link →</Link></nav>
      <header>
        <small>Community contributions</small>
        <h1>Reviewed collection</h1>
        <p>Skills and resources approved by the KnackHound team. Each listing links to the original source. Check its license and contents before use.</p>
      </header>
      <form action="/reviewed" className="kh-lookup" role="search">
        <input aria-label="Search reviewed entries" type="search" name="q" defaultValue={q} maxLength={160} placeholder="Search names, topics and tags" />
        <select aria-label="Entry type" name="kind" defaultValue={kind}>
          <option value="">All entries</option><option value="skill">Skills</option><option value="resource">Resources</option>
        </select>
        <button type="submit">Search</button>
      </form>
      {!results ? <p role="alert">The reviewed collection is temporarily unavailable. You can still browse <Link href="/skills">curated skills</Link>.</p> :
        <>
          <p>{results.total} {results.total === 1 ? "entry" : "entries"}{q && " matching “" + q + "”"}</p>
          <ul className="kh-entries">
            {results.items.map(row => <li key={row.id} id={row.id}>
              <article>
                <small>{row.kind} / {row.category} · {row.published.slice(0, 10)}</small>
                <h2><a href={row.url} target="_blank" rel="ugc noreferrer">{row.title} ↗</a></h2>
                <p>{row.description}</p>
                <p>{new URL(row.url).hostname} · {row.license}{row.tags && " · " + row.tags}</p>
              </article>
              <a href={row.url} target="_blank" rel="ugc noreferrer">{row.kind === "skill" ? "Read pinned skill" : "Visit resource"} ↗</a>
            </li>)}
          </ul>
          {!results.items.length && <section className="kh-review-panel">
            <h2>{q || kind || page ? "No entries found" : "Share the first link"}</h2>
            <p>{q || kind || page ? <Link href="/reviewed">Clear filters</Link> :
              "New submissions appear here once an admin approves them."}</p>
            <Link href="/submit">Submit a skill or resource →</Link>
          </section>}
          <nav>
            {page > 0 && <Link href={href(page - 1)}>← Previous</Link>}
            {(page + 1) * 20 < results.total && <Link href={href(page + 1)}>Next →</Link>}
          </nav>
        </>}
      <p>Connected agents can call <code>search_reviewed</code>. For a direct lookup, use the <a href="/api/reviewed">public JSON feed</a>.</p>
    </article>
  );
}
