# Benchmarks

KnackHound is judged on one question: when it tells an agent “READY, use this skill”, is it right? Two suites answer it. Both run from a checkout, and the website recomputes the open-world numbers on every build.

```bash
node bench/run.mjs --out results.json        # frozen 120-brief routing benchmark
node bench/adversarial/run.mjs --detail      # 32 open-world briefs
```

## Stratified scorecard

[`bench/scorecard`](../bench/scorecard/README.md) holds 516 briefs across 19 areas, 45 of which no catalog skill fits. Gold labels are regular expressions over skill IDs, written from the catalog before the hybrid retriever was tuned; splits come from a hash of each brief. CI runs `node bench/scorecard/run.mjs --check` on every pull request and fails if any metric drops more than one point below [`baseline.json`](../bench/scorecard/baseline.json).

| All 516 briefs | Before hybrid retrieval | After |
| :--- | ---: | ---: |
| Top-1 | 51.3% | 68.2% |
| Recall@5 | 54.8% | 87.9% |
| READY correct | 35.1% | 43.6% |
| False NO_MATCH ↓ | 28.9% | 5.5% |
| Confident wrong ↓ | 17.1% | 8.1% |
| READY precision | 64.5% | 82.6% |
| Correct abstain | 90.0% | 90.0% |

The held-out test split alone: recall@5 88.3%, confident wrong 7.6%, correct abstain 95.8%. On the frozen public briefs below, the same change moved usable kits from 54 to 53 of 80 and confident wrong from 9 to 8; on the open-world briefs it raised shortlist recall from 14/21 to 18/21 with other counts unchanged. The sealed held-out fixture below has not been re-run since the change.

## Release fixtures and candidate gating (2026-12-03)

A user review found wrong-task fallbacks (Angular and Expo skills for a Next.js Stripe brief, sales reporting for a Figma design), a requirement dropped from the copied kit, filler for a content-free brief, and a Hinglish brief that lost its "design only" and "don't change code". [`bench/scorecard/release-fixtures.json`](../bench/scorecard/release-fixtures.json) turns those into 21 zero-tolerance properties across paraphrases, English/Hinglish pairs, vague, unsupported and multi-stage briefs: the outcome, every detected constraint, no conflicting or filler candidate, a stated coverage for every partial candidate, and a handoff that starts with the verbatim brief. They run in `npm test` and CI. These fixtures were written while fixing the issues, so they guard against regressions; they are not an independent accuracy measurement.

The fixes gate every fallback candidate before ranking (platform conflicts, a different deliverable such as reporting, migration, deployment, scraping, outreach or SEO, and candidates that cover none of the named requirements), and they label each with what it covers and what it does not. Measured on the 516 briefs against the previous commit:

| All 516 briefs | Before gating | After |
| :--- | ---: | ---: |
| Items shown on briefs nothing fits ↓ | 2.7 | 1.7 |
| Returned precision, first five | 52.7% | 54.2% |
| Recall@5 | 88.2% | 87.3% |
| False NO_MATCH ↓ | 5.3% | 6.1% |
| Confident wrong, READY precision, correct abstain | 8.1%, 82.6%, 90% | unchanged |

The router is more conservative: it now shows fewer candidates where it cannot verify a fit, and on 0.9% of briefs that loses an acceptable candidate from the first five. Content-free briefs such as “Make it better.” now get one question and no candidates.

## Universal catalog and routing (2026-12-09)

The supplied sources were added, along with 1,325 verified community skills from skills.sh repositories, a reviewed ECC subset, life and work domains, domain-first routing and the labeled fallback ladder ([plan](plans/UNIVERSAL-KIT-PLAN.md)). Every figure compares commit `d11d0a2`, before any of this work, with the current commit, using the **same current labels** on both. Neither baseline file was rewritten.

| 516 stratified briefs | Before | After |
| :--- | :--- | :--- |
| Top-1 | 68.4% | 73% |
| Recall@5 | 85.4% | 89.4% |
| False NO_MATCH ↓ | 8.1% | 4.9% |
| Confident wrong ↓ | 7.8% | 7.4% |
| READY precision | 83.4% | 84.6% |
| Correct abstain | 91.1% | 91.1% |
| Returned precision (top five) | 54.3% | 53.8% |
| Items shown on briefs nothing fits ↓ | 1.9 | 2.7 |
| Top-1 writing / content / office | 40% / 70.8% / 50% | 70% / 75% / 87.5% |

| 203 everyday briefs (universal suite) | Before | After |
| :--- | :--- | :--- |
| Top-1 | 31.6% | 47.2% |
| Recall@5 | 47.2% | 70.5% |
| False NO_MATCH ↓ | 41.5% | 22.8% |
| Confident wrong ↓ | 11.8% | 7.9% |
| READY precision | 46.7% | 59% |
| Correct abstain | 100% | 100% |
| Empty card ↓ | 23.2% | 0% (6.9% if a card with only a follow-up question counts as empty) |

**Losses.** On the core suite, 31 briefs gained a correct first result and 9 lost one: 7 in engineering (2 tune, 5 test), 1 in ML and 1 in constraints. Newly ingested community skills now outrank the expected one there, for example `agent-browser` for a Safari-only blank page and `git-commit` for finishing a feature branch. On the universal suite, 37 gained and 9 lost: business 3, office 2, 3D and games 2, research 1, marketing 1. More items now appear on no-fit briefs (1.9 to 2.7), because closest matches are listed and labeled "not verified for this task" instead of hidden, and returned precision dipped by 0.5 points.

**Probe briefs** from the plan:

- Now answered with the right skills:
  - The cover letter and the legal contract summary return candidates labeled not verified (`cover-letter-generator`; the `claude-for-legal` review skills).
  - The Blender brief returns `blender-core`.
  - Meal prep is no longer READY as a software spec.
- Fixed afterwards (2026-12-10):
  - "create a pitch deck for my startup seed round" now includes `k2f-pitch-deck` in the kit. The specialist check looked only at the brief's two rarest words ("seed", "round"); it now looks at three, which includes "pitch". Everyday-brief READY precision rose from 53.8% to 59%, confident wrong fell from 8.9% to 7.9%, and no core brief changed.
  - "reduce token usage of claude code" now lists `headroom`, `prompt-caching-strategy` and `token-budget-advisor`, as candidates labeled not verified. Orchestration skills stay hidden from every other brief; only a brief that is itself about token cost sees these five (`caveman`, `caveman-compress`, `headroom`, `token-budget-advisor`, `prompt-caching-strategy`), with at most three leading the list. `caveman` itself did not rank high enough to appear for this brief.
- Still wrong:
  - "help me study for biology exam with flashcards" does not surface a flashcard skill because the catalog has none outside law: the only flashcard skill (`claude-for-legal/flashcards`) is correctly scoped to legal study. The tutoring skills (`tutor`, `socratic-tutor`) rank below the cut. This is a coverage gap.

**Other suites.**

- The adversarial bench is unchanged at 1 of 32 confidently wrong.
- The release fixtures pass 21 of 21.
- On `npm run bench`, usable kits went from 63 to 64 and correct confidence from 87 to 88, and nothing got worse.

**Catalog spot check.** A seeded random sample of 50 deliverable skills added in this work was checked by hand:

- License, content and routing: all 50 have a permissive license with evidence, a readable `SKILL.md` with name and description, and are found first by their own description.
- Deprecated stubs: 5 are `kostja94/marketing-skills` stubs whose description begins "Deprecated compatibility entry" and that point to another product. 66 such stubs existed. They are now hidden from routing; see [SOURCES](SOURCES.md).
- Domain tags: 34 are clearly right, 8 are borderline and 8 are wrong. The wrong ones include `margin-operations` tagged frontend, AWS `rds-db2` tagged security, combat design tagged UI and SEO skills tagged scraping. The tags come from title and description rules, so they affect browsing more than routing. Eight clear errors were then corrected by hand in `catalog/federated/domain-overrides.json` (the original eight were not recorded by ID, so they were re-picked from the same sample): `margin-operations`, `exchange-connectivity` and `client-review-prep` to business-finance, `rds-db2` to backend-api, `design-action-combat` and `relight-painted-surfaces` to 3d-games, and `heading-structure` and `mobile-friendly` to marketing-sales. The borderline ones were left. The other game skills from the same publisher are still spread across frontend, UI and engineering tags.

## Frozen routing benchmark

120 fictional briefs across coding, UI, graphic design, video, motion, writing, data and DevOps: 14 review prompts, 66 development prompts and 40 separately authored held-out prompts. Fixture digests are pinned in [`bench/freeze.json`](../bench/freeze.json), and individual held-out results are never printed. Method and metric definitions: [`bench/README.md`](../bench/README.md).

| Metric | Before evidence-gated READY | After |
| :--- | ---: | ---: |
| Confidently wrong READY, all 120 | 14 | **12** |
| Confidently wrong READY, held-out 40 | 5 | **3** |
| Usable kits, all 120 | 65 | 64 |
| Usable kits, held-out 40 | 11 | 10 |
| Constraint adherence, all 120 | 104 | **106** |
| First responses under 2 KiB | 118 | 118 |

The lost held-out kit came from withholding wording-only matches. It is now returned as the first candidate for the calling agent to accept or reject, rather than asserted as READY. Several “confidently wrong” cases are reasonable picks that the frozen gold did not anticipate (for example a LinkedIn post routed to a LinkedIn writing skill); `bench/README.md` documents this limit.

An earlier version of this README claimed zero confidently wrong recommendations on the held-out set. The repository’s own benchmark measured 5 of 40 at that time, so the claim was withdrawn.

## Open-world briefs

[`bench/adversarial/briefs.json`](../bench/adversarial/briefs.json) holds 32 briefs where the right answer is a specialist the router was never tuned for, or nothing at all: payments, infrastructure, ML, browser extensions, auth, testing, data and out-of-scope requests. Gold was written before any tuning and split into `tune` and `test` halves.

| Split | Version | Confident wrong | Correct READY | Shortlist recall |
| :--- | :--- | ---: | ---: | ---: |
| tune | before | 3 / 16 | 3 | 3 / 10 |
| tune | after | 0 / 16 | 4 | 7 / 10 |
| test | before | 3 / 16 | 5 | 5 / 11 |
| test | after, first blind run | 3 / 16 | 5 | 6 / 11 |
| test | after the skill-coverage fix | 1 / 16 | 5 | 7 / 11 |

The first blind test run exposed a bug (a documentation link counted as covering a named technology). It was fixed after reading test cases, so the last row is not a blind measurement. The remaining miss is a Firefox extension brief whose technology the parser does not know. Details: [`bench/adversarial/README.md`](../bench/adversarial/README.md).

## Website

Measured with Lighthouse 12 against a production build.

| Profile | Performance | Accessibility | Best practices | SEO |
| :--- | ---: | ---: | ---: | ---: |
| Desktop | 100 | 100 | 100 | 100 |
| Mobile (simulated slow 4G) | 81–88 | 100 | 100 | 100 |

Desktop LCP 0.7 s, total blocking time 10 ms, layout shift 0. On the mobile profile the remaining cost is about 430 KB of render-blocking CSS, most of it the Astryx component library shared by every page.
