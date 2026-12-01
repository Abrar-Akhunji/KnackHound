import { notFound } from "next/navigation";
import { JsonLd } from "@/components/CatalogDirectory";
import { motionEntries, motionEntry, motionPath } from "@/lib/motion";
import { absolute, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => motionEntries.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props) {
  const entry = motionEntry((await params).id);
  if (!entry) return {};
  return pageMetadata(motionPath(entry.id), `${entry.title} | Motion Playbook`, entry.summary);
}

export default async function MotionExamplePage({ params }: Props) {
  const entry = motionEntry((await params).id);
  if (!entry) notFound();
  return (
    <article className="page-wrap catalog-directory motion-example">
      <nav aria-label="Breadcrumb"><a href="/playbook#directory">Motion Playbook directory</a></nav>
      <header>
        <h1>{entry.title}</h1>
        <p>{entry.summary}</p>
        <a href={`/motion-playbook/index.html#/c/${entry.id}`}>
          {entry.concept ? "Open concept in Motion Playbook" : "Open live demo in Motion Playbook"}
        </a>
      </header>
      <section>
        <h2>How it works</h2>
        <p>{entry.docs.how}</p>
        <p>{entry.docs.use}</p>
        <dl>
          <dt>Techniques</dt><dd>{entry.tech.join(", ")}</dd>
          <dt>Interaction</dt><dd>{entry.interaction.join(", ")}</dd>
          <dt>Difficulty</dt><dd>{entry.difficulty}</dd>
        </dl>
      </section>
      <section>
        <h2>Source and license</h2>
        <p>{entry.license}</p>
        <p>{entry.attribution}</p>
        <ul>
          {entry.refs.map((ref) => <li key={`${ref.kind}-${ref.id}`}>{ref.label}</li>)}
          {entry.links.map((link) => <li key={link.url}><a href={link.url}>{link.label}</a></li>)}
        </ul>
      </section>
      <section>
        <h2>Implementation prompt</h2>
        <p><a href={`/api/kit?motion=${entry.id}&format=markdown`}>Read the prompt as Markdown</a></p>
        <details>
          <summary>Show the full prompt</summary>
          <pre>{entry.prompt}</pre>
        </details>
      </section>
      <JsonLd data={{
        "@type": "WebPage", name: entry.title, description: entry.summary, url: absolute(motionPath(entry.id)),
        isPartOf: { "@type": "CollectionPage", name: "Motion Playbook", url: absolute("/playbook") },
      }} />
    </article>
  );
}
