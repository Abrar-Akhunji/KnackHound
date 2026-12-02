import "server-only";
import fs from "node:fs";
import path from "node:path";
import briefs from "../../bench/adversarial/briefs.json";
import finalBench from "../../bench/final.json";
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

export type FrozenBench = {
  totalBriefs: number;
  heldOutBriefs: number;
  confidentWrong: { before: number; after: number; percent: number };
  heldOutConfidentWrong: { before: number; after: number; percent: number };
  constraintAdherence: { before: number; after: number; percent: number; heldOutPercent: number };
  fallbackAccuracy: { before: number; after: number; total: number; percent: number };
  usableKit: { before: number; after: number; percent: number };
  under2KiB: { count: number; total: number; percent: number };
  p50Bytes: { before: number; after: number };
  p50Tokens: { before: number; after: number };
};

/** Exact routing benchmark figures loaded from bench/final.json at build time. */
export function frozenBench(): FrozenBench {
  const after = finalBench.groups;
  const before = finalBench.baseline;
  return {
    totalBriefs: after.all.briefs,
    heldOutBriefs: after.heldOut.briefs,
    confidentWrong: {
      before: before.all.confidentWrong.count,
      after: after.all.confidentWrong.count,
      percent: after.all.confidentWrong.percent,
    },
    heldOutConfidentWrong: {
      before: before.heldOut.confidentWrong.count,
      after: after.heldOut.confidentWrong.count,
      percent: after.heldOut.confidentWrong.percent,
    },
    constraintAdherence: {
      before: before.all.constraintAdherence.percent,
      after: after.all.constraintAdherence.percent,
      percent: after.all.constraintAdherence.percent,
      heldOutPercent: after.heldOut.constraintAdherence.percent,
    },
    fallbackAccuracy: {
      before: before.all.correctNoMatchOrPartial.percent,
      after: after.all.correctNoMatchOrPartial.percent,
      total: after.all.correctNoMatchOrPartial.total,
      percent: after.all.correctNoMatchOrPartial.percent,
    },
    usableKit: {
      before: before.all.usableKit.percent,
      after: after.all.usableKit.percent,
      percent: after.all.usableKit.percent,
    },
    under2KiB: {
      count: after.all.responsesUnder2KiB.count,
      total: after.all.responsesUnder2KiB.total,
      percent: after.all.responsesUnder2KiB.percent,
    },
    p50Bytes: {
      before: before.all.firstResponseBytes.p50,
      after: after.all.firstResponseBytes.p50,
    },
    p50Tokens: {
      before: before.all.firstResponseEstimatedTokens.p50,
      after: after.all.firstResponseEstimatedTokens.p50,
    },
  };
}

const totals = snapshot.funnel?.totals;
export const atlas = {
  discovered: totals?.discovered ?? 0,
  routable: totals?.routable ?? 0,
};
