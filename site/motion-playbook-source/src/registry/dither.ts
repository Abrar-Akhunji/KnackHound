import { DITHER } from "./dither-data";
import type { Entry, Interaction } from "./types";

const INTERACTION: Record<string, Interaction[]> = {
  "dither-orb": ["auto", "pointer"],
  "dither-globe": ["auto", "pointer"],
  "image-compare": ["drag", "keyboard"],
  "scroll-reveal-image": ["scroll"],
  "dither-slider": ["drag", "keyboard"],
  "dither-switch": ["click", "keyboard"],
  "dither-tabs": ["click", "keyboard"],
  "dither-button": ["click", "keyboard"],
  dropzone: ["click", "drag"],
};

const BY_SUB: Record<string, Interaction[]> = {
  backgrounds: ["auto"],
  charts: ["pointer"],
  interface: ["pointer", "keyboard"],
  text: ["auto"],
  images: ["pointer"],
};

const ATTR = "dithercn by Leo / OpenCore, MIT licensed. https://dithercn.dev and https://github.com/opencoredev/dithercn. Installed unchanged through the official shadcn registry.";

export const DITHER_ENTRIES: Entry[] = DITHER.map((r): Entry => {
  const gl = r.sub === "backgrounds";
  const keyProps = r.props
    .filter((p) => !["className", "palette", "matrix", "levels", "cell", "speed", "animate", "stillTime"].includes(p.name))
    .slice(0, 9)
    .map((p) => `${p.name} (${p.type}, default ${p.default})`)
    .join("; ");
  return {
    id: `dc-${r.id}`,
    previewId: r.id,
    title: r.title,
    summary: r.summary,
    group: "dither",
    source: "dithercn",
    origin: "dither",
    sub: r.sub,
    render: "react",
    tech: ["dithercn", "React 19", "Tailwind CSS v4", "shadcn/ui", gl ? "WebGL2 / GLSL" : "SVG / CSS"],
    deps: {},
    install: r.install,
    difficulty: "beginner",
    interaction: INTERACTION[r.id] ?? BY_SUB[r.sub],
    tags: ["dither", r.sub, "bayer", "blue-noise"],
    aliases: [r.id, `dithercn ${r.title}`],
    refs: [{ kind: "dithercn", id: r.id, label: `dithercn / ${r.sub} / ${r.title}` }],
    license: "MIT (dithercn)",
    attribution: ATTR,
    spec: {
      objective: `Add the dithercn "${r.title}" component to a React 19 + Tailwind CSS v4 + shadcn/ui project and use it on a page. ${r.summary}`,
      visual: `${r.summary} It is drawn by the dithercn engine: a continuous tone from 0 (paper) to 1 (ink) is thresholded against an ordered Bayer or blue-noise matrix, so the picture is made of dots in the theme's own colours.${keyProps ? ` Main props: ${keyProps}.` : ""}`,
      behavior: `Install with the official command, then import the component from components/dithercn.${gl ? " It fills its parent: give the parent position: relative (or isolate) and put content in a sibling above it." : ""} Colours follow the --dither-ink and --dither-paper tokens, so light and dark mode need no extra code. The engine pauses off-screen and respects prefers-reduced-motion.`,
      timing: `Motion speed is set with the speed prop (default 1; slow, ambient loops). animate={false} freezes it. With reduced motion the engine draws a still frame at stillTime.`,
      acceptance: [
        `Installs with: ${r.install}`,
        "Renders with no [dither-core] errors in the console; a flat colour or empty box means the parent has no size or the field returns the wrong range.",
        "Any text over it keeps 4.5:1 contrast (use the mask prop or a clear area).",
        "Verified at 375px and 1280px wide, in light and dark theme.",
      ],
    },
    docs: {
      how: r.summary,
      use: r.notes,
      perf: gl
        ? "Each shader background is one WebGL context. Keep the number on screen small, set a larger cell size on big areas, and let the engine pause off-screen."
        : "Static SVG / CSS output with no WebGL context; cheap to render many times.",
      a11y: "Dithers are decorative: keep real text as DOM text above them, hold 4.5:1 contrast, and rely on the engine's reduced-motion still frame.",
    },
    height: gl ? 280 : 260,
  };
});
