import type { ParamDef } from "../effects/_lib/runtime";

export type { ParamDef };

export type GroupId = "motion" | "3d" | "webgl" | "dither" | "type" | "ui" | "gallery" | "sections" | "scroll";
export type Source = "playbook" | "video" | "dithercn" | "oversight";
export type Render = "dom" | "canvas" | "webgl" | "scroll" | "react";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type Interaction = "auto" | "pointer" | "scroll" | "click" | "drag" | "keyboard";
export type Origin = "legacy" | "effect" | "dither";

/** What a coding agent needs to rebuild the effect without any other context. */
export interface Spec {
  objective: string;
  /** Exact visual composition. */
  visual: string;
  /** Lifecycle, triggers, interaction states. */
  behavior: string;
  /** Durations, delays, easing, loop behaviour. */
  timing: string;
  acceptance: string[];
}

export interface Docs {
  how: string;
  use: string;
  perf?: string;
  a11y?: string;
}

export interface Ref {
  kind: "video-class" | "dithercn" | "oversight" | "legacy";
  id: string;
  label: string;
}

export interface Entry {
  id: string;
  title: string;
  summary: string;
  group: GroupId;
  source: Source;
  origin: Origin;
  render: Render;
  tech: string[];
  /** npm dependencies needed to run the exported code. */
  deps: Record<string, string>;
  difficulty: Difficulty;
  interaction: Interaction[];
  tags: string[];
  /** Extra searchable names, e.g. every merged video classification. */
  aliases: string[];
  refs: Ref[];
  license: string;
  attribution?: string;
  spec: Spec;
  docs: Docs;
  /** Legacy (pre-expansion) effect index into the classic list. */
  legacyIndex?: number;
  /** Dithercn category segment (backgrounds, charts, ...). */
  sub?: string;
  /** Id used by the preview host when it differs from `id` (Dithercn). */
  previewId?: string;
  /** Official install command when the component is installed from a registry (e.g. shadcn). */
  install?: string;
  /** The effect has no runnable preview yet (concept only). */
  concept?: boolean;
  /** Preview aspect hint for cards (px height). */
  height?: number;
}

export const GROUPS: { id: GroupId; name: string; blurb: string }[] = [
  { id: "motion", name: "Motion Animations", blurb: "Transitions, paper, play and the toolkit behind them." },
  { id: "3d", name: "Interactive 3D Experiences", blurb: "Cameras, dioramas, orbit galleries and depth you can steer." },
  { id: "webgl", name: "WebGL & Shader Effects", blurb: "Distortion, water, particles and generative backdrops." },
  { id: "dither", name: "Dither Effects & Components", blurb: "The dithercn engine: 63 examples from backgrounds to charts." },
  { id: "type", name: "Creative Typography", blurb: "Type that reveals, bends, rolls and reacts." },
  { id: "ui", name: "Interactive UI Components", blurb: "Cursor, pop-ups, controls and micro-interactions." },
  { id: "gallery", name: "Galleries & Carousels", blurb: "Curved, looping, stacked and spatial image browsing." },
  { id: "sections", name: "Website Sections", blurb: "Heroes, scroll stories, pricing, features, FAQ and footers." },
  { id: "scroll", name: "Scroll Experiences", blurb: "Scrubbing, pinning, parallax and scroll-driven stories." },
];

/** Classic category id to its new top-level group. */
export const LEGACY_GROUP: Record<string, GroupId> = {
  sc: "scroll", tx: "type", cu: "ui", im: "gallery", cm: "3d", wg: "3d", bg: "webgl", pp: "motion",
  gx: "webgl", cr: "motion", ui: "ui", ld: "motion", ly: "sections", mi: "motion", tk: "motion",
};
