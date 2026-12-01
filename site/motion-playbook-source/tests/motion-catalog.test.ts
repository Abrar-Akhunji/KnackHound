import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ENTRIES, GROUPS } from "../src/registry";
import { defaultsOf, getParams } from "../src/lib/params";
import { buildPrompt } from "../src/lib/prompt";

it("exports every Playbook entry, with source credit and its default universal prompt", async () => {
  const entries = await Promise.all(ENTRIES.map(async (entry) => {
    const { id, title, summary, group, source, origin, render, tech, deps, difficulty, interaction, tags, aliases, refs, license, attribution, docs, concept } = entry;
    const params = await getParams(entry);
    const links = source === "dithercn"
      ? [{ label: "Dithercn by Leo / OpenCore", url: "https://github.com/opencoredev/dithercn" },
        { label: "Official Dithercn registry entry", url: `https://dithercn.dev/r/${entry.previewId}.json` }]
      : (attribution?.match(/https:\/\/[^\s]+/g) ?? []).map((url) => {
        const href = url.replace(/[.,;]+$/, "");
        return { label: new URL(href).hostname, url: href };
      });
    return {
      id, title, summary, group, source, origin, render, tech, deps, difficulty, interaction, tags, aliases, refs,
      license, attribution, docs, links, ...(concept ? { concept } : {}),
      prompt: buildPrompt({ entry, agent: "universal", params, config: defaultsOf(params) }),
    };
  }));
  const output = new URL("../../../catalog/motion-playbook.json", import.meta.url);
  const data = JSON.stringify({ version: 1, groups: GROUPS, entries }, null, 2) + "\n";
  if (process.env.WRITE_MOTION_CATALOG === "1") writeFileSync(output, data);
  expect(readFileSync(output, "utf8")).toBe(data);
});
