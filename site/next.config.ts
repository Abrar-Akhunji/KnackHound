import release from "../catalog/counts.json";
import manifest from "../package.json";
import { skills } from "../registry/skills.json";
import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const approved = new Set(manifest.files.filter(file => file.startsWith("skills/")));
const blocked = skills.filter(skill => !approved.has(skill.path + "/"));
const nextConfig: NextConfig = {
  env: {
    // Propagate managed archive mode normalization to the bundled server only on Hostinger.
    ...(process.env.KNACKHOUND_HOSTINGER_RUNTIME === "1" ? { KNACKHOUND_HOSTINGER_RUNTIME: "1" } : {}),
    KNACKHOUND_RELEASE: release.revision,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@modelcontextprotocol/sdk", "mysql2"],
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  outputFileTracingExcludes: {
    "/*": blocked.map(skill => "../" + skill.path + "/**/*"),
  },
  outputFileTracingIncludes: {
    "/api/**/*": ["./.work/notices.json", "../LICENSE", "../registry/**/*.json", "../skills/**/*", "../catalog/federated/**/*"],
    "/llms.txt": ["../registry/**/*.json", "../catalog/federated/**/*"],
    "/mcp": ["../registry/**/*.json", "../catalog/federated/**/*"],
    "/skills/[domain]/[slug]": ["../skills/**/*"],
  },
  async headers() {
    return [
      {
        source: "/",
        headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain"' }],
      },
      ...["index.html", "preview.html"].map((file) => ({
        source: `/motion-playbook/${file}`,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      })),
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default function config(phase: string): NextConfig {
  return {
    ...nextConfig,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
