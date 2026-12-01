import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { ENTRIES } from "../src/registry";
import { OVERSIGHT, VIDEO_CLASSES } from "../src/registry/taxonomy";
import { DITHER } from "../src/registry/dither-data";

/** Where each source item lives. A reference is either implemented by an entry or listed as a documented blocker. */
const BLOCKERS: Record<string, string> = {};

const byRef = (kind: string, id: string) => ENTRIES.filter((e) => e.refs.some((r) => r.kind === kind && r.id === id)).map((e) => e.id);

describe("source coverage", () => {
  const video = VIDEO_CLASSES.map((c) => ({ ...c, entries: byRef("video-class", String(c.id)) }));
  const over = OVERSIGHT.map((s) => ({ ...s, entries: byRef("oversight", s.slug) }));
  const dith = DITHER.map((d) => ({ id: d.id, entries: ENTRIES.filter((e) => e.origin === "dither" && e.previewId === d.id).map((e) => e.id) }));

  it("writes the manifest when asked", () => {
    if (!process.env.WRITE_COVERAGE) return;
    const lines: string[] = ["# Source coverage", "", `Generated from the registry. ${ENTRIES.length} registry entries in total.`, ""];
    const sect = (title: string, rows: { label: string; entries: string[] }[]) => {
      const done = rows.filter((r) => r.entries.length).length;
      lines.push(`## ${title} — ${done} of ${rows.length} covered`, "", "| Item | Implemented by |", "|---|---|");
      for (const r of rows) lines.push(`| ${r.label} | ${r.entries.length ? r.entries.map((x) => "`" + x + "`").join(", ") : "**NOT COVERED**"} |`);
      lines.push("");
    };
    sect("Video-derived classifications", video.map((c) => ({ label: `#${c.id} ${c.name}`, entries: c.entries })));
    sect("Oversight Supply free sections", over.map((s) => ({ label: `#${s.n} ${s.name} (${s.slug})`, entries: s.entries })));
    sect("Dithercn components", dith.map((d) => ({ label: d.id, entries: d.entries })));
    fs.mkdirSync("docs", { recursive: true });
    fs.writeFileSync("docs/COVERAGE.md", lines.join("\n"));
    fs.writeFileSync(
      "docs/registry.json",
      JSON.stringify(ENTRIES.map((e) => ({ id: e.id, previewId: e.previewId ?? e.id, title: e.title, group: e.group, source: e.source, origin: e.origin, render: e.render })), null, 1),
    );
    fs.writeFileSync("docs/coverage.json", JSON.stringify({ video, oversight: over, dithercn: dith, blockers: BLOCKERS }, null, 2));
  });

  it("has all 77 classifications, 41 sections and 63 Dithercn components in the taxonomy", () => {
    expect(VIDEO_CLASSES).toHaveLength(77);
    expect(OVERSIGHT).toHaveLength(41);
    expect(DITHER).toHaveLength(63);
  });
  it("covers every video classification (or documents a blocker)", () => {
    const miss = video.filter((c) => !c.entries.length && !BLOCKERS[`video:${c.id}`]).map((c) => `#${c.id} ${c.name}`);
    expect(miss).toEqual([]);
  });
  it("covers every Oversight section (or documents a blocker)", () => {
    const miss = over.filter((s) => !s.entries.length && !BLOCKERS[`oversight:${s.slug}`]).map((s) => s.slug);
    expect(miss).toEqual([]);
  });
  it("registers every Dithercn component", () => {
    expect(dith.filter((d) => !d.entries.length).map((d) => d.id)).toEqual([]);
  });
});
