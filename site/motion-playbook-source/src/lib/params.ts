import type { ParamDef } from "../effects/_lib/runtime";
import { DITHER, ditherParams } from "../registry/dither-data";
import type { Entry } from "../registry/types";

interface Mod {
  params: ParamDef[];
  defaults: Record<string, unknown>;
}
const loaders = new Map(Object.entries(import.meta.glob<Mod>("../effects/{video,sections}/*.ts"))
  .map(([path, load]) => [path.split("/").at(-1)!.slice(0, -3), load]));

export const defaultsOf = (ps: ParamDef[]): Record<string, unknown> => Object.fromEntries(ps.map((p) => [p.key, p.default]));

/** Parameter schema for an entry (loaded lazily from the effect module; static for Dithercn and classic). */
export async function getParams(e: Entry): Promise<ParamDef[]> {
  if (e.origin === "dither") {
    const rec = DITHER.find((d) => d.id === e.previewId);
    return rec ? ditherParams(rec) : [];
  }
  if (e.origin !== "effect") return [];
  const load = loaders.get(e.id);
  return load ? (await load()).params : [];
}
