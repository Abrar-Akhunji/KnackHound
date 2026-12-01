import { C, T } from "../shell/legacy.js";
import { LEGACY_GROUP, type Difficulty, type Entry, type Interaction } from "./types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const DEPS: [RegExp, string, string][] = [
  [/gsap|scrolltrigger|flip|motionpath|scrambletext|splittext/i, "gsap", "^3.15.1"],
  [/three|r3f|glsl|webgl/i, "three", "^0.187.0"],
  [/framer|motion/i, "motion", "^12.0.0"],
  [/lenis/i, "lenis", "^1.3.0"],
  [/lottie/i, "lottie-web", "^5.12.2"],
  [/rive/i, "@rive-app/canvas", "^2.0.0"],
  [/matter/i, "matter-js", "^0.20.0"],
];

/** Snippets that ship with concept-only classic effects. */
export const LEGACY_SNIPPETS = new Map<string, string>();
const seen = new Map<string, number>();

export const LEGACY_ENTRIES: Entry[] = T.map((t, i): Entry => {
  const [cat, title, desc, tech, flags, markup, snippet] = t;
  let id = "classic-" + slug(title);
  const n = (seen.get(id) ?? 0) + 1;
  seen.set(id, n);
  if (n > 1) id += "-" + n;
  if (snippet) LEGACY_SNIPPETS.set(id, snippet);
  const deps: Record<string, string> = {};
  for (const [re, k, v] of DEPS) if (re.test(tech)) deps[k] = v;
  const difficulty: Difficulty = /three|glsl|webgl|rapier|r3f|canvas 3d/i.test(tech) ? "advanced" : /gsap|framer|motion|canvas|lenis|js|flip|path/i.test(tech) ? "intermediate" : "beginner";
  const interaction: Interaction[] = [];
  if (flags.includes("s")) interaction.push("scroll");
  if (flags.includes("p")) interaction.push("pointer");
  if (markup && /data-a=|<button|<a /.test(markup)) interaction.push("click");
  if (!interaction.length) interaction.push("auto");
  const concept = markup == null;
  const hint = concept ? "Concept only: no live preview." : flags.includes("s") ? "Driven by scroll position." : flags.includes("p") ? "Reacts to pointer or touch." : "Loops on its own.";
  return {
    id,
    title,
    summary: desc,
    group: LEGACY_GROUP[cat],
    source: "playbook",
    origin: "legacy",
    legacyIndex: i,
    render: flags.includes("c") ? "canvas" : flags.includes("s") ? "scroll" : "dom",
    tech: tech.split(/\s*(?:\/|\+)\s*/).filter(Boolean),
    deps,
    difficulty,
    interaction,
    tags: [C[cat][0].toLowerCase(), "classic"],
    aliases: [],
    refs: [{ kind: "legacy", id: String(i + 1), label: `Classic #${i + 1}` }],
    license: "MIT. Original Motion Playbook effect.",
    attribution: "Part of the original Motion Playbook collection. The snippet and prompt describe the technique; no third-party code is included.",
    concept,
    spec: {
      objective: `Build the "${title}" effect: ${desc}`,
      visual: `${desc} Reference technique: ${tech}. ${hint}`,
      behavior: hint + " Start the effect when it enters the viewport and tear it down when it leaves or unmounts.",
      timing: "Entrances 0.5-0.9s with cubic-bezier(.2,.8,.2,1); hover or press feedback about 0.25s; ambient loops 4-9s, linear or ease-in-out.",
      acceptance: ["The effect matches the description above at 375px and 1280px wide.", "It animates at 60fps using only transform and opacity (plus filter or clip-path where the technique needs them)."],
    },
    docs: { how: `${desc} Technique: ${tech}.`, use: concept ? "Concept reference: use the prompt and snippet with your agent." : "Study the live preview, then copy the prompt." },
  };
});
