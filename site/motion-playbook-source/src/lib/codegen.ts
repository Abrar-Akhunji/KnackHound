import type { Entry, ParamDef } from "../registry/types";
import { installLine } from "./prompt";

export interface CodeFile {
  path: string;
  lang: "ts" | "tsx" | "css" | "md" | "json" | "sh" | "html";
  content: string;
  /** Files in the same group are collapsed behind one label in the UI. */
  group?: "main" | "helper" | "engine" | "example";
}

export const pascal = (id: string) => id.replace(/(^|[-_])(\w)/g, (_, __, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, "");

/** Helper files an effect imports (transitively), found from its `../_lib/x` imports. */
export function helperNames(effectSrc: string, libs: Record<string, string>): string[] {
  const seen = new Set<string>();
  const visit = (src: string, re: RegExp) => {
    for (const m of src.matchAll(re)) {
      const n = m[1];
      if (!seen.has(n) && libs[n]) {
        seen.add(n);
        visit(libs[n], /from\s+["']\.\/([\w-]+)["']/g);
      }
    }
  };
  visit(effectSrc, /from\s+["']\.\.\/_lib\/([\w-]+)["']/g);
  return [...seen];
}

/** Effect files import helpers from ../_lib/x inside the Playbook; in an exported bundle they sit next to the effect. */
export const flattenImports = (src: string) => src.replace(/from\s+(["'])\.\.\/_lib\//g, "from $1./");

function reactWrapper(id: string, params: ParamDef[]): string {
  const N = pascal(id);
  // An effect can have an option called "style" or "className" (tile-reveal, sunburst-logo). The wrapper's own
  // styling props then get a "host" prefix so the two never collide.
  const keys = new Set(params.map((p) => p.key));
  const clash = keys.has("style") || keys.has("className");
  const cls = clash ? "hostClassName" : "className";
  const sty = clash ? "hostStyle" : "style";
  return `import { useEffect, useRef, type CSSProperties } from "react";
import { mount, type Options } from "./${id}";

export type ${N}Props = Partial<Options> & { ${cls}?: string; ${sty}?: CSSProperties };

/** React wrapper: mounts the effect once, forwards option changes live, and cleans up on unmount. */
export function ${N}({ ${cls}, ${sty}, ...options }: ${N}Props) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<ReturnType<typeof mount> | null>(null);
  const first = useRef(options);

  useEffect(() => {
    const h = mount(host.current!, first.current);
    handle.current = h;
    return () => {
      h.destroy();
      handle.current = null;
    };
  }, []);

  const key = JSON.stringify(options);
  useEffect(() => {
    handle.current?.update(JSON.parse(key));
  }, [key]);

  return <div ref={host} className={${cls}} style={{ position: "relative", width: "100%", height: "100%", ...${sty} }} />;
}
`;
}

function usageFile(id: string, config: Record<string, unknown>): string {
  const N = pascal(id);
  const props = Object.entries(config)
    .map(([k, v]) => (typeof v === "string" ? `${k}="${v.replace(/"/g, "&quot;")}"` : `${k}={${JSON.stringify(v)}}`))
    .join("\n        ");
  return `import { ${N} } from "./${N}";

export default function Demo() {
  return (
    <div style={{ height: "70vh", minHeight: 360 }}>
      <${N}
        ${props || ""}
      />
    </div>
  );
}
`;
}

function readme(entry: Entry, files: CodeFile[], params: ParamDef[], config: Record<string, unknown>): string {
  const N = pascal(entry.id);
  return `# ${entry.title}

${entry.summary}

## Install
${Object.keys(entry.deps).length || entry.install ? `\`\`\`bash\n${installLine(entry)}\n\`\`\`` : installLine(entry)}

## Files
Copy these into one folder (for example \`src/components/motion/${entry.id}/\`):
${files.filter((f) => f.group !== "example" && f.path !== "README.md").map((f) => `- \`${f.path}\``).join("\n")}

## Use (React)
\`\`\`tsx
import { ${N} } from "./${N}";
<div style={{ height: "70vh" }}><${N} /></div>
\`\`\`

## Use (any framework)
\`\`\`ts
import { mount } from "./${entry.id}";
const handle = mount(document.getElementById("stage")!, ${JSON.stringify(config)});
handle.update({ /* any option */ });
handle.replay();
handle.destroy(); // always call on unmount
\`\`\`

## Options
| Option | Meaning | Range / values | Default |
| --- | --- | --- | --- |
${params
  .map((p) => `| \`${p.key}\` | ${p.label} | ${p.type === "range" ? `${p.min}–${p.max}` : p.type === "select" ? p.options.join(", ") : p.type} | \`${JSON.stringify(p.default)}\` |`)
  .join("\n")}

## Assets
Demo imagery is generated procedurally (no files needed). To use your own pictures, pass image URLs through the \`images\` option where an effect supports it, or place them in \`public/\` and reference them as \`/images/name.jpg\`. Use CORS-enabled URLs for WebGL textures.

## Accessibility and performance
- Reduced motion renders a still frame. Decorative canvases are \`aria-hidden\`.
- The effect pauses off-screen and cleans up on \`destroy()\`.

## License
${entry.license}${entry.attribution ? `\n\n${entry.attribution}` : ""}
`;
}

export interface EffectSources {
  effect: string;
  libs: Record<string, string>;
}

export function buildEffectBundle(entry: Entry, src: EffectSources, params: ParamDef[], config: Record<string, unknown>): CodeFile[] {
  const files: CodeFile[] = [
    { path: `${entry.id}.ts`, lang: "ts", content: flattenImports(src.effect), group: "main" },
    { path: `${pascal(entry.id)}.tsx`, lang: "tsx", content: reactWrapper(entry.id, params), group: "main" },
    { path: "usage.tsx", lang: "tsx", content: usageFile(entry.id, config), group: "main" },
  ];
  for (const n of helperNames(src.effect, src.libs)) files.push({ path: `${n}.ts`, lang: "ts", content: flattenImports(src.libs[n]), group: "helper" });
  files.push({ path: "README.md", lang: "md", content: readme(entry, files, params, config), group: "main" });
  return files;
}

export function allCode(files: CodeFile[]): string {
  return files.map((f) => `// ===== ${f.path} =====\n${f.content}`).join("\n\n");
}
