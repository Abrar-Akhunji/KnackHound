import fs from "node:fs";
import path from "node:path";
import verifiedSources from "./verified-skill-sources.json";

type Credit = {
  label: string;
  href: string;
  repository?: string;
  documentBase?: string;
  maintainer?: string;
  pinnedCommit?: string;
};

const verified = verifiedSources as Record<string, {
  repo: string;
  path: string;
  maintainer?: string;
}>;

function skillCredit(skill: Skill, source: { url?: unknown }): Credit | undefined {
  const upstream = skill.upstream;
  const override = verified[skill.id];
  if (upstream || override) {
    const repository = upstream?.repo ?? override.repo;
    const url = upstream?.url ?? `https://github.com/${repository}`;
    const ref = encodeURIComponent(upstream?.commit || upstream?.ref || "main");
    const folder = (upstream?.path ?? override.path).split("/").map(encodeURIComponent).join("/");
    return {
      label: repository,
      repository,
      href: `${url}/tree/${ref}/${folder}`,
      documentBase: `${url}/blob/${ref}/${folder}/`,
      maintainer: override?.maintainer,
      pinnedCommit: upstream?.commit,
    };
  }
  if (skill.origin === "source-page-extraction" && typeof source.url === "string" && source.url.startsWith("https://")) {
    return { label: new URL(source.url).hostname, href: source.url };
  }
}

export type Skill = {
  id: string;
  name: string;
  displayName: string;
  domain: string;
  path: string;
  description: string;
  descriptionSource: string;
  frontmatter: boolean;
  license: string;
  licenseDetail: string | null;
  origin: string;
  upstream: {
    repo: string;
    url: string;
    path: string;
    commit: string;
    ref: string;
  } | null;
  featured: boolean;
  capabilities: string[];
  files: number;
  catalogedAt?: string;
  credit?: Credit;
};

export type Domain = {
  id: string;
  name: string;
  description: string;
  path: string;
  skillCount: number;
  flagshipSkills: string[];
};

export type Resource = {
  id: string;
  name: string;
  url: string;
  type: string;
  pricing: string;
  license: string;
  description: string;
  why: string;
  install?: string;
  tags: string[];
  category: string;
};

type SkillsFile = {
  schemaVersion: string;
  generatedAt: string;
  count: number;
  featuredCount: number;
  skills: Skill[];
};

type DomainsFile = {
  schemaVersion: string;
  count: number;
  domains: Domain[];
};

type ResourcesFile = {
  schemaVersion: string;
  generatedAt: string;
  count: number;
  categories: { id: string; name: string; path: string; count: number }[];
  resources: Resource[];
};

const registryDir = path.resolve(process.cwd(), "..", "registry");

function readRegistry<T>(file: string): T {
  const full = path.join(registryDir, file);
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
}

const skillsFile = readRegistry<SkillsFile>("skills.json");
const domainsFile = readRegistry<DomainsFile>("domains.json");
const resourcesFile = readRegistry<ResourcesFile>("resources.json");

export const skills = skillsFile.skills.map((skill) => {
  const sourcePath = path.join(registryDir, "..", skill.path, "SOURCE.json");
  const source = fs.existsSync(sourcePath)
    ? JSON.parse(fs.readFileSync(sourcePath, "utf8"))
    : {};
  return {
    ...skill,
    credit: skillCredit(skill, source),
    catalogedAt:
      typeof source.retrievedAt === "string" ? source.retrievedAt : undefined,
  } as Skill;
});
export const domains = domainsFile.domains;
export const resources = resourcesFile.resources;
export const resourceCategories = resourcesFile.categories;
export const generatedAt = skillsFile.generatedAt;

export const stats = {
  skills: skills.length,
  featured: skills.filter((skill) => skill.featured).length,
  resources: resources.length,
  domains: domains.length,
  categories: resourcesFile.categories.length,
};

export type SkillDetail = {
  skill: Skill;
  instructions: string;
  provenance: Record<string, unknown> | null;
};

export function getSkillDetail(id: string): SkillDetail | null {
  const skill = skills.find((entry) => entry.id === id);
  if (!skill) return null;

  const skillDir = path.join(process.cwd(), "..", skill.path);
  const skillFile = path.join(skillDir, "SKILL.md");
  const sourceFile = path.join(skillDir, "SOURCE.json");

  if (!fs.existsSync(skillFile)) return null;
  const provenance = fs.existsSync(sourceFile) ? JSON.parse(fs.readFileSync(sourceFile, "utf8")) : null;
  if (provenance) delete provenance.originalPath;

  return {
    skill,
    instructions: require("../../lib/catalog-policy").mayDeliver(id)
      ? require("../../lib/kit-reader").readEntry(repoRoot, id).instructions : "Metadata only. Permission to distribute these instructions has not been verified.",
    provenance,
  };
}

export const repoRoot = path.resolve(process.cwd(), "..");
