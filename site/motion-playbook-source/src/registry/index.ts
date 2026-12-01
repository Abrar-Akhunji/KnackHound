import { DITHER_ENTRIES } from "./dither";
import { LEGACY_ENTRIES } from "./legacy";
import { SECTION_ENTRIES } from "./sections";
import { VIDEO_ENTRIES } from "./video";
import type { Difficulty, Entry, GroupId, Interaction, Source } from "./types";

export * from "./types";
export { LEGACY_SNIPPETS } from "./legacy";

/** The single source of truth for every component, in display order. */
export const ENTRIES: Entry[] = [...LEGACY_ENTRIES, ...VIDEO_ENTRIES, ...SECTION_ENTRIES, ...DITHER_ENTRIES];
export const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

if (BY_ID.size !== ENTRIES.length) {
  const dup = ENTRIES.filter((e, i) => ENTRIES.findIndex((x) => x.id === e.id) !== i).map((e) => e.id);
  throw new Error("Duplicate registry ids: " + dup.join(", "));
}

export const TECH_KEYS = ["GSAP", "Three.js", "WebGL / GLSL", "Canvas 2D", "SVG", "CSS", "Motion / Framer", "Lenis", "Dithercn", "React"] as const;
export type TechKey = (typeof TECH_KEYS)[number];

export function techKeys(e: Entry): TechKey[] {
  const t = e.tech.join(" ").toLowerCase() + " " + Object.keys(e.deps).join(" ");
  const out: TechKey[] = [];
  if (/gsap|scrolltrigger|flip|motionpath/.test(t)) out.push("GSAP");
  if (/three|r3f|drei/.test(t)) out.push("Three.js");
  if (/webgl|glsl|shader/.test(t)) out.push("WebGL / GLSL");
  if (/canvas/.test(t)) out.push("Canvas 2D");
  if (/svg/.test(t)) out.push("SVG");
  if (/css|clip-path|transform|keyframes|grid|sticky|backdrop|blend/.test(t) || out.length === 0) out.push("CSS");
  if (/framer|motion\b/.test(t)) out.push("Motion / Framer");
  if (/lenis/.test(t)) out.push("Lenis");
  if (/dithercn/.test(t)) out.push("Dithercn");
  if (/react/.test(t)) out.push("React");
  return out;
}

export interface Filters {
  q: string;
  group: GroupId | "";
  tech: TechKey | "";
  difficulty: Difficulty | "";
  interaction: Interaction | "";
  source: Source | "";
}
export const NO_FILTERS: Filters = { q: "", group: "", tech: "", difficulty: "", interaction: "", source: "" };

const haystack = new Map<string, string>();
function hay(e: Entry) {
  let h = haystack.get(e.id);
  if (!h) {
    h = [e.id, e.title, e.summary, e.tags.join(" "), e.aliases.join(" "), e.refs.map((r) => r.label).join(" "), e.tech.join(" "), e.source, e.sub ?? ""].join(" ").toLowerCase();
    haystack.set(e.id, h);
  }
  return h;
}

export function matches(e: Entry, f: Filters): boolean {
  if (f.group && e.group !== f.group) return false;
  if (f.difficulty && e.difficulty !== f.difficulty) return false;
  if (f.interaction && !e.interaction.includes(f.interaction)) return false;
  if (f.source && e.source !== f.source) return false;
  if (f.tech && !techKeys(e).includes(f.tech)) return false;
  const tokens = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const h = hay(e);
  return tokens.every((t) => h.includes(t));
}
