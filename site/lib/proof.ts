import "server-only";
import fs from "node:fs";
import path from "node:path";
import briefs from "../../bench/adversarial/briefs.json";
import finalBench from "../../bench/final.json";
import finalMeta from "../../bench/final.meta.json";
import scorecardBaseline from "../../bench/scorecard/baseline.json";
import snapshot from "../../catalog/federated/snapshot.json";

// Load the router with Node's own require so the bundler leaves its relative file paths intact.
const root = path.resolve(process.cwd(), "..");
const taskKitPath = path.join(root, "lib/task-kit.js");
const briefsPath = path.join(root, "bench/adversarial/briefs.json");
const nodeRequire = eval("require") as NodeRequire;

type FindKitResult = {
  status: string;
  skills: { id: string; reason: string; license: string }[];
  resources: { id: string; name: string }[];
  stages: { id: string }[];
  gaps?: string[];
  candidates?: { id: string }[];
};

let cachedFindKit: ((input: { task: string }) => FindKitResult) | null = null;
function getFindKit() {
  if (!cachedFindKit) {
    cachedFindKit = (nodeRequire(taskKitPath) as { findKit(input: { task: string }): FindKitResult }).findKit;
  }
  return cachedFindKit;
}

export type DemoKit = {
  brief: string;
  status: string;
  picks: string[];
  stages: string[];
  note: string;
};

export type OpenWorldStats = {
  briefs: number;
  confidentWrong: number;
  correctReady: number;
};

type ProofCache = {
  openWorld?: OpenWorldStats;
  demoKits?: DemoKit[];
};

const globalStore = globalThis as typeof globalThis & { __khProofCache?: ProofCache };
const cache: ProofCache = (globalStore.__khProofCache ??= {});

const demoBriefs = [
  "Redesign my portfolio website in React",
  "Review my Helm chart and Kubernetes manifests for security issues",
  "Add Stripe subscription billing to my Next.js app",
];

const shortId = (id: string) => id.replace(/^federated\/[^/]+\/[^/]+\//, "");

export function demoKits(): DemoKit[] {
  if (cache.demoKits) return cache.demoKits;
  const findKit = getFindKit();
  const result = demoBriefs.map((brief) => {
    const kit = findKit({ task: brief });
    const picks = [...kit.skills.map(({ id }) => shortId(id)), ...kit.resources.map(({ name }) => `${name} · reference`)];
    return {
      brief,
      status: kit.status,
      picks: picks.slice(0, 4),
      stages: kit.stages.map(({ id }) => id),
      note: kit.status === "ready"
        ? "Read one stage at a time."
        : kit.gaps?.[0] ?? "Nothing in the catalog fits, so nothing is claimed.",
    };
  });
  cache.demoKits = result;
  return result;
}

type Brief = { split: string; brief: string; accept: string | null; abstainOk?: boolean };

function devCacheStamp(): string {
  try {
    return `${fs.statSync(briefsPath).mtimeMs}:${fs.statSync(taskKitPath).mtimeMs}`;
  } catch {
    return "";
  }
}

// Recomputed from bench/adversarial on production builds and cached across dev requests so routing stays instant.
export function openWorld(): OpenWorldStats {
  if (cache.openWorld) return cache.openWorld;

  const isDev = process.env.NODE_ENV === "development";
  const diskCacheFile = path.join(process.cwd(), ".next-dev", "open-world-cache.json");
  const stamp = isDev ? devCacheStamp() : "";

  if (isDev && stamp) {
    try {
      const saved = JSON.parse(fs.readFileSync(diskCacheFile, "utf8")) as { stamp?: string; value?: OpenWorldStats };
      if (saved.stamp === stamp && saved.value) {
        cache.openWorld = saved.value;
        return saved.value;
      }
    } catch { /* cache miss */ }
  }

  const findKit = getFindKit();
  const rows = (briefs.briefs as Brief[]).map((gold) => {
    const kit = findKit({ task: gold.brief });
    const ready = kit.status === "ready";
    const accept = gold.accept ? new RegExp(gold.accept) : null;
    const hit = Boolean(accept) && kit.skills.some(({ id }) => accept!.test(id));
    return { ready, hit };
  });
  const value: OpenWorldStats = {
    briefs: rows.length,
    confidentWrong: rows.filter((row) => row.ready && !row.hit).length,
    correctReady: rows.filter((row) => row.ready && row.hit).length,
  };
  cache.openWorld = value;

  if (isDev && stamp) {
    try {
      fs.mkdirSync(path.dirname(diskCacheFile), { recursive: true });
      fs.writeFileSync(diskCacheFile, JSON.stringify({ stamp, value }));
    } catch { /* ignore dev cache write failure */ }
  }

  return value;
}

export type Ratio = { count: number; total: number; percent: number };
export type FrozenBench = {
  label: string;
  recordedOn: string;
  routerMatches: boolean;
  briefs: number;
  heldOutBriefs: number;
  confidentWrong: { after: Ratio; before: Ratio };
  heldOutConfidentWrong: { after: Ratio; before: Ratio; later?: Ratio; laterSource?: string };
  constraintAdherence: { after: Ratio; before: Ratio; heldOut: Ratio };
  fallbackAccuracy: { after: Ratio; before: Ratio };
  usableKit: { after: Ratio; before: Ratio };
  under2KiB: { after: Ratio };
  p50Bytes: { before: number; after: number };
  p50Tokens: { before: number; after: number };
};

/** Frozen 120-brief figures from bench/final.json, labelled with the snapshot they come from. */
export function frozenBench(): FrozenBench {
  const { frozenFigures } = nodeRequire(path.join(root, "lib/proof-figures.js")) as {
    frozenFigures(final: unknown, meta: unknown, root: string): FrozenBench;
  };
  return frozenFigures(finalBench, finalMeta, root);
}

export type Scorecard = { recordedOn: string; briefs: number; confidentWrong: number; readyPrecision: number;
  recallAt5: number; correctAbstain: number; falseNoMatch: number };

/** The 516-brief scorecard baseline that CI enforces on every pull request. */
export function scorecard(): Scorecard {
  const { recordedAt, all } = scorecardBaseline as { recordedAt: string; all: Record<string, number> };
  return { recordedOn: recordedAt, briefs: all.briefs, confidentWrong: all.confidentWrong, readyPrecision: all.readyPrecision,
    recallAt5: all.recallAt5, correctAbstain: all.correctAbstain, falseNoMatch: all.falseNoMatch };
}

const totals = snapshot.funnel?.totals;
export const atlas = {
  discovered: totals?.discovered ?? 0,
  routable: totals?.routable ?? 0,
};
