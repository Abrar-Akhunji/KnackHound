import { publicSiteOrigin, repositoryUrl, siteName } from "./brand";
import { siteOrigin } from "./seo";

const origin = siteOrigin ?? publicSiteOrigin;

export const discoveryLinks = [
  '<' + origin + '/llms.txt>; rel="describedby"; type="text/plain"',
  '<' + origin + '/home.md>; rel="alternate"; type="text/markdown"',
].join(", ");

export function homeMarkdown() {
  return new Response([
    "# " + siteName,
    "",
    "KnackHound is a free, open-source skill router for AI agents. Describe a task to find verified instructions, developer resources, and checks. Each catalog entry documents its source and license.",
    "",
    "## Explore KnackHound",
    "",
    "- [Agent skills](" + origin + "/skills)",
    "- [Developer resources](" + origin + "/resources)",
    "- [Reviewed community entries](" + origin + "/reviewed)",
    "- [Motion Playbook](" + origin + "/playbook)",
    "- [Connect over MCP](" + origin + "/mcp)",
    "- [Agent guide](" + origin + "/llms.txt)",
    "- [Source and benchmarks](" + repositoryUrl + ")",
    "",
  ].join("\n"), { headers: {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "private, no-store",
    "Link": discoveryLinks,
    "Vary": "Accept",
  } });
}
