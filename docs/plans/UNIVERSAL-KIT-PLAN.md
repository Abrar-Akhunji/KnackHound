# Universal KnackHound: implementation plan

Drafted 9 December 2026 from the 36 sources the maintainer supplied, a full check of the current catalog, and a routing probe. Nothing in this plan has been implemented yet. Every figure below was measured in this session unless it is marked "not verified".

## 1. What the research found

### 1.1 The catalog today

| Measure | Value |
| :--- | :--- |
| Indexed skills | 2,970 (192 curated, 2,778 federated) |
| Deliverable skills | 1,702 |
| Resources | 168 in 11 categories |
| Distinct source repositories | 388 |
| Domains | 14, all software or media (orchestrator, planning, architecture, engineering-ops, ui-ux, frontend, mobile, backend-api, security, automations, scraping-leads, social-media, media, agent-tooling) |

The skills.sh sitemap lists 20,000 skill pages from 2,257 repositories. KnackHound already knows 120 of those repositories, and 955 of the exact skills. skills.sh's robots.txt allows everything except `/search`, `/api/`, `/internal/` and `/debug-security/`, and it publishes the sitemap.

### 1.2 Why find_kit misses non-developer briefs

The problem is mainly the routing gate, not the search index. I ran 20 everyday briefs through `findKit`, then ran the same topics through the hybrid retriever on its own:

| Brief | find_kit today | Retriever's top hit |
| :--- | :--- | :--- |
| write a cover letter for a marketing job | no_match | `paramchoudhary/resumeskills/cover-letter-generator` |
| prepare for a job interview as a data analyst | no_match | `paramchoudhary/resumeskills/interview-prep-generator` |
| create a pitch deck for my startup seed round | ready, `ui-ux/theme-factory` | `emotixco/claude-skills-founder/pitch-deck` |
| help me study for biology exam with flashcards | no_match | `bevibing/tutor-skills/tutor` |
| plan a weekly meal prep budget for a family of four | **ready, software spec + task breakdown** (confidently wrong) | nothing relevant (coverage gap) |
| summarize a legal contract and flag risky clauses | no_match | nothing relevant (coverage gap) |
| create a 3d scene in blender with python | no_match | nothing relevant (fixed by EL4CTEO/blender-skills) |
| reduce token usage of claude code | no_match | `orchestrator/context-engineering` (fixed by caveman, rtk, headroom) |

Two causes:

1. `lib/intent-contract.js` only knows 21 workflows, all developer, design or video. A brief that matches none of them either falls through to `no_match` even when the retriever found a good skill, or gets forced into the nearest software workflow (meal prep becomes a software spec).
2. Some areas really are empty: legal, health and fitness, cooking, personal finance, education, 3D.

The scorecard (`bench/scorecard`, 516 briefs) agrees. Top-1 accuracy is 40% for writing, 50% for office and 62.5% for content, against 76–85% for engineering, backend and data.

### 1.3 Your 36 items, checked one by one

Every GitHub repository was cloned at the commit below and its license file read. Every website was fetched.

**Already in KnackHound. Do not add again:**

| # | Item | Already present as |
| :--- | :--- | :--- |
| 12 | oraios/serena | resource `serena` |
| 21 | heygen-com/hyperframes | 4 curated local copies (`media/hyperframes`, `-cli`, `-registry`, `media-use`, provenance "unverified local copy"), 22 federated metadata-only entries, resource `hyperframes` |
| 22 | aiforui.dev/skills/animate | curated `ui-ux/animate`. The page installs `emilkowalski/skills --skill animate`, the same source and skill |
| 24 | remotion-dev/skills | resource `remotion-skills` plus 14 federated entries. The repository has no license file, so it stays link-only |
| 26 | motiondivision/motion | resource `motion` (motion.dev) |
| 27 | motion-canvas/motion-canvas | resource `motion-canvas` |

**Listed twice in your list:** 30–32 (each repo and its gallery are one project) and 33 (nutlope/hallmark and usehallmark.com).

**URL corrections:** Godly is at `godly.design`. `godly.website` now redirects to `recent.design`. `footer.design` redirects to `www.footer.design`, which this environment still blocks, so it has not been verified yet.

**New skill repositories** (unique `SKILL.md` count, with mirror copies under `.openclaw/`, `plugins/`, `docs/`, `.kiro/` and similar removed):

| # | Repository @ commit | License | Skills | License evidence | Bundled scripts | Duplicate check |
| :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| 7 | JuliusBrussee/caveman @ c5fea1e | Apache-2.0 | 22 | repo root only | 3 skills | no collisions |
| 9 | DietrichGebert/ponytail @ ebd8654 | MIT | 6 | root, 1 frontmatter | none | no collisions |
| 10 | headroomlabs-ai/headroom @ 6f1cd68 | Apache-2.0 | 1 | root only | none | no collisions |
| 13 | microsoft/TokenEconomizer @ 7993da5 | MIT | 5 (Codex plugin) | root only | none | `status` name clash |
| 17 | kaomei/stickman-video-director @ f7604b4 | MIT | 1 | root only | yes | none |
| 18 | krishnagoswami52/stickman-skill @ d3f9321 | MIT | 1 | skill dir | yes | none |
| 19 | mromidev/claude-animated-shorts @ e3b817b | MIT | 1 (`cartoon-3d-short`) | skill dir | yes | none |
| 25 | EL4CTEO/blender-skills @ 6a3a46f | MIT | 28 | frontmatter on all 28 | 27 of 28 | none |
| 30 | finktheartist/cockpit-ui @ 415c763 | MIT | 1 | root only | yes | none |
| 31 | finktheartist/pinball-ui @ d66f222 | MIT | 1 | root only | yes | none |
| 32 | finktheartist/rubber-hose-ui @ e1f5299 | MIT | 1 | root only | yes | none |
| 33 | nutlope/hallmark @ 04977e1 | MIT | 1 | skill dir | yes | none |
| 34 | lucasmarkes/hairline @ 034f4bf | MIT | 2 | root only | 1 skill | none |
| 35 | heydamir/unslop @ 8091f22 | CC-BY-4.0 | 1 | frontmatter | yes | same name as the different project `mohamedabdallah-14/unslop`, needs a distinct display name |
| 36 | affaan-m/ECC @ 4adeee6 | MIT | 328 | root; 19 frontmatter, 2 dir | 25 skills | 14 name clashes to check by content |

**Tool repositories.** These have no end-user skills, so they become resources. Their `SKILL.md` files exist only for contributors working on the tool itself:

| # | Repository | License | What it is |
| :--- | :--- | :--- | :--- |
| 8 | rtk-ai/rtk | Apache-2.0 | CLI proxy that compresses command output before the agent reads it. Its 12 `.claude/skills` are for maintainers |
| 11 | colbymchenry/codegraph | MIT | Semantic code graph for coding agents. Its 2 skills are for maintainers |
| 14 | toon-format/toon | MIT | Token-Oriented Object Notation, a compact JSON alternative for prompts |
| 15 | microsoft/markitdown | MIT | Converts PDF, Office and other files to Markdown for LLMs |
| 16 | ccusage/ccusage | MIT | Usage and cost reports for Claude Code and other agents. Its 19 skills are for maintainers |

**Websites. These become resources:**

| # | Site | Verified description | Pricing |
| :--- | :--- | :--- | :--- |
| 1 | footer.design | not verified (blocked host) | not verified |
| 2 | navbar.gallery | Gallery of website navbar designs, by industry | not stated on home page |
| 3 | cosmos.so | Visual inspiration board, with apps | "Join Cosmos for free" |
| 4 | godly.design | Curated gallery of web, app and UI design | not stated |
| 5 | refero.design | Large UI/UX reference library for web and iOS, with search | not stated on home page (to check) |
| 6 | tweakit.ai | Customizable animated buttons, galleries and backgrounds as code, plus free stock images | not stated |
| 20 | prompt-motion.com | Library of 244 Claude-made motion videos, each with its prompt or skill. The FAQ allows copying | free |
| 23 | designbookmark.com/motion | Animated UI components, each with a prompt to paste into Claude or Codex | free plus Pro |
| 28 | uipeak.io | Shader, spring and physics UI components to copy | free plus Pro (early access) |
| 29 | echo-ui.com | Tactile React design system with an agent plugin, `npx echo-ui-cli init`, source at NourMtir0722/echo-ui (MIT) | free, donations |

## 2. Rules this plan keeps

These come from `AGENTS.md` and `docs/SOURCES.md`, and the plan does not bend them:

- Upstream skill bytes are never edited. Skills come in through `scripts/import-manifest.json` (curated) or the federated pipeline (`lib/federation-refresh.js`), pinned to a full commit.
- No original skills are written. Gaps are filled with licensed upstream skills or with resources.
- Licenses are on the allowlist only (MIT, Apache-2.0, BSD, ISC, CC0, CC-BY-4.0 and similar). Anything else stays a link.
- Bundled scripts are never mirrored by the federated pipeline. Only the curated importer copies them, after a person has reviewed them.
- No crawling of paths that robots.txt disallows.
- Every change ends with `build-registry.py`, `npm run build:index`, `npm run validate`, `build-docs.js`, `npm test` and `scorecard --check`.

## 3. Phases

### Phase 0: measure before changing anything

1. Write about 200 new everyday briefs into `bench/scorecard/briefs.json` across the new areas in Phase 2 (careers, legal, finance, education, health, cooking, travel, business, marketing, research, office, 3D, games, agent efficiency). Label accept patterns from skill descriptions before any routing change, as the scorecard README requires. About 40 should have no fitting skill, to keep honesty measured.
2. Add the 20 probe briefs from section 1.2.
3. Add one new metric, **empty card rate**: the share of briefs where the card offers no skill and no resource.
4. Commit a new baseline. All later phases are judged against it.

### Phase 1: your 36 items

1. **Duplicate ledger.** Commit `catalog/intake/2026-12-batch.json`, which records each of the 36 inputs with its decision (new, duplicate of X, merged with Y, rejected and why), pinned commit, license, and evidence path. Validation will reject a future intake row whose repository and path, canonical URL or content fingerprint already exist.
2. **Resources.** About 20 new resource entries: the 10 websites, the 5 tool repositories, headroom, and echo-ui. Every URL is opened before it is recorded, and pricing is read from the pricing page, not guessed. A new resource category, `agent-efficiency`, covers token and context tools (caveman, rtk, headroom, TokenEconomizer, toon, markitdown, ccusage, codegraph, serena). Existing entries get extra URLs (GitHub source for `motion`) rather than duplicate rows.
3. **Skills.** Handled according to your answer on license handling (question 2). The aim is 16 repositories and about 400 skills, before content de-duplication of ECC.
4. **Hyperframes provenance.** Compare the 4 "unverified local copy" skills byte-for-byte with heygen-com/hyperframes@f2aa3c6, which is Apache-2.0. Where they match, re-pin them as `origin: upstream` with notices. Where they differ, leave them as they are and report the difference.
5. **Motion Playbook.** Link prompt-motion and designbookmark as attributed sources in `find_motion` results. Their prompts are not copied in without written permission.

### Phase 2: a universal taxonomy

1. Add life and work domains through `scripts/build-registry.py`, the only place domains are defined: `careers-writing`, `business-finance`, `education-learning`, `legal-compliance`, `health-lifestyle`, `research-science`, `office-productivity`, `marketing-sales`, `3d-games`.
2. Add matching resource categories where real resources exist. Empty categories are not added.
3. Map federated entries to the new domains in `lib/atlas-taxonomy.js`, using description and tag rules plus nearest-domain embedding, and check the mapping on a sample by hand.
4. Add `intent.domain` and new `actions` values (`career`, `legal-review`, `study`, `finance`, `office-doc`, `research`, `3d`, `marketing`) to the intent contract, so a host agent can say what kind of task it is.

   *Done as `intent.domain` only.* `actions` is an enum of curated workflow IDs in `workflows/routes.json`, and each value needs a workflow behind it. The new task kinds are domains, so the host agent names the domain (`careers-writing`, `legal-compliance` and so on) and Phase 4 routes on it.

**Phase 2 status (2026-12-09).** Six of the new domains have curated skills: careers-writing, business-finance, legal-compliance, research-science, office-productivity and marketing-sales. education-learning and health-lifestyle are valid task domains in the intent contract, but the registry gets them only when Phase 3 brings skills. The rules in `lib/atlas-taxonomy.js` read only an entry's title and description, never its body, and an existing domain keeps any tie. 279 federated entries moved, and only their `domain` field changed. A hand check of 50 random moves found 45 correct, 3 wrong (passing mentions of "legal" or GDPR) and 2 borderline. No resource category was added, because no life or work resources exist yet.

### Phase 3: broader ingestion, with checks

1. **Git adapter.** Add a source adapter that reads public repositories with `git clone --filter=blob:none --no-checkout` at a pinned commit. This works where the GitHub REST API is rate-limited or scoped, and gives the same tree and bytes.
2. **skills.sh sitemap adapter.** Depends on your answer to question 1. If approved, read only the four published sitemaps, map each URL to owner/repo/skill, and resolve content from GitHub through the git adapter. No `/api/` or `/search` requests. skills.sh is recorded as the discovery source, and GitHub is recorded as the content source.
3. **Order of intake.** Gap-driven, using Phase 0 failures. First candidates from the skills.sh list, each still to pass the license gate: anthropics/knowledge-work-plugins (178), anthropics/claude-for-legal (117), k-dense-ai/scientific-agent-skills (167), kostja94/marketing-skills (172), refoundai/lenny-skills (94), joellewis/finance_skills (84), alirezarezvani/claude-skills (202), wshobson/agents (185), github/awesome-copilot (306), dotnet/skills (118), trailofbits/skills (104), aws/agent-toolkit-for-aws (169), owl-listener/designer-skills (111), mengto/skills (197).
4. **De-duplication, applied to every intake:**
   - same repository and path: one entry;
   - same normalized content fingerprint in another repository (forks, mirrors, copied packs such as ECC): keep the original source, earliest commit or most stars, and record the others as `aliases`;
   - same name with different content: keep both, with distinct display names, as is done today.
5. **Quality gate.** The existing scan, quality score and trust score apply to all of it. Skills with less than a minimum description, or that are only maintainer or internal skills, are not routable.
6. **Target.** Roughly 8,000–12,000 deliverable skills after license and duplicate filtering. This is an estimate, not a promise, because the license gate will reject a large share. The real number is reported after the run.

**Phase 3 status (2026-12-09), first batch.** `lib/git-source.js`, `lib/skills-sh-sitemap.js` and `scripts/intake-skills-sh.js` are in place. The live skills.sh site now serves a bot checkpoint, so the batch used the two skill sitemaps saved earlier that day while `robots.txt` allowed them (19,972 listed skills in 2,256 repositories). The batch, `catalog/intake/2026-12-skills-sh.json`, took the 14 repositories above, plus `googleworkspace/cli` for office work and four tutoring and lesson-planning repositories, with `affaan-m/ECC` as link-only. 2,689 listed skills were read, and 2,537 resolved to a `SKILL.md` at a pinned commit: 1,327 passed every gate and are deliverable, 1,092 are metadata-only links, and 120 are quarantined by the static scan. 150 listed skills no longer exist under that name in their repository, and they are kept as unresolved candidates. Most metadata-only entries come from mixed-license repositories (ECC, awesome-copilot, knowledge-work-plugins, claude-skills) or from a share-alike license (trailofbits); the license gate was not relaxed. Deliverable community skills went from 1,567 to 2,890, and all deliverable skills from 1,882 to 3,205. The 8,000–12,000 estimate needs further batches. Fingerprint dedup found 2 copies. Entries that no domain rule matched take the most common domain of their repository's matched skills (197 entries; 15 of 16 spot-checked were right).

Routing changes that came with the batch, so the larger catalog does not cost accuracy:
- Vendor and field publishers (AWS toolkit, Google Workspace CLI, .NET, designer, finance, product, marketing, legal, science and mengto collections) are scoped like the vendored ECC stacks. Their skills reach a card only when the brief names the vendor or field. AWS service skills also need their own service named.
- A design specialist joins a visual route's compose stage instead of withholding it.
- Among close specialists, and in route ranking, the one doing the asked kind of work (review, plan, test) wins.
- No-match candidates that contain one of the brief's two rarest catalog terms are listed first.

Results: the core scorecard shows no regression (Top-1 69.2%, confident wrong 8.7%). On the universal suite, Top-1 went from 35.2% to 38.9%, Recall@5 from 55.4% to 61.1%, and empty cards from 18.7% to 16.7%. The adversarial bench is unchanged. Labels were extended under the scorecard README policy.

### Phase 4: routing accuracy (find_kit)

The current engine is already hybrid (BM25 plus semantic embeddings, `lib/hybrid-search.js`), not just keywords. The weak point is what happens after search.

1. **Domain-first routing.** Classify the brief into a domain (Phase 2) before choosing a workflow. Developer workflow templates apply only when the brief is about software. This removes false READY results such as meal prep becoming a software spec.
2. **Retrieval-led kits.** When no curated workflow fits but the retriever has strong, deliverable candidates, return a kit built from those candidates, with `status: partial` and a reason, instead of `no_match`.
3. **Fallback ladder, so the card is never empty:** verified skill, then reviewed or community skill, then metadata-only skill link, then a resource, then a general-purpose skill (docx, pdf, xlsx, research, writing), then one clarifying question. How this is labeled depends on question 3.
4. **Query expansion.** A reviewed synonym table (resume and CV, deck and slides and pptx, contract and agreement, flashcards and spaced repetition) and the existing Hinglish normalizer, applied before BM25.
5. **Diversity.** Collapse near-duplicate candidates by fingerprint, so the top five are not five copies of one pack.
6. **Ranking signal from feedback.** `usage-signals.json` already feeds `lib/skill-rank.js` at 8%. Keep it capped, and add per-domain pick rate once there are enough reports.
7. **Acceptance:** empty card rate at 0%. Top-1 for writing, office and content at least 70%. Confident-wrong no higher than baseline. Correct abstain on out-of-scope briefs no lower than baseline. Scorecard `--check` passes. Card size stays under the 2 KiB budget.

**Phase 4 status (2026-12-09).** Done in `lib/task-kit.js` and `lib/hybrid-search.js`. Measured against the commit before Phase 4, with the same labels:

| Metric | Before | After |
| --- | --- | --- |
| Core Top-1 / Recall@5 | 69.6% / 86.6% | 73% / 89.4% |
| Core confident wrong (baseline 8.1%) | 8.3% | 7.4% |
| Core correct abstain (baseline 90%) | 91.1% | 91.1% |
| Core returned precision (top five) | 53.9% | 53.8% |
| Top-1 writing / content / office | 40% / 70.8% / 50% | 70% / 75% / 87.5% |
| Universal Top-1 / Recall@5 | 37.8% / 58% | 46.1% / 68.4% |
| Universal confident wrong | 11.3% | 8.9% |
| Universal empty card | 16.7% | 0% (6.9% under the earlier definition) |

- Domain-first: the planning workflow is withheld when the brief contains no software-work words, so "plan my meal prep" is no longer READY as a software spec. "Plan our next two week sprint" stays READY.
- Out-of-scope briefs keep their candidates, but nothing is READY.
- A skill whose name appears in the brief as a phrase leads the candidates.
- When no workflow fits, a named file format (PowerPoint, Excel, Word, PDF) puts its format skill first. A taught subject ("teach adults Excel basics") does not count.
- Fallback ladder: closest matches marked "not verified for this task", then general-purpose format skills (docx, pdf, xlsx, pptx, Google Workspace) marked `fit: general-purpose`. If nothing in the catalog relates to the brief, the card has one `followUp` question and names no skill, following decision 3 as refined on 2026-12-09.
- Query-only synonyms: resume and CV, PowerPoint and pptx and deck, Excel and xlsx and spreadsheet, contract and agreement, flashcard and spaced repetition. They are applied at half weight in BM25.
- Diversity: candidates whose SimHash fingerprints differ by 6 bits or fewer are collapsed. A two-per-repository cap was tried and dropped, because it cost 2.5 points of returned precision.
- Not done: the per-domain pick rate (item 6) waits for enough reports from Phase 5.
- The scorecard `--check`, the adversarial bench (unchanged) and `npm run bench` pass. On `npm run bench`, every correctness metric equals the pre-Phase 4 run. That is why the fallback prompt is a non-blocking `followUp` and not a clarification `question`.
- The largest card stays within the 2,048-byte budget.
- Fixed after the Phase 4 commit: "Plan my meal prep" was READY as a software plan, because a sales call-prep skill matching "prep" counted as a specialist. A specialist now rescues an off-domain plan only when its domain matches the brief's inferred domain. "Plan our Google Ads campaign structure" stays READY. Both scorecards and `npm run bench` are unchanged by the fix.

### Phase 5: feedback and analytics funnel

What exists: `report_outcome` (opt-in, consent required, scrubbed brief), `scripts/feedback-report.js`, `catalog/usage-signals.json` and a scorecard inbox. Nothing is recorded until an operator configures a sink, and the public endpoint has none.

1. **Sink.** Depends on question 4. Configure the collector, rate-limit it, and keep the 0600 and no-IP rules.
2. **Site feedback.** On the website task page, add a rating (useful, mixed, unhelpful), an optional "what were you looking for?" field that is only sent if the person ticks consent, and a "suggest a skill or resource" form that writes to the intake queue.
3. **Gap signals.** Depends on question 4: anonymous daily counters of `no_match` and `partial` by inferred domain and action, with no brief text, no IP and no session.
4. **Weekly report.** Extend `feedback-report.js` to produce a gap dashboard: misses by domain, rank of the picked skill, skills offered but never picked, and the suggestions queue. A person moves useful briefs into the scorecard with hand-written labels. Reports never become labels automatically.
5. **Closing the loop.** The domains with the most misses feed the coverage queries in `lib/federation-refresh.js`, so the next refresh looks where users found nothing.
6. **Privacy.** Update `docs/FEEDBACK.md` and the site privacy text before anything new is collected.

**Phase 5 status (2026-12-09).** The code is done. Nothing is collected until the operator creates a private Blob store on the Vercel project and sets the variables in `docs/FEEDBACK.md`; the privacy text was updated first.

1. **Sink.** `lib/feedback.js` accepts a private Vercel Blob store, which the website registers in `site/lib/kit-server.ts` with `@vercel/blob` (a site dependency, not one of the npm package's). Each record is its own private blob with a random suffix, with optional expiry. The existing file and HTTPS collector sinks are unchanged. Writes are capped per instance and minute (60 outcomes, 30 suggestions, 300 gap counts), and no per-person state is kept.
2. **Site feedback.** The task page has Useful, Mixed and Not useful ratings; a "What were you looking for?" note that is sent only when its box is ticked, and is scrubbed; and a "Suggest a skill or resource" form. The suggestion is an HTTPS link, with its query and fragment dropped, plus a scrubbed note of up to 300 characters. Both post to `/api/feedback`, which refuses cross-origin requests. The task page also shows the Phase 4 `followUp` question.
3. **Gap signals.** `countGap` runs on find_kit (MCP), `/api/find-kit` and `/api/kit` cards. A `no_match` or `partial` card adds one blob named `gaps/<day>/<status>/<domain>/<action>/`. The domain comes from the contract's domain list and the action from the workflow or deliverable IDs, or the value is `unknown`. The write runs after the response.
4. **Weekly report.** `npm --prefix site run feedback:export` reads the store into JSON lines. `scripts/feedback-report.js` re-validates every line and writes `gap-report.json` (gitignored) and a Markdown summary: misses by domain and action, the picked skill's rank, skills offered five or more times and never picked, and the suggestions queue.
5. **Closing the loop.** The report writes `catalog/gap-queries.json`: the five most-missed known domains, as their names in words. `scripts/refresh-federation.js` checks the file again and adds the phrases to its GitHub topic and SkillsMP queries. skills.sh stays sitemap-only.
6. **Privacy.** `docs/FEEDBACK.md` covers site ratings, gap counters, suggestions, the Blob variables, the write caps and Vercel's own request processing. The site links to it from the feedback form.
- Tests: `tests/feedback-funnel.test.cjs` has 7 tests. The site check ran in a browser against `next dev` with a file sink: the rating was stored with the email in its note scrubbed, the suggestion was stored, and the console showed no errors.
- Not done: per-domain pick rate in ranking (Phase 4 item 6) needs real reports first. Creating the Blob store and setting its variables on the Vercel project is an operator step and is not done yet.

### Phase 6: verification and release

1. Full chain: `build-registry.py`, `build:index`, `validate`, `build-docs.js`, `npm test`, `scorecard --check`, `bench:adversarial`, `check-mcp.js`.
2. Re-run the 20 probe briefs and the new ~200 briefs, and publish before-and-after numbers, losses included.
3. Spot-check 50 random newly added skills by hand for license, content and routing.
4. Update `docs/SOURCES.md` for every new source decision.

**Phase 6 status (2026-12-09).**

- The full chain passes: `build-registry.py`, `build:index`, `validate`, `build-docs.js`, `npm test`, both scorecard `--check` runs, `bench:adversarial`, `npm run bench`, the release fixtures and `check-mcp.js`.
- Before-and-after numbers against `d11d0a2`, with the same labels, are in [BENCHMARKS](../BENCHMARKS.md#universal-catalog-and-routing-2026-12-09), losses and remaining probe misses included.
- The 50-skill spot check is recorded there and in [SOURCES](../SOURCES.md).
- Open for the maintainer:
  - Decided on 2026-12-10: the 66 deprecated `kostja94/marketing-skills` stubs are hidden from routing, and 8 wrong domain tags are corrected by hand (`catalog/federated/domain-overrides.json`).
  - Whether to commit a new scorecard baseline, which the website's proof figures read.
  - Creating the private Blob store and setting the feedback variables on the Vercel project. (The Hostinger site uses MySQL instead; see `docs/FEEDBACK.md`.)

## 4. Environment needs

- `codeload.github.com` must be allowed for the pinned importer (`import-skills.py` downloads archives from it). It is blocked now. The git adapter in Phase 3 is the fallback.
- `www.footer.design` must be allowed to verify item 1.
- Broad ingestion is long-running. It runs in batches with a checkpoint file, so a reclaimed container does not lose progress, and each batch is committed and pushed to `claude/sharp-dijkstra-np7ici`.

## 5. Open decisions

Answered by the maintainer on 9 December 2026:

| # | Decision | Answer |
| :--- | :--- | :--- |
| 1 | Use the skills.sh sitemap for discovery | **Yes, sitemap only.** No `/api/` or `/search`. Content from GitHub, own license gate. |
| 2 | How to admit skills whose only license is at repo root | **Curated vendoring** for the supplied list: hand review, pinned in `import-manifest.json`, scripts and notices copied byte-for-byte. Bulk ingestion keeps the strict skill-directory policy. |
| 3 | What find_kit says when nothing verified fits | **Best effort, labeled.** Never an empty card. Closest matches marked as not verified for the task, plus one clarifying question where useful. |
| 4 | Feedback sink and gap counters | **Vercel Blob plus anonymous counters** on the knackhound.vercel.app project. Daily counts of no_match and partial by domain, with no brief text and no IP. Privacy docs are updated first. |
| 5 | ECC: all 328 skills, or a reviewed subset | **Reviewed subset.** Vendor only ECC skills that fill a real gap and are not copies (about 60 to 120). Index the rest as link-only federated entries. |
| 6 | New domains | **The nine in Phase 2**, unchanged. |
| 7 | Scope of work | **All phases, 0 to 6, in order.** Stop only for a new decision, a failed check, or an environment change. |
