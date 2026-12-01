import type { Difficulty, Docs, Entry, GroupId, Interaction, Ref, Render, Spec } from "./types";
import { OVERSIGHT, VIDEO_CLASSES } from "./taxonomy";

export const DEP = { three: "^0.187.0", gsap: "^3.15.1" } as const;

interface Base {
  id: string;
  title: string;
  summary: string;
  group: GroupId;
  render: Render;
  tech: string[];
  deps?: Record<string, string>;
  difficulty: Difficulty;
  interaction: Interaction[];
  tags?: string[];
  aliases?: string[];
  spec: Spec;
  docs: Docs;
  height?: number;
}

const OWN = "MIT. Original implementation written for Motion Playbook; no third-party code or assets.";

/** An effect derived from the four reference videos. `classes` are the classification ids it implements. */
export function videoFx(i: Base & { classes: number[] }): Entry {
  const cls = i.classes.map((n) => VIDEO_CLASSES.find((c) => c.id === n)!);
  const refs: Ref[] = cls.map((c) => ({ kind: "video-class", id: String(c.id), label: `#${c.id} ${c.name}` }));
  return {
    ...i,
    source: "video",
    origin: "effect",
    deps: i.deps ?? {},
    tags: i.tags ?? [],
    aliases: [...(i.aliases ?? []), ...cls.map((c) => c.name)],
    refs,
    license: OWN,
    attribution: `Recreated from the visual behaviour of reference classification${cls.length > 1 ? "s" : ""} ${cls.map((c) => `#${c.id}`).join(", ")}. The reference sites' code and assets were not inspected or used; library choices are recommendations, not verified originals.`,
  };
}

/** A website section. `slugs` are the Oversight free-section slugs whose technique category it covers. */
export function sectionFx(i: Base & { slugs: string[] }): Entry {
  const secs = i.slugs.map((s) => OVERSIGHT.find((o) => o.slug === s)!);
  const refs: Ref[] = secs.map((s) => ({ kind: "oversight", id: s.slug, label: `Oversight #${s.n} ${s.name}` }));
  return {
    ...i,
    source: "oversight",
    origin: "effect",
    deps: i.deps ?? {},
    tags: i.tags ?? [],
    aliases: [...(i.aliases ?? []), ...secs.map((s) => s.name)],
    refs,
    license: OWN,
    attribution: `Independent recreation of the layout and motion technique category of Oversight Supply free section${secs.length > 1 ? "s" : ""} ${secs.map((s) => `"${s.name}" (${s.slug})`).join(", ")}. Third-party code, copy, imagery and prompts were not copied; all artwork is generated procedurally.`,
  };
}

type Short = Omit<Base, "spec" | "docs"> & {
  /** objective */ o: string;
  /** visual composition */ v: string;
  /** behaviour / lifecycle */ b: string;
  /** timing / easing */ t: string;
  /** acceptance criteria */ a: string[];
  how: string;
  use: string;
  perf?: string;
  a11y?: string;
};
const PERF: Record<Render, string> = {
  dom: "Only transforms and opacity change per frame. The runtime stops the loop while the element is off-screen or the tab is hidden.",
  canvas: "One canvas with a devicePixelRatio cap of 2 and no per-frame allocations in the hot loop; paused off-screen.",
  webgl: "One WebGL context, pixel ratio capped at 2, rendering paused off-screen, and every GPU resource released on destroy. Falls back to a readable message when WebGL is unavailable.",
  scroll: "Progress is computed once per frame from a single scroll listener; the stage is sticky and only transforms/opacity or one canvas change.",
  react: "Rendered by React on demand; per-frame values live outside React state.",
};
const A11Y = "Decorative visuals are aria-hidden and real text stays in the DOM. prefers-reduced-motion renders a finished still frame. Pointer interactions are optional and never the only way to reach content.";
const shorten = (s: Short): Base => ({
  ...s,
  spec: { objective: s.o, visual: s.v, behavior: s.b, timing: s.t, acceptance: s.a },
  docs: { how: s.how, use: s.use, perf: s.perf ?? PERF[s.render], a11y: s.a11y ?? A11Y },
});
/** Compact form of `videoFx`. */
export const vid = (s: Short & { classes: number[] }) => videoFx({ ...shorten(s), classes: s.classes });
/** Compact form of `sectionFx`. */
export const sec = (s: Short & { slugs: string[] }) => sectionFx({ ...shorten(s), slugs: s.slugs });
