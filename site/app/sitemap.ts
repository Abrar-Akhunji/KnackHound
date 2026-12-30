import type { MetadataRoute } from "next";
import { motionEntries, motionPath } from "@/lib/motion";
import { federatedSkills, generatedAt, skills } from "@/lib/registry";
import { absolute, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];
  const catalogPages = ["/skills", "/resources", "/graph"];
  const projectPages = ["/", "/about", "/contact", "/terms"];

  return [
    ...projectPages.map((path) => ({ url: absolute(path)!, lastModified: "2026-12-10" })),
    ...catalogPages.map((path) => ({ url: absolute(path)!, lastModified: generatedAt })),
    ...[
      "/skills/community", "/skills/motion-film-kit", "/playbook", "/mcp", "/reviewed", "/submit",
      ...skills.map(({ id }) => `/skills/${id}`),
      ...federatedSkills.map(({ id }) => `/skills/${id}`),
      ...motionEntries.map(({ id }) => motionPath(id)),
    ].map((path) => ({ url: absolute(path)! })),
  ];
}
