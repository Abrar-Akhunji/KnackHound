import type { MetadataRoute } from "next";
import { motionEntries, motionPath } from "@/lib/motion";
import { skills } from "@/lib/registry";
import { absolute, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];
  return [
    "/", "/skills", "/resources", "/playbook", "/mcp", "/graph",
    ...skills.map(({ id }) => `/skills/${id}`),
    ...motionEntries.map(({ id }) => motionPath(id)),
  ].map((path) => ({ url: absolute(path)! }));
}
