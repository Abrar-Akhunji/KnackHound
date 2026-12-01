import { describe, expect, it } from "vitest";
import { ENTRIES, GROUPS } from "../src/registry";
import { getParams } from "../src/lib/params";

const effects = ENTRIES.filter((e) => e.origin === "effect");

describe("registry integrity", () => {
  it("has unique ids", () => {
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length);
  });
  it("puts every entry in a known group", () => {
    const ids = new Set(GROUPS.map((g) => g.id));
    for (const e of ENTRIES) expect(ids.has(e.group), `${e.id} -> ${e.group}`).toBe(true);
  });
  it("fills the fields every card, prompt and docs tab needs", () => {
    for (const e of ENTRIES) {
      expect(e.title, e.id).toBeTruthy();
      expect(e.summary.length, e.id).toBeGreaterThan(20);
      expect(e.docs.how, e.id).toBeTruthy();
      expect(e.docs.use, e.id).toBeTruthy();
      expect(e.license, e.id).toBeTruthy();
      expect(e.attribution, e.id).toBeTruthy();
    }
  });
  it("gives every authored effect a complete prompt spec", () => {
    for (const e of effects) {
      expect(e.spec.objective.length, e.id).toBeGreaterThan(20);
      expect(e.spec.visual.length, e.id).toBeGreaterThan(20);
      expect(e.spec.behavior.length, e.id).toBeGreaterThan(20);
      expect(e.spec.acceptance.length, e.id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("effect modules", () => {
  for (const e of effects) {
    it(`${e.id}: params are well-formed and defaults are valid`, async () => {
      const ps = await getParams(e);
      expect(ps.length, "no params").toBeGreaterThan(0);
      expect(new Set(ps.map((p) => p.key)).size, "duplicate param keys").toBe(ps.length);
      for (const p of ps) {
        if (p.type === "range") {
          expect(p.min).toBeLessThan(p.max);
          expect(p.default, p.key).toBeGreaterThanOrEqual(p.min);
          expect(p.default, p.key).toBeLessThanOrEqual(p.max);
          expect(p.step, p.key).toBeGreaterThan(0);
        } else if (p.type === "select") expect(p.options, p.key).toContain(p.default);
        else if (p.type === "color") expect(p.default, p.key).toMatch(/^#[0-9a-f]{6}$/i);
        else if (p.type === "bool") expect(typeof p.default).toBe("boolean");
        else expect(typeof p.default).toBe("string");
      }
    });
  }
});

describe("exported React wrapper", () => {
  it("never reuses an option name for its own className/style props", async () => {
    const { buildEffectBundle } = await import("../src/lib/codegen");
    for (const e of effects) {
      const ps = await getParams(e);
      const files = buildEffectBundle(e, { effect: "export const mount = () => null;", libs: {} }, ps, {});
      const wrapper = files.find((f) => f.path.endsWith(".tsx") && f.path !== "usage.tsx")!.content;
      const keys = new Set(ps.map((p) => p.key));
      const names = /\{ (\w+)\?: string; (\w+)\?: CSSProperties \}/.exec(wrapper)!;
      expect(keys.has(names[1]) || keys.has(names[2]), `${e.id} wrapper props collide with options`).toBe(false);
    }
  });
});
