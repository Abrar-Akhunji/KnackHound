const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const site = path.resolve(__dirname, "..");
const root = path.resolve(site, "..");
const media = require("../lib/media-manifest.json");
const verified = require("../lib/verified-skill-sources.json");
const skills = JSON.parse(
  fs.readFileSync(path.join(root, "registry/skills.json"), "utf8"),
).skills;
const resources = JSON.parse(
  fs.readFileSync(path.join(root, "registry/resources.json"), "utf8"),
).resources;
test("every catalog item has source media metadata; all cached images are contained local files", () => {
  for (const [kind, entries] of [
    ["skills", skills],
    ["resources", resources],
  ]) {
    assert.equal(Object.keys(media[kind]).length, entries.length);
    for (const entry of entries) {
      const source = media[kind][entry.id];
      assert.ok(source, entry.id);
      if (kind === "resources") assert.equal(source.sourceUrl, entry.url);
      else {
        const provenance = JSON.parse(fs.readFileSync(path.join(root, entry.path, "SOURCE.json"), "utf8"));
        const upstream = entry.upstream?.url ?? (verified[entry.id] ? `https://github.com/${verified[entry.id].repo}` : provenance.url);
        assert.equal(source.sourceUrl, upstream, entry.id);
        assert.equal(source.banner, undefined, entry.id);
        if (!upstream) assert.deepEqual(source, {}, entry.id);
      }
      for (const key of ["logo", "banner"])
        if (source[key]) {
          assert.match(
            source[key],
            /^\/catalog\/[a-f0-9]+\.(png|jpg|svg|ico|webp|avif|gif)$/,
          );
          const file = path.join(site, "public", source[key]);
          assert.ok(fs.statSync(file).size > 0, `${entry.id} ${key}`);
        }
    }
  }
});
test("catalog IDs resolve to an approved instruction set or an explicit restricted record", () => {
  const { mayDeliver } = require("../../lib/catalog-policy");
  const { readEntry } = require("../../lib/kit-reader");
  for (const skill of skills) {
    assert.equal(skill.id.split("/").length, 2);
    assert.ok(skill.id.startsWith(skill.domain + "/"));
    if (!mayDeliver(skill)) {
      assert.throws(() => readEntry(root, skill.id), /Verified local skill required/);
      if (skill.distribution === "metadata-only") {
        assert.deepEqual(fs.readdirSync(path.join(root, skill.path)), ["SOURCE.json"]);
      }
      continue;
    }
    const body = fs.readFileSync(
      path.join(root, skill.path, "SKILL.md"),
      "utf8",
    );
    assert.ok(body.length > 0, skill.id);
    assert.equal(readEntry(root, skill.id).instructions, body);
  }
});
