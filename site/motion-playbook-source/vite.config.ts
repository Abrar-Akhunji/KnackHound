import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { resolve } from "node:path";

// Two entry pages: the Playbook shell (index.html) and the isolated preview host (preview.html).
// Tailwind v4 is only imported by the Dithercn preview chunk, so it never touches the shell's hand-written CSS.
export default defineConfig({
  base: "./",
  plugins: [
    tailwindcss(),
    {
      name: "playbook-browser-modules",
      apply: "build",
      enforce: "pre",
      transform(source, id, options) {
        // The preview runs entirely in the browser. Leave React Server Component
        // boundaries intact in raw source downloads and any future SSR build.
        if (options?.ssr || !/\.[cm]?[jt]sx?$/.test(id)) return;
        const directive = /^(["'])use client\1;?/;
        if (directive.test(source)) return { code: source.replace(directive, ""), map: null };
      },
    },
  ],
  resolve: {
    alias: [
      // The Dithercn docs examples target Next.js; in the preview host `next/link` is a plain anchor.
      { find: /^next\/link$/, replacement: fileURLToPath(new URL("./src/preview/shims/next-link.tsx", import.meta.url)) },
      { find: /^@\//, replacement: fileURLToPath(new URL("./src", import.meta.url)) + "/" },
    ],
  },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { index: resolve(import.meta.dirname, "index.html"), preview: resolve(import.meta.dirname, "preview.html") } },
  },
  server: { host: "0.0.0.0" },
});
