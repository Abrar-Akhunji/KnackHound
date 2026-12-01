import { LEGACY_SNIPPETS } from "../registry/legacy";
import { T } from "../shell/legacy.js";
import records from "../registry/dither.generated.json";
import type { Entry, ParamDef } from "../registry/types";
import { buildEffectBundle, type CodeFile } from "./codegen";

type Loader = () => Promise<string>;
const raw = (g: Record<string, unknown>) => g as Record<string, Loader>;
const effectSrc = raw(import.meta.glob("../effects/{video,sections}/*.ts", { query: "?raw", import: "default" }));
const libSrc = raw(import.meta.glob("../effects/_lib/*.ts", { query: "?raw", import: "default" }));
const dComp = raw(import.meta.glob("../components/dithercn/*.{ts,tsx}", { query: "?raw", import: "default" }));
const dEx = raw(import.meta.glob("../examples/dithercn/*/*.tsx", { query: "?raw", import: "default" }));
const dLib = raw(import.meta.glob("../lib/dither/*", { query: "?raw", import: "default" }));
const utilsSrc = raw(import.meta.glob("../lib/utils.ts", { query: "?raw", import: "default" }));

const find = (g: Record<string, Loader>, suffix: string) => Object.entries(g).find(([k]) => k.endsWith(suffix))?.[1];
const base = (k: string) => k.split("/").pop()!;

async function ditherBundle(e: Entry, variant: string, params: ParamDef[], config: Record<string, unknown>): Promise<CodeFile[]> {
  const rec = records.find((d) => d.id === e.previewId)!;
  const files: CodeFile[] = [];
  const main = await find(dComp, `/${rec.id}.tsx`)!();
  files.push({ path: `components/dithercn/${rec.id}.tsx`, lang: "tsx", content: main, group: "main" });
  const exFile = rec.examples.find((x) => x.file === variant) ?? (variant === "playground" ? undefined : rec.examples[0]);
  if (!exFile) {
    // Playground: emit usage with exactly the props that differ from the defaults.
    const changed = params.filter((p) => config[p.key] !== undefined && config[p.key] !== "" && config[p.key] !== p.default);
    const attrs = changed.map((p) => (typeof config[p.key] === "string" ? `${p.key}=${JSON.stringify(config[p.key])}` : `${p.key}={${JSON.stringify(config[p.key])}}`));
    files.push({
      path: `examples/${rec.id}/playground.tsx`,
      lang: "tsx",
      group: "example",
      content: `import { ${rec.exportName} } from "@/components/dithercn/${rec.id}";\n\nexport default function Playground() {\n  return (\n    <div className="relative h-[70vh] overflow-hidden">\n      <${rec.exportName}${attrs.length ? "\n        " + attrs.join("\n        ") + "\n        " : " "}className="absolute inset-0" />\n    </div>\n  );\n}\n`,
    });
  } else files.push({ path: `examples/${rec.id}/${exFile.file}.tsx`, lang: "tsx", content: await find(dEx, `/${rec.id}/${exFile.file}.tsx`)!(), group: "example" });
  // sibling dithercn components this one imports (e.g. a shared chart base)
  const seen = new Set([rec.id]);
  const queue = [main];
  while (queue.length) {
    const src = queue.pop()!;
    for (const m of src.matchAll(/@\/components\/dithercn\/([\w-]+)/g)) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      const ld = find(dComp, `/${m[1]}.tsx`) ?? find(dComp, `/${m[1]}.ts`);
      if (!ld) continue;
      const code = await ld();
      files.push({ path: `components/dithercn/${m[1]}.${find(dComp, `/${m[1]}.tsx`) ? "tsx" : "ts"}`, lang: find(dComp, `/${m[1]}.tsx`) ? "tsx" : "ts", content: code, group: "helper" });
      queue.push(code);
    }
  }
  files.push({ path: "lib/utils.ts", lang: "ts", content: await Object.values(utilsSrc)[0](), group: "helper" });
  for (const [k, ld] of Object.entries(dLib).sort()) files.push({ path: `lib/dither/${base(k)}`, lang: base(k).endsWith("x") ? "tsx" : "ts", content: await ld(), group: "engine" });
  files.push({
    path: "README.md",
    lang: "md",
    group: "main",
    content: `# ${rec.title} (dithercn)\n\n${rec.summary}\n\n## Requirements\nA project with shadcn/ui (a \`components.json\`), Tailwind CSS v4 and React 19.\n\n## Install (official)\n\`\`\`bash\n${rec.install}\n\`\`\`\nThis adds the engine (\`lib/dither\`), the theme tokens (\`--dither-*\` CSS variables) and the component. Do not use \`--overwrite\`: it also replaces \`lib/utils.ts\`.\n\n## Use\n\`\`\`tsx\n${rec.usage}\n\`\`\`\n\n## Files in this bundle\nThe component, the example shown in the preview, and the engine sources it depends on, exactly as installed from https://dithercn.dev/r/${rec.id}.json.\n\n## License and credit\n${e.license}. ${e.attribution}\n`,
  });
  return files;
}

/** Everything a user needs to copy: effect + helpers + React wrapper + usage + README (or the Dithercn install set). */
export async function loadBundle(e: Entry, params: ParamDef[], config: Record<string, unknown>, variant = ""): Promise<CodeFile[]> {
  if (e.origin === "dither") return ditherBundle(e, variant, params, config);
  if (e.origin === "effect") {
    const ld = find(effectSrc, `/${e.id}.ts`);
    if (!ld) return [];
    const libs: Record<string, string> = {};
    for (const [k, l] of Object.entries(libSrc)) libs[base(k).replace(/\.ts$/, "")] = await l();
    return buildEffectBundle(e, { effect: await ld(), libs }, params, config);
  }
  const files: CodeFile[] = [];
  const snip = LEGACY_SNIPPETS.get(e.id);
  if (snip) files.push({ path: "snippet.txt", lang: "ts", content: snip, group: "main" });
  const t = e.legacyIndex !== undefined ? T[e.legacyIndex] : undefined;
  if (t && t[5]) files.push({ path: "markup.html", lang: "html", content: `<!-- Classic effect markup. Styling and motion live in the Playbook stylesheet and script; use the prompt to rebuild it. -->\n${t[5]}`, group: "main" });
  return files;
}
