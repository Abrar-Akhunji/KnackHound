// Hostinger can generate a next.config.js that takes precedence over next.config.ts.
// Use its recognized filename and declare standalone output here to keep the trace rules.
const release = require("../catalog/counts.json");
const manifest = require("../package.json");
const { skills } = require("../registry/skills.json");
const path = require("node:path");

const approved = new Set(manifest.files.filter(file => file.startsWith("skills/")));
const blocked = skills.filter(skill => !approved.has(skill.path + "/"));
/** @type {import("next").NextConfig} */
module.exports = {
  ...(process.env.KNACKHOUND_HOSTINGER_RUNTIME === "1" ? { output: "standalone" } : {}),
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  env: {
    // Propagate managed archive mode normalization to the bundled server only on Hostinger.
    ...(process.env.KNACKHOUND_HOSTINGER_RUNTIME === "1" ? { KNACKHOUND_HOSTINGER_RUNTIME: "1" } : {}),
    KNACKHOUND_RELEASE: release.revision,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@modelcontextprotocol/sdk", "mysql2"],
  outputFileTracingRoot: path.resolve(__dirname, ".."),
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
      ...["/admin", "/stats", "/api/admin/:path*", "/api/stats"].map(source => ({
        source,
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      })),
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
