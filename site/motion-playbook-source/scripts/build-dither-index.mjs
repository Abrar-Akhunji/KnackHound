import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../src/registry/dither.generated.json", import.meta.url);
const output = new URL("../src/registry/dither-index.generated.json", import.meta.url);
const records = JSON.parse(readFileSync(source, "utf8"));

// Keep docs and example source in the full export. Cards and previews only need the render index.
const index = records.map(({ id, sub, title, summary, install, exportName, examples, props, controls, notes }) => ({
  id, sub, title, summary, install, exportName,
  examples: examples.map(({ file, heading }) => ({ file, heading })),
  props: props.map(({ name, type, default: value }) => ({ name, type, default: value })),
  controls, notes,
}));
const data = JSON.stringify(index, null, 1) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== data) throw new Error("Dithercn render index is stale. Run npm run build:dither-index.");
} else writeFileSync(output, data);
