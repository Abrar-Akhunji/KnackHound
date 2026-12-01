# Benchmarks

KnackHound is judged on one question: when it tells an agent “READY, use this skill”, is it right? Two suites answer it. Both run from a checkout, and the website recomputes the open-world numbers on every build.

```bash
node bench/run.mjs --out results.json        # frozen 120-brief routing benchmark
node bench/adversarial/run.mjs --detail      # 32 open-world briefs
```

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
