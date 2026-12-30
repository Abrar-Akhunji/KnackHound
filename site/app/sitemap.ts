import type { MetadataRoute } from "next";
import { motionEntries, motionPath } from "@/lib/motion";
import { federatedSkills, skills } from "@/lib/registry";
import { absolute, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];
  return [
    "/", "/skills", "/skills/community", "/skills/motion-film-kit", "/resources", "/playbook", "/mcp", "/graph",
    "/reviewed", "/submit",
    ...skills.map(({ id }) => `/skills/${id}`),
    ...federatedSkills.map(({ id }) => `/skills/${id}`),
    ...motionEntries.map(({ id }) => motionPath(id)),
  ].map((path) => ({ url: absolute(path)! }));
}
