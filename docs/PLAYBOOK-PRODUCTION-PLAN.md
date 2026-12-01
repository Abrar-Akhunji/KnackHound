# KnackHound and Motion Playbook production plan

## 1. Establish the baseline and preserve the source

- Treat the supplied Playbook as the source of truth. Preserve the toggle, component layouts, demos, source references, credits, IDs, and prompt behavior.
- Use KnackHound's `find-skills`, workflow recommendations, and focused catalog search to select metadata, AI search visibility, and motion performance guidance. Use Awesome Open GEO to identify relevant practices and verify crawler behavior against first-party documentation.
- Record the Playbook inventory and check the build and existing browser suite before relying on any performance claim. Track work against the inventory, including WebGL, canvas, CSS, legacy, video, and React examples.

## 2. Bound work per frame

- Keep live previews within a fixed per-device budget. Start them near the viewport, avoid repeated layout reads while ranking previews, and release them when a detail opens or the document is hidden. Keep explicitly requested previews accessible with reduced motion enabled.
- Coalesce filters and resize/visibility events, clean up renderers on navigation, and handle unavailable or failed previews. Preserve playback controls, shareable deep links, and keyboard navigation.
- Verify the full catalog in an automated browser. Exercise desktop, narrow/touch, reduced motion, and constrained rendering. Use frame counts, runtime errors, and active renderer caps as lab checkpoints. A production frame-rate target still needs field data across browsers and hardware.

## 3. Make the catalog discoverable and answerable

- Give Skills, Resources, and Motion Playbook crawlable HTML, descriptive titles, useful summaries, descriptive links, and stable URLs. Keep the live demo iframe for interaction and provide server-rendered motion detail pages with source links and usage guidance.
- Share one explicit canonical origin across metadata, robots, and sitemap. Exclude duplicate preview documents from indexing. Describe collections and entries in structured data using only facts visible on the page.
- Extend the agent guide with working links and retrieval instructions. Keep existing search crawler access and training policy. Verify raw HTML, canonical URLs, crawl directives, sitemap entries, structured data, and representative pages after a production build.

## 4. Let the orchestrator retrieve actual examples

- Export every example from the provided registry into a versioned, public metadata and prompt catalog. Carry forward source references and author credit. Keep the export deterministic and verify its coverage against the private source build.
- Support discovery by intent and detail retrieval by ID through KnackHound entry points. Rank direct matches, motion vocabulary, and meaningful constraints ahead of generic matches. Use progressive disclosure so an agent can fetch exact prompts and avoid an oversized task kit.
- Verify coverage, search quality on representative requests, graceful misses, stable tool contracts, and accurate prompt attribution. Document how to regenerate the export when the Playbook changes.

## 5. Release gate

- Run root validation and tests, the Playbook's tests and browser suite, the public site tests and production build, and HTTP smoke checks. Record commands, scope, and any environmental limits. Search-engine indexing and real-user performance require a deployed site and are separate measurements.

## Verification evidence

- The export contains 221 runnable demos and 16 concepts. All 237 entries passed Chromium smoke checks at 900 px desktop and on an emulated 375 px touch viewport with reduced motion. The harness checks preview rendering, overflow, errors, and effect lifecycle where a runtime handle is available.
- The production assets passed 72 shell checks and all six WebGL-group demos at a touch viewport with normal motion. Browser checks also covered preview limits, background-tab and detail cleanup, malformed links, and the fallback when WebGL is disabled. Initial shell and Dithercn data JavaScript decreased from 143.71 kB to 104.26 kB gzipped after moving source export code and unused documentation data off the startup path.
- The production build generated 444 routes. HTTP checks verified the full skill and motion coverage in the sitemap, resource directory coverage, canonical URLs, `robots.txt`, `llms.txt`, prompt attribution, and `noindex` on the iframe documents. Chromium verified the toggle, search, detail preview, and return to the original filtered page.
- Root validation and all 123 Node and 19 Python tests passed. The Playbook lint and 68 tests passed. Astryx reported no failures and two existing theme-font diagnostics.
- Live deployment should set `KNACKHOUND_SITE_URL` to the public origin. Use that origin to inspect representative routes in Search Console and measure real-user Core Web Vitals. Establish a fixed set of non-branded search and answer queries, record their citation URLs, and compare those results over time. The browser checks used Chrome on this Mac. Physical devices, Safari, Firefox, and live search visibility remain unmeasured.

## Sources

- [Awesome Open GEO](https://github.com/cloudapp-dev/awesome-open-geo)
- [Google Search Central AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google Search Central JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots)
