declare module "ascii-magic-art/pieces/rainforest-falls-mist.js" {
  export const meta: {
    name: string;
    cols: number;
    rows: number;
    fps: number;
    palette: Record<string, string>;
  };

  export default function create(): (seconds: number) => { text: string; color: string };
}

declare module "ascii-magic-art/runtime/player.js" {
  export function play(
    source: HTMLPreElement,
    piece: typeof import("ascii-magic-art/pieces/rainforest-falls-mist.js"),
    options: { still: boolean },
  ): () => void;
}
