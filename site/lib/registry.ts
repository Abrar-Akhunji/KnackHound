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

const registryStore = globalThis as typeof globalThis & {
  __khRegistryLoaded?: {
    skills: Skill[];
    domains: Domain[];
    resources: Resource[];
    resourceCategories: ResourcesFile["categories"];
    generatedAt: string;
  };
};

function loadRegistryData() {
  if (registryStore.__khRegistryLoaded) return registryStore.__khRegistryLoaded;
  const skillsFile = readRegistry<SkillsFile>("skills.json");
  const domainsFile = readRegistry<DomainsFile>("domains.json");
  const resourcesFile = readRegistry<ResourcesFile>("resources.json");
  const loadedSkills = skillsFile.skills.map((skill) => {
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
  const packed = {
    skills: loadedSkills,
    domains: domainsFile.domains,
    resources: resourcesFile.resources,
    resourceCategories: resourcesFile.categories,
    generatedAt: skillsFile.generatedAt,
  };
  registryStore.__khRegistryLoaded = packed;
  return packed;
}

const registryData = loadRegistryData();
export const skills = registryData.skills;
export const domains = registryData.domains;
export const resources = registryData.resources;
export const resourceCategories = registryData.resourceCategories;
export const generatedAt = registryData.generatedAt;

export const stats = {
  skills: skills.length,
  featured: skills.filter((skill) => skill.featured).length,
  resources: resources.length,
  domains: domains.length,
  categories: resourceCategories.length,
};

export type Quality = {
  /** Composite rank from lib/skill-rank.js, as 0–100. */
  score: number;
  components: Record<string, number>;
  deliverable: boolean;
  tier: "Curated" | "Reviewed" | "Auto-verified" | "Metadata only";
};

export type SkillDetail = {
  skill: Skill;
  instructions: string;
  provenance: Record<string, unknown> | null;
  quality: Quality;
};

const { rankSkill } = require("../../lib/skill-rank") as {
  rankSkill(skill: unknown): { rank: number; components: Record<string, number> };
};
const { mayDeliver } = require("../../lib/catalog-policy") as { mayDeliver(skill: unknown): boolean };

function quality(skill: unknown, deliverable: boolean, tier: Quality["tier"]): Quality {
  const { rank, components } = rankSkill(skill);
  return { score: Math.round(rank * 100), components, deliverable, tier: deliverable ? tier : "Metadata only" };
}

export type FederatedSkill = {
  id: string;
  title: string;
  description: string;
  license: string;
  url: string;
  upstream: { repo: string; path: string; commit: string; url: string };
  stage: string;
  tools: string[];
  files: { name: string; kind: string }[];
  scanFlags: string[];
  lastVerified: string | null;
  quality: Quality;
};

type FederatedEntry = {
  id: string; title?: string; name?: string; description?: string; license: string; url: string; stage?: string;
  tools?: string[]; reviewTier?: string; upstream: FederatedSkill["upstream"]; lastVerified?: string;
  skillAssets?: { name: string; kind: string }[]; scan?: { flags?: string[] };
};

/** Every federated skill an agent can be routed to: licensed, pinned and passing its trust scan. */
export const federatedSkills: FederatedSkill[] = (require("../../lib/federation") as {
  listFederated(): FederatedEntry[];
}).listFederated().map((entry) => ({
  id: entry.id,
  title: entry.title || entry.name || entry.id.split("/").at(-1)!,
  description: entry.description || "",
  license: entry.license,
  url: entry.url,
  upstream: entry.upstream,
  stage: entry.stage || "build",
  tools: entry.tools || [],
  files: (entry.skillAssets || []).map(({ name, kind }) => ({ name, kind })),
  scanFlags: entry.scan?.flags || [],
  lastVerified: entry.lastVerified || null,
  quality: quality(entry, true, entry.reviewTier === "reviewed" ? "Reviewed" : "Auto-verified"),
}));

export function getSkillDetail(id: string): SkillDetail | null {
  const skill = skills.find((entry) => entry.id === id);
  if (!skill) return null;

  const skillDir = path.join(process.cwd(), "..", skill.path);
  const skillFile = path.join(skillDir, "SKILL.md");
  const sourceFile = path.join(skillDir, "SOURCE.json");

  if (!fs.existsSync(skillFile)) return null;
  const provenance = fs.existsSync(sourceFile) ? JSON.parse(fs.readFileSync(sourceFile, "utf8")) : null;
  if (provenance) delete provenance.originalPath;

  const deliverable = mayDeliver(skill);
  return {
    skill,
    instructions: deliverable
      ? require("../../lib/kit-reader").readEntry(repoRoot, id).instructions : "Metadata only. Permission to distribute these instructions has not been verified.",
    provenance,
    quality: quality(skill, deliverable, "Curated"),
  };
}

export const repoRoot = path.resolve(process.cwd(), "..");
