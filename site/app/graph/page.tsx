import { pageMetadata } from "@/lib/seo";
import { GraphPage } from "@/components/GraphPage";
import { domains, skills } from "@/lib/registry";
export const metadata = pageMetadata("/graph", "Skill Map | KnackHound", "Explore relationships between KnackHound domains and the agent skills they contain.");
export default function Page() {
  return <GraphPage skills={skills} domains={domains} />;
}
