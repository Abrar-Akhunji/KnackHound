// Generates src/registry/dither.generated.json and src/examples/dithercn/** from the official dithercn docs (MIT).
// Usage: node scripts/build-dither.mjs <docsDir>   (docsDir holds "<category>--<name>.md" files)
import fs from "node:fs";
import path from "node:path";

const docsDir = process.argv[2];
if (!docsDir) throw new Error("usage: build-dither.mjs <docsDir>");
const root = path.resolve(import.meta.dirname, "..");
const exDir = path.join(root, "src/examples/dithercn");
// Docs snippets that reference helpers defined elsewhere in the docs site. Add minimal, honest stand-ins so each example runs.
const PATCH = {
  "dither-fade/usage": (c) => c.replace("export function Changelog", 'const ChangelogEntries = () => (\n  <ul className="space-y-3 p-6 text-sm">\n    {["v2.4: faster shaders", "v2.3: new palettes", "v2.2: charts", "v2.1: first release"].map((l) => (\n      <li key={l}>{l}</li>\n    ))}\n  </ul>\n);\n\nexport function Changelog'),
  "dropzone/usage": (c) => c.replace("export function Attachments", "const upload = (files: File[]) => console.info(`${files.length} accepted`);\n\nexport function Attachments"),
};
const patched = (id, file, code) => (PATCH[`${id}/${file}`] ? PATCH[`${id}/${file}`](code) : code);
fs.rmSync(exDir, { recursive: true, force: true });

const splitRow = (line) =>
  line
    .replace(/\\\|/g, "\u0001")
    .split("|")
    .slice(1, -1)
    .map((c) => c.replaceAll(String.fromCharCode(1), "|").trim());
const unq = (s) => s.replace(/^`+|`+$/g, "").trim();

function controlFor(name, type, def, desc) {
  if (["className", "palette", "children", "style", "levels", "stillTime", "mask", "matrix"].includes(name)) return null;
  const T = unq(type);
  const D = unq(def);
  const lit = [...T.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const pureUnion = lit.length >= 2 && T.replace(/"[^"]+"/g, "").replace(/[|\s]/g, "") === "";
  if (pureUnion) {
    const d = D.replace(/"/g, "");
    return lit.includes(d)
      ? { key: name, label: name, type: "select", options: lit, default: d }
      : { key: name, label: name, type: "select", options: ["", ...lit], default: "" };
  }
  if (T === "boolean") return D === "true" || D === "false" ? { key: name, label: name, type: "bool", default: D === "true" } : null;
  if (/DitherColor/.test(T) && !/\[/.test(T)) return { key: name, label: name, type: "color", default: "" };
  if (T === "number") {
    const dn = name === "cell" ? 3 : Number(D);
    const hasDef = D !== "" && Number.isFinite(dn);
    const m = desc.match(/from (-?\d+(?:\.\d+)?) to (-?\d+(?:\.\d+)?)/) || desc.match(/(-?\d+(?:\.\d+)?) to (-?\d+(?:\.\d+)?)/);
    let min, max;
    if (m) [min, max] = [Number(m[1]), Number(m[2])];
    else if (name === "cell") [min, max] = [1, 12];
    else if (hasDef) [min, max] = dn < 1 && dn >= 0 ? [0, 1] : [0, Math.max(3, Math.ceil(dn * 4))];
    else return null;
    if (!hasDef) return null;
    if (max < min) [min, max] = [max, min];
    const span = max - min;
    const step = name === "cell" ? 1 : span <= 2 ? 0.01 : span <= 20 ? 0.1 : 1;
    return { key: name, label: name, type: "range", min, max, step, default: dn };
  }
  return null;
}

const out = [];
for (const f of fs.readdirSync(docsDir).sort()) {
  const [sub, rest] = f.replace(/\.md$/, "").split("--");
  const id = rest;
  const md = fs.readFileSync(path.join(docsDir, f), "utf8");
  const title = (md.match(/^# (.+)$/m) || [null, id])[1].trim();
  const afterTitle = md.split("\n").slice(1).filter((l) => l.trim() && !l.startsWith(">"));
  const summary = (afterTitle[0] || "").trim();
  const sec = (name) => {
    const m = md.match(new RegExp(`^## ${name}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m"));
    return m ? m[1] : "";
  };
  const install = (sec("Installation").match(/```bash\n([\s\S]*?)```/) || [null, ""])[1].trim();
  const usage = (sec("Usage").match(/```tsx[^\n]*\n([\s\S]*?)```/) || [null, ""])[1].trim();
  const exportName = (usage.match(/import\s*\{\s*([A-Za-z0-9_]+)/) || [])[1] || "";
  // examples
  const examples = [];
  const exSec = sec("Examples");
  const parts = exSec.split(/^### /m).slice(1);
  for (const p of parts) {
    const heading = p.split("\n")[0].replace(/\s*\[#.*\]\s*$/, "").trim();
    const code = p.match(/```tsx title="examples\/([\w-]+)\.tsx"\n([\s\S]*?)```/);
    if (!code) continue;
    const text = p.split("\n").slice(1).join("\n").split("```")[0].trim().replace(/\s+/g, " ");
    const file = code[1];
    fs.mkdirSync(path.join(exDir, id), { recursive: true });
    fs.writeFileSync(path.join(exDir, id, `${file}.tsx`), patched(id, file, code[2]));
    examples.push({ file, heading, text });
  }
  // the Usage snippet becomes the first variant (as a default-exported component)
  const fn = usage.match(/export (?:default )?function (\w+)/);
  if (fn) {
    fs.mkdirSync(path.join(exDir, id), { recursive: true });
    fs.writeFileSync(path.join(exDir, id, "usage.tsx"), patched(id, "usage", /export default/.test(usage) ? usage : usage + `\n\nexport default ${fn[1]};\n`));
    examples.unshift({ file: "usage", heading: "Usage", text: "The minimal usage from the docs." });
  }
  // props
  const props = [];
  const controls = [];
  for (const l of sec("Props").split("\n")) {
    if (!l.startsWith("|") || /^\|\s*(Prop|---)/.test(l)) continue;
    const [name, type, def, desc] = splitRow(l);
    if (!name) continue;
    const n = unq(name);
    props.push({ name: n, type: unq(type), default: unq(def), description: desc });
    const c = controlFor(n, type, def, desc || "");
    if (c) controls.push(c);
  }
  const notes = sec("Notes").trim();
  out.push({ id, sub, title, summary, install, usage, exportName, examples, props, controls, notes: notes.slice(0, 2600) });
}
fs.writeFileSync(path.join(root, "src/registry/dither.generated.json"), JSON.stringify(out, null, 1));
await import("./build-dither-index.mjs");
const nEx = out.reduce((a, c) => a + c.examples.length, 0);
console.log(`dither: ${out.length} components, ${nEx} examples, ${out.filter((c) => c.controls.length).length} with controls`);
for (const c of out) if (!c.exportName || !c.examples.length) console.log("  check:", c.id, "export=" + c.exportName, "examples=" + c.examples.length);
