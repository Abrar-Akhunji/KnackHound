import Link from "next/link";
import { SubmissionForm } from "@/components/community/SubmissionForm";
import { groups } from "@/lib/community-groups";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/submit", "Submit a skill or resource | KnackHound",
  "Share a public skill or developer resource for review by the KnackHound maintainer.");

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const kind = (await searchParams).kind === "resource" ? "resource" : "skill";
  return (
    <article className="page-wrap kh-community">
      <nav><Link href="/reviewed">← Reviewed collection</Link><Link href="/admin">Admin review</Link></nav>
      <section className="kh-contribute">
        <header>
          <small>Contribute to KnackHound</small>
          <h1>Share a skill<br />or resource.</h1>
          <p>Found something worth using? Send a public link and explain the job it helps someone do.</p>
          <ol>
            <li><b>Submit a link</b> Your entry goes to a private queue.</li>
            <li><b>Get reviewed</b> An admin checks the source, description and license.</li>
            <li><b>Get discovered</b> Approved entries appear in search and the online collection.</li>
          </ol>
        </header>
        <SubmissionForm groups={groups} initialKind={kind} />
      </section>
    </article>
  );
}
