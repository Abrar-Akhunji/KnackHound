import { CatalogDirectory } from "@/components/CatalogDirectory";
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
const description = "KnackHound resources are tools, libraries and references for building software. Browse by category to compare their purpose and visit the original source.";
export const metadata = pageMetadata("/resources", "Developer resources directory | KnackHound", description);
export default function ResourcesPage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="page-wrap page-heading">Loading resources…</div>
        }
      >
        <CatalogBrowser
          mode="resources"
          skills={skills}
          resources={resources}
          domains={domains}
          categories={resourceCategories}
          generatedAt={generatedAt}
        />
      </Suspense>
      <CatalogDirectory title="Developer resources directory" description={description} path="/resources" groups={resourceCategories.map((group) => ({
        id: `directory-${group.id}`, name: group.name,
        entries: resources.filter((resource) => resource.category === group.id).map((resource) => ({
          id: resource.id, title: resource.name, href: resource.url, description: resource.description + " " + resource.why,
        })),
      }))} />
    </>
  );
}
