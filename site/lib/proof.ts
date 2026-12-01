import "server-only";
import path from "node:path";
import briefs from "../../bench/adversarial/briefs.json";
import snapshot from "../../catalog/federated/snapshot.json";

// Load the router with Node's own require so the bundler leaves its relative file paths intact.
const root = path.resolve(process.cwd(), "..");
const nodeRequire = eval("require") as NodeRequire;
const { findKit } = nodeRequire(path.join(root, "lib/task-kit.js")) as {
  findKit(input: { task: string }): {
    status: string;
    skills: { id: string; reason: string; license: string }[];
    resources: { id: string; name: string }[];
    stages: { id: string }[];
    gaps?: string[];
    candidates?: { id: string }[];
  };
};

export type DemoKit = {
  brief: string;
  status: string;
  picks: string[];
  stages: string[];
  note: string;
};

const demoBriefs = [
  "Redesign my portfolio website in React",
  "Review my Helm chart and Kubernetes manifests for security issues",
  "Add Stripe subscription billing to my Next.js app",
];

const shortId = (id: string) => id.replace(/^federated\/[^/]+\/[^/]+\//, "");

export function demoKits(): DemoKit[] {
  return demoBriefs.map((brief) => {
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
}

type Brief = { split: string; brief: string; accept: string | null; abstainOk?: boolean };

// Recomputed on every build from bench/adversarial, so the page cannot drift from the code.
export function openWorld() {
  const rows = (briefs.briefs as Brief[]).map((gold) => {
    const kit = findKit({ task: gold.brief });
    const ready = kit.status === "ready";
    const accept = gold.accept ? new RegExp(gold.accept) : null;
    const hit = Boolean(accept) && kit.skills.some(({ id }) => accept!.test(id));
    return { ready, hit, accept };
  });
  return {
    briefs: rows.length,
    confidentWrong: rows.filter((row) => row.ready && !row.hit).length,
    correctReady: rows.filter((row) => row.ready && row.hit).length,
  };
}

export const atlas = {
  discovered: snapshot.funnel.totals.discovered,
  routable: snapshot.funnel.totals.routable,
};
