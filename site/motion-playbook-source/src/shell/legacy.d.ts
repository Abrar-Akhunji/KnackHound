/** Typings for the preserved classic effects module (legacy.js). */
export type LegacyEffect = [cat: string, title: string, desc: string, tech: string, flags: string, markup: string | null, snippet?: string];
export const T: LegacyEffect[];
export const C: Record<string, [string, string, string]>;
export const R: string[];
export function legacyBuild(): { H: Record<string, string>; rules: string; cta: string; count: number };
export function legacyInit(): void;
export function mountLegacyStage(st: HTMLElement, index: number, options?: { modal?: boolean }): () => void;
