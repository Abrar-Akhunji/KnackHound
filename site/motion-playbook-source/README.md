# Motion Playbook

A single-page reference platform for web motion: **237 registry entries**, each with a live isolated preview, a copy-ready prompt for four coding agents, copy-ready code, a playground and docs.

Everything runs in the browser. There is no backend, nothing is sent anywhere, and the demo forms in the section components only simulate submission.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # tsc --noEmit + vite build  ->  dist/
npm run preview      # serve dist/
```

Deep links: `#/c/<id>` opens a component's detail view (for example `#/c/hero-split`).

## What is in the registry

| Group | Entries |
|---|---|
| Motion Animations | 41 |
| Interactive 3D | 25 |
| WebGL & Shader | 22 |
| Dither Effects | 63 |
| Creative Typography | 10 |
| Interactive UI | 18 |
| Galleries & Carousels | 18 |
| Website Sections | 26 |
| Scroll Experiences | 14 |
| **Total** | **237** |

By origin: 117 baseline effects (the original Playbook, unchanged), 63 Dithercn components, 36 video-derived effects, 21 website-section components.
`docs/COVERAGE.md` maps every item of the three source lists (77 video classifications, 41 Oversight sections, 63 Dithercn components) to the entry that implements it. `docs/registry.json` lists all 237 entries.

## How it is built

```
index.html            shell (library + detail view), vanilla TypeScript
preview.html          isolated iframe host; every preview runs here, one at a time
src/shell/            library, search, filters, detail view, playground, code/prompt/docs tabs
src/registry/         typed registry: the single source of truth for cards, filters, prompts, docs
src/effects/video/    36 video-derived effects
src/effects/sections/ 21 website-section components (variants are merged; each slug stays searchable)
src/effects/_lib/     runtime, art, gl, three, scroll, section kit, botany
src/lib/              prompt builder, code bundler, highlighter, param helpers
src/preview/          preview renderers (dom, canvas, webgl, scroll, react)
scripts/              build-dither.mjs, validate-exports.mjs
e2e/                  smoke.mjs, shell.mjs, shot.mjs, lib.mjs (Playwright + system Chrome)
legacy/original.html  the baseline file, kept for reference
```

### Effect contract

Every authored effect is one portable file:

```ts
export const params: ParamDef[] = [ /* playground controls */ ];
export type Options = { /* ... */ };
export const defaults = defaultsOf<Options>(params);
export const css = `...`;
export function mount(host: HTMLElement, options: Options): Handle; // { update, replay, pause, play, destroy }
```

`mount` gets a runtime (`createRuntime(host)`) that owns requestAnimationFrame, listeners, timers, resize observation and injected styles, and tears all of it down on `destroy()`. Reduced motion renders a still frame. When WebGL is unavailable, WebGL effects show a short message instead of a blank canvas. Effects pause while off-screen.

The code tab shows the same source the preview runs. The zip contains the effect, a React wrapper, a `usage.tsx`, the flattened helpers, a README and a `package.json`.

### Add an effect

1. Add `src/effects/<group>/<id>.ts` following the contract above.
2. Register it in `src/registry/video.ts` or `src/registry/sections.ts` with the `vid({...})` / `sec({...})` builder (title, summary, group, technologies, difficulty, interaction, docs, prompt spec).
3. `npm run test` checks the registry and every effect's params. `npm run coverage` rewrites `docs/`.

## Tests

| Command | What it checks |
|---|---|
| `npm run lint` / `npm run typecheck` | ESLint (zero warnings) and `tsc --noEmit` in strict mode |
| `npm run test` | 67 Vitest tests: registry integrity, every effect's params, source coverage, export wrapper naming |
| `node e2e/smoke.mjs --origin=effect\|dither\|legacy [--mobile] [--reduced]` | opens every preview: no console errors, nothing blank, no horizontal overflow, update/replay/pause/play/destroy leave no styles or DOM behind |
| `node e2e/shell.mjs` | 72 checks on the shell: search, every filter, detail view, playground, 4 prompt variants, copy, code tabs, zip contents, docs |
| `npm run validate:exports` | downloads all 57 effect and section zips through the UI, builds them in a fresh Vite + React + TypeScript project (strict `tsc`, `vite build`), then runs each one in Chrome and unmounts it |

The smoke and shell suites need a build (`npm run build`) and Google Chrome at `/usr/bin/google-chrome`. Results are written to `docs/test-results/`.

## Known limitations

- The baseline contains 117 effects, not the 130 the spec text assumed. All 117 are preserved and unchanged.
- The 117 baseline effects keep their original snippet/markup export. They are not run through the clean-project export check.
- The 63 Dithercn components export as shadcn-style files and are not covered by the clean-project export check either. Their playground only has knobs for the background components.
- The reference videos were not attached, so the video-derived effects were built from the written classifications and cannot be compared frame by frame. They do not claim that any original site uses a particular library.
- Several section previews use generated procedural content: portraits, photos, charts and logos are drawn in code, and the Dithercn example images and logos under `public/` are generated stand-ins, not the originals. Audio and microphone behaviour is simulated, and no form submits anywhere.
- Oversight sections are original recreations from the section list. No third-party code, assets or prompts were used and no sign-in was bypassed.
- Video classifications are merged into 36 effects (77 classes, each still searchable by its own name).
