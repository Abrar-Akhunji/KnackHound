# Reference investigation and implementation notes

The request was to improve the Skills Library using the supplied motion references, while keeping the monochrome palette and leaving Proof and Cmd+K removed.

## Website observations

- [Anime.js](https://animejs.com/): browser observation captured its split typography, point-based graphical centerpiece, and interactive animation examples. REA evidence: `ev_c58dfe199a8301488213f6f59140abdd9b407d98cdf5e13b2ddcb56c7fa47f89`.
- [Super 8 Studio](https://supereightstudio.com/): REA captured its page structure, branding, typography, and declared rotating-word and smooth-scroll modules. The module names establish candidates, not a complete source audit. Evidence: `ev_465da0b8c3308d1b3e74acfebfd487c131353b7f4f6a0dced7070f2b953ac2d5`.
- [Psychoactive](https://www.psychoactive.co.nz/): browser observation captured its loading/sound invitation, character-based typography, video, and canvas surfaces. REA captured its DOM. Evidence: `ev_ec36d47c49089b558daade77f322cc81ff33cf405da8153aa0caa88065d5c4a0`.

Each REA scenario launched an owned browser, navigated to the declared site, waited 1.2–1.4 seconds, and captured selected DOM/accessibility data. Owned browsers were terminated afterwards. These are bounded runtime observations, not reconstructions of the entire sites. The Anime.js network collection reached its event/transaction budget; network coverage is partial. No source maps, credentials, storage values, or remote actions beyond navigation/wait were requested.

## Implementation choices

The new particle sculpture is original Canvas code: a tubular knot projected into a spring-driven particle field, with pointer repulsion and return. It does not copy the references’ source or artwork. Anime.js owns the title entrance; GSAP/ScrollTrigger owns hero parallax; Lenis owns wheel interpolation; Framer Motion owns collection layout movement and section transitions. Each owns separate elements/properties and tears down its effects. Reduced motion disables decorative motion and smooth scrolling; native touch scrolling remains available.

Skills open at `/skills/<domain>/<slug>` with complete server-rendered Markdown, provenance, export targets, and a lazily fetched raw-copy option. Catalog source artwork is cached locally. Publisher identity is labeled as a source collection, not an authorship claim. Unavailable assets use a fallback. Conversation screenshots from one source collection’s social image are intentionally excluded as unsuitable identity artwork.

## Source media coverage

The media manifest covers 192 skills and 155 resources. It contains logos for 192 skills / 151 resources and cached banners for 123 skills / 124 resources. Four resource logos were unavailable: c4-model, coolors, owasp-top-10, owasp-asvs. All 280 cached image files were verified to exist. Original upstream licenses and authorship are unchanged; no animation repository assets were imported. The acquisition script validates image signatures and rejects active/external SVG content.

## Repository review



- GitHub API repository pagination returned **116 unique public repositories**: page 1 contained 100 records and page 2 contained 16. Complete raw records: `all-repos.json` and `repos-1.json` / `repos-2.json`.
- README inspection: **100 found and read**, **16 unavailable through the canonical GitHub README API**. Six conventional root README variants were tried first; two initial transient raw-content errors were resolved through the canonical API. `readme-results.json` records per-repository status and source URL. Many READMEs contain only an image preview, rather than implementation documentation.
- Bounded source inspection: **248 files across 114 repositories**. Scope was default-branch root `index.html` and `package.json`, followed by up to four local script entrypoints declared in the HTML. No root source was returned by those probes for `site-CryptoPunks` or `Webgl-Shaders`. This is not a full recursive audit of every repository. `source-results.json` records every inspected source URL.
- All retained README/source bytes are hashed in `source-digests.json`; files are in `readmes/` and `source/`.
- Static dependency/source fingerprints across this bounded source set: GSAP in 82 repositories, ScrollTrigger in 50, Lenis in 26, Three.js in 20, Motion in 2, and Locomotive Scroll in 1. This establishes declarations/source references, not runtime execution or page performance.
- GitHub metadata detected MIT licensing only for `Dexter-Morgan-Portfolio`. The other 115 records have no detected license. That does not prove absence of all licensing information, but it provides no basis for wholesale copying. Recommend original implementations inspired by interaction principles.

## Most useful implementation observations

### Interactive-ASCII

Primary source: https://github.com/Animmaster/Interactive-ASCII/blob/main/script.js

Canvas 2D raster-samples a logo into character cells, uses pointer distance to repel nearby cells, and eases them back toward their original positions. Clicks cycle scatter, gravity/bounce, and return phases. It suppresses the ASCII field under a 1000-pixel viewport threshold. A relevant original application is a decorative source-code/knowledge field behind a readable hero, with a static mobile version and reduced-motion support.

### Particle-logo-simulation

Primary source: https://github.com/Animmaster/Particle-logo-simulation/blob/main/js/app.min.js

The WebGL code derives point buffers from logo image alpha, updates position buffers under pointer repulsion, damps velocity, and springs positions toward their origin. It bounds maximum displacement. This supports a living Skills brand mark or typography field rather than another generic card-stack hero. No live FPS or device suitability was measured.

### gsap-flip-effect

Primary source: https://github.com/Animmaster/gsap-flip-effect/blob/main/script.js

The source captures gallery geometry before changing layout classes, then uses GSAP Flip to reconcile the new layout and stagger cards. Rotation changes accompany the transition from an overlapping stack to an ordered gallery. An original adaptation is a gallery/list/collection view transition that preserves users’ spatial orientation. Its two-second demo duration should not be adopted blindly for functional filters.

### Grid-Motion

Primary source: https://github.com/Animmaster/Grid-Motion/blob/main/script.js

A large image changes with scroll while multiple grid layers fade and scale in along offset progress ranges. The source explicitly avoids its motion setup when the operating system requests reduced motion. A restrained adaptation is one broad hero-to-catalog reveal rather than running large scroll effects through every catalog card.

### magnetic-marquee

Primary source: https://github.com/Animmaster/magnetic-marquee/blob/main/script.js

The source duplicates measured content for a continuous strip, clamps vertical pointer following to a section, and applies a velocity-dependent wake to nearby split text. It provides an interaction principle for magnetic controls and typographic response. The Skills project’s explicit request to remove Proof remains in force; this is not a recommendation to restore the Proof marquee.

### 3D-hover-Effects and Image-Flock

Primary sources:
- https://github.com/Animmaster/3D-hover-Effects/blob/main/script.js
- https://github.com/Animmaster/Image-Flock/blob/main/script.js

The source sets use Three.js for spatial image treatments. They are useful for inspiration around perspective, depth and pointer-linked planes. Do not load a full 3D engine merely to tilt ordinary catalog cards; CSS transforms or an existing canvas are sufficient for lighter functional UI.

### hero-animation / Landing-Page-Reveal-Animation-

Primary sources:
- https://github.com/Animmaster/hero-animation/blob/main/script.js
- https://github.com/Animmaster/Landing-Page-Reveal-Animation-/blob/main/script.js

These implementations coordinate masked media, typography and navigation through staged GSAP timing rather than unrelated fades. The useful principle is a short, coherent entrance sequence. Their loading/reveal mechanics should not block access to real skill or resource content.

### SVG-Page-transition

Primary source: https://github.com/Animmaster/SVG-Page-transition/blob/main/script.js

The source uses animated SVG transition geometry. For Skills, route transitions should be brief and preserve focus/history, with instant reduced-motion navigation. A dedicated skill page is preferable to concealing the catalog behind a side panel, per the user’s new request.

### Dexter-Morgan-Portfolio

Primary sources:
- https://github.com/Animmaster/Dexter-Morgan-Portfolio
- https://github.com/Animmaster/Dexter-Morgan-Portfolio/blob/main/package.json

The one GitHub-detected MIT repository declares Next.js, React, GSAP, Lenis, Framer Motion, React Three Fiber/Drei and Rapier. Its README describes a reusable content/component layout. This is a licensed source candidate if any actual code reuse becomes necessary; verify the exact file’s licensing and retain its license before copying. The dependency list alone is not evidence that every listed feature executes.

## Suggested implementation division

- Lenis: one global, cleaned-up smooth-scroll controller, disabled for reduced motion and stopped while dialogs lock the body.
- GSAP/ScrollTrigger: one orchestrated hero reveal and restrained scroll-linked typography/media transitions.
- Framer Motion: catalog filtering/reordering, route/detail affordances and small controls.
- Anime.js: one bounded decorative SVG/path/particle accent if it has a distinct job; do not run several animation engines against the same element.
- Custom cursor: fine-pointer enhancement only, preserving the native cursor where discoverability matters, and disabled for coarse pointers/reduced motion.
- Catalog: stable, readable source logos, designed banners, full-card navigation, clear category views and standalone detail routes. Motion supports orientation; it does not replace information hierarchy.

## Limits

This is a complete public-repository inventory and a bounded source review, not a claim to have executed 116 sites, recursively audited their full trees, verified licenses file-by-file, or established runtime performance. Native/WebGL execution was not observed. No REA binary provider was necessary for the ordinary public source-tree portion; the parent investigation can use REA for live reference-site behavior separately.

The compact complete inventory is retained in [animmaster-inventory.json](research/animmaster-inventory.json). Raw public responses and source hashes remain under `/private/tmp/skills-reference-research/`; the compact inventory records every examined source URL.
