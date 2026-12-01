import index from "./dither-index.generated.json";
import type { ParamDef } from "../effects/_lib/runtime";

export interface DitherControl {
  key: string;
  label: string;
  type: "range" | "select" | "bool" | "color";
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  default: number | string | boolean;
}
export interface DitherRec {
  id: string;
  sub: "backgrounds" | "charts" | "interface" | "text" | "images";
  title: string;
  summary: string;
  install: string;
  exportName: string;
  examples: { file: string; heading: string }[];
  props: { name: string; type: string; default: string }[];
  controls: DitherControl[];
  notes: string;
}
/** Compact index of the original Dithercn registry export. */
export const DITHER = index as DitherRec[];

/** Playground controls for a component (backgrounds only; other categories are explored through their examples). */
export function ditherParams(rec: DitherRec): ParamDef[] {
  if (rec.sub !== "backgrounds") return [];
  return rec.controls.map((c): ParamDef => {
    if (c.type === "range") return { key: c.key, label: c.label, type: "range", min: c.min!, max: c.max!, step: c.step!, default: c.default as number };
    if (c.type === "select") return { key: c.key, label: c.label, type: "select", options: c.options!, default: c.default as string };
    if (c.type === "bool") return { key: c.key, label: c.label, type: "bool", default: c.default as boolean };
    return { key: c.key, label: c.label, type: "color", default: "" };
  });
}
