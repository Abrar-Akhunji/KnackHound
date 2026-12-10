import "@astryxdesign/core/astryx.css";
import { Stack } from "@astryxdesign/core/Stack";
import { notFound } from "next/navigation";
import { maintainerName, projectEmail, repositoryUrl } from "@/lib/brand";
import { pageMetadata } from "@/lib/seo";

const pages = {
  about: {
    title: "About KnackHound",
    description: "The open-source project that helps AI agents find verified skills and developer resources.",
    content: <>
      <p>KnackHound is an open-source project maintained by {maintainerName}. It helps AI agents find task-specific skills, developer resources and verification steps.</p>
      <p>Browse the <a href="/skills">skill catalog</a> or <a href="/mcp">connect over MCP</a>. The <a href={repositoryUrl}>source repository</a> documents the catalog, routing benchmarks, and source and licensing policies.</p>
    </>,
  },
  contact: {
    title: "Contact KnackHound",
    description: "Contact the KnackHound maintainer or open a public issue.",
    content: <>
      <p>Email the maintainer at <a href={`mailto:${projectEmail}`}>{projectEmail}</a> for project enquiries.</p>
      <p>Use <a href={`${repositoryUrl}/issues`}>GitHub Issues</a> to report a bug or suggest a catalog update.</p>
    </>,
  },
  terms: {
    title: "Terms and licenses",
    description: "Find the license terms for KnackHound and catalogued third-party material.",
    content: <>
      <p>The KnackHound source code is available under the <a href={`${repositoryUrl}/blob/main/LICENSE`}>MIT license</a>.</p>
      <p>Third-party material retains its own terms. Check each catalog entry for its source and license, or read the <a href={`${repositoryUrl}/blob/main/THIRD_PARTY_NOTICES.md`}>third-party notices</a> before reusing material.</p>
    </>,
  },
};

type Props = { params: Promise<{ projectPage: string }> };
export const dynamicParams = false;

function projectPage(path: string) {
  if (!Object.hasOwn(pages, path)) notFound();
  return pages[path as keyof typeof pages];
}

export function generateStaticParams() {
  return Object.keys(pages).map((projectPage) => ({ projectPage }));
}

export async function generateMetadata({ params }: Props) {
  const { projectPage: slug } = await params;
  const { title, description } = projectPage(slug);
  return pageMetadata(`/${slug}`, title, description);
}

export default async function ProjectPage({ params }: Props) {
  const { title, content } = projectPage((await params).projectPage);
  return (
    <Stack as="article" className="page-wrap prose" gap={3}>
      <h1>{title}</h1>
      {content}
    </Stack>
  );
}
