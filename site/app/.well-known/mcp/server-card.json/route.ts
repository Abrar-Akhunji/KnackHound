import { publicSiteOrigin, repositoryUrl, siteName } from "@/lib/brand";
import { siteOrigin } from "@/lib/seo";
import project from "../../../../../package.json";

export const dynamic = "force-static";

export function GET() {
  const origin = siteOrigin ?? publicSiteOrigin;
  return Response.json({
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    name: "online.knackhound/knackhound",
    title: siteName,
    version: project.version,
    description: "Find verified AI agent skills, developer resources, and Motion Playbook examples.",
    protocolVersion: "2025-06-18",
    serverInfo: { name: "knackhound", title: siteName, version: project.version },
    transport: { type: "streamable-http", endpoint: origin + "/api/mcp" },
    capabilities: { tools: {}, prompts: {} },
    documentationUrl: origin + "/mcp",
    repository: { url: repositoryUrl, source: "github" },
    remotes: [{ type: "streamable-http", url: origin + "/api/mcp" }],
  });
}
