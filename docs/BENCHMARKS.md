# Benchmarks

KnackHound is judged on one question: when it tells an agent “READY, use this skill”, is it right? Two suites answer it. Both run from a checkout, and the website recomputes the open-world numbers on every build.

```bash
node bench/run.mjs --out results.json        # frozen 120-brief routing benchmark
node bench/adversarial/run.mjs --detail      # 32 open-world briefs
```

## Stratified scorecard

[`bench/scorecard`](../bench/scorecard/README.md) holds 516 briefs across 18 areas, 60 of which no catalog skill fits. Gold labels are regular expressions over skill IDs, written from the catalog before the hybrid retriever was tuned; splits come from a hash of each brief. CI runs `node bench/scorecard/run.mjs --check` on every pull request and fails if any metric drops more than one point below [`baseline.json`](../bench/scorecard/baseline.json).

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
