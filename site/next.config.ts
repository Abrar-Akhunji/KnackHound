import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@modelcontextprotocol/sdk", "mysql2"],
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  outputFileTracingIncludes: {
    "/api/**/*": ["../LICENSE", "../registry/**/*.json", "../skills/**/*", "../catalog/federated/**/*"],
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
