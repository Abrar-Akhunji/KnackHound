import type { Entry, ParamDef, Render } from "../registry/types";

export type Agent = "universal" | "codex" | "claude" | "antigravity";

export const AGENTS: { id: Agent; label: string }[] = [
  { id: "universal", label: "Universal" },
  { id: "codex", label: "OpenAI Codex" },
  { id: "claude", label: "Claude Code" },
  { id: "antigravity", label: "Google Antigravity" },
];

const PERF: Record<Render, string[]> = {
  dom: [
    "Animate only `transform` and `opacity`; never animate layout properties (width, height, top, left, margin).",
    "Use `will-change` only while animating and remove it afterwards.",
    "Pause work while the element is off-screen (IntersectionObserver).",
  ],
  canvas: [
    "Cap devicePixelRatio at 2 and size the canvas from its container with a ResizeObserver; do not reallocate buffers per frame.",
    "Run a single requestAnimationFrame loop; stop it when the element is off-screen, the tab is hidden, or the component unmounts.",
    "Keep per-frame allocations at zero in the hot path.",
  ],
  webgl: [
    "Cap devicePixelRatio at 2; render on demand when idle; never run more than one WebGL context for this component.",
    "Dispose every geometry, material, texture, render target and renderer on unmount, and handle `webglcontextlost` / `webglcontextrestored`.",
    "Provide a readable non-WebGL fallback (message or static poster) when WebGL 2 is unavailable.",
    "Pause the render loop when off-screen or the tab is hidden.",
  ],
  scroll: [
    "Drive visuals from a single scroll-progress value (0..1) computed once per frame; avoid per-element scroll listeners.",
    "Use a sticky stage inside a tall wrapper rather than JS-driven position changes; animate only transform and opacity.",
    "Listen to scroll with `{ passive: true }` and clean up all listeners and ScrollTrigger instances on unmount.",
  ],
  react: [
    "Render on demand; keep state outside React's render path for per-frame values.",
    "Clean up every effect, observer and animation frame on unmount.",
  ],
};

const A11Y = [
  "Respect `prefers-reduced-motion: reduce`: show a finished still frame and do not loop.",
  "Never put essential information only in motion or only in a canvas; keep real text as DOM text with sufficient contrast (4.5:1).",
  "Decorative canvases get `aria-hidden=\"true\"`; interactive parts are keyboard reachable with a visible focus ring.",
  "Touch and pointer input must both work; do not rely on hover alone.",
];

const AGENT_NOTES: Record<Agent, string[]> = {
  universal: [
    "Deliver the work as a self-contained component (and its helper files) that can be dropped into any TypeScript web project.",
    "Do not rely on any context outside this prompt; if something is ambiguous, choose the simplest interpretation and document it in a comment.",
  ],
  codex: [
    "Inspect the repository first: package.json, tsconfig, existing component conventions and any AGENTS.md.",
    "Make the smallest coherent diff. Put new files under the project's components directory, reuse existing utilities, and do not modify unrelated files.",
    "Run the project's typecheck, lint and build commands, fix what you broke, and finish with a short summary of changed files and verification results.",
  ],
  claude: [
    "Read CLAUDE.md (if present), package.json and the nearest similar component before writing code.",
    "Keep a short task list, implement in small verified steps, and run the project's typecheck and build commands before finishing.",
    "If a browser or preview tool is available, load the result and verify the motion visually at desktop and mobile widths before reporting done.",
  ],
  antigravity: [
    "Plan briefly, then implement. Use the project's existing structure and dependency manager.",
    "If a browser tool is available, open the running result, capture a screenshot or short recording at desktop and mobile widths, and attach it as verification.",
    "Report exactly which commands you ran (typecheck, lint, build) and their results.",
  ],
};

function fmtParam(p: ParamDef): string {
  const d = JSON.stringify(p.default);
  if (p.type === "range") return `- \`${p.key}\` (${p.label}): number ${p.min}–${p.max}, step ${p.step}, default ${d}`;
  if (p.type === "select") return `- \`${p.key}\` (${p.label}): one of ${p.options.map((o) => `"${o}"`).join(" | ")}, default ${d}`;
  if (p.type === "bool") return `- \`${p.key}\` (${p.label}): boolean, default ${d}`;
  if (p.type === "color") return `- \`${p.key}\` (${p.label}): CSS colour string, default ${d}`;
  return `- \`${p.key}\` (${p.label}): string, default ${d}`;
}

export interface PromptInput {
  entry: Entry;
  agent: Agent;
  params: ParamDef[];
  config: Record<string, unknown>;
  /** Appended as an optional reference implementation. */
  code?: string;
  includeCode?: boolean;
}

export function installLine(entry: Entry): string {
  if (entry.install) return entry.install;
  const deps = Object.entries(entry.deps).map(([k, v]) => `${k}@${v}`);
  return deps.length ? `npm install ${deps.join(" ")}` : "No runtime dependencies (plain browser APIs).";
}

export function buildPrompt({ entry, agent, params, config, code, includeCode }: PromptInput): string {
  const s = entry.spec;
  const out: string[] = [];
  out.push(`# Implement: ${entry.title}`);
  out.push(
    `## Role\nYou are a senior creative frontend engineer with production experience in motion design, ${entry.tech.join(", ") || "web animation"} and accessible, high-performance interaction. You write TypeScript, you verify your work, and you do not invent APIs.`,
  );
  out.push(`## Objective\n${s.objective}`);
  out.push(`## Visual composition\n${s.visual}`);
  out.push(`## Behavior, lifecycle and triggers\n${s.behavior}`);
  out.push(`## Timing and easing\n${s.timing}`);
  out.push(
    `## Libraries and installation\n${installLine(entry)}\nTechniques: ${entry.tech.join(", ")}. Difficulty: ${entry.difficulty}. Interaction: ${entry.interaction.join(", ")}.${entry.attribution ? `\nAttribution: ${entry.attribution}` : ""}`,
  );
  out.push(
    `## Layout, styling and responsive requirements\n- The component fills its parent (width: 100%) and sizes itself from the parent; it must not cause horizontal overflow.\n- Verify at 375px, 768px and 1280px wide; adapt density and sizes instead of scaling everything down.\n- Support light and dark themes by reading colours from options or CSS variables, not hard-coded page colours.\n- Avoid layout shift: reserve space before assets load.`,
  );
  const cfg = JSON.stringify(config, null, 2);
  out.push(
    `## Interaction states and configurable parameters\nExpose these options as typed props / a typed options object with these defaults:\n${params.length ? params.map(fmtParam).join("\n") : "- (no configurable parameters)"}\n\nCurrent configuration to match:\n\`\`\`json\n${cfg}\n\`\`\`\nSupport live updates (changing an option updates the running effect without a remount), \`replay()\`, \`pause()\`, \`play()\` and \`destroy()\`.`,
  );
  out.push(`## Performance constraints\n${PERF[entry.render].map((x) => `- ${x}`).join("\n")}`);
  out.push(`## Accessibility constraints\n${A11Y.map((x) => `- ${x}`).join("\n")}`);
  out.push(
    `## Testing and acceptance criteria\n${[
      ...s.acceptance,
      "`tsc --noEmit` passes with `strict: true`; no console errors or warnings during a 30 second run.",
      "No leaked listeners, observers, timers, animation frames or GPU resources after `destroy()` (mount and destroy 20 times; memory stays flat).",
      "Reduced-motion mode renders a finished still frame.",
      "Works with mouse, touch and keyboard where interactive.",
    ]
      .map((x) => `- ${x}`)
      .join("\n")}`,
  );
  out.push(`## Agent-specific instructions (${AGENTS.find((a) => a.id === agent)!.label})\n${AGENT_NOTES[agent].map((x) => `- ${x}`).join("\n")}`);
  if (includeCode && code) out.push(`## Reference implementation (optional starting point; improve or replace as needed)\n\`\`\`ts\n${code}\n\`\`\``);
  return out.join("\n\n") + "\n";
}
