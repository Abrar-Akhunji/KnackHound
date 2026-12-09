# Routing scorecard

516 stratified briefs across 18 areas (infrastructure, security, payments, ML, mobile, frontend, backend, data, engineering process, writing, content, media, office documents, automation), including 60 briefs that no catalog skill fits: 48 for stacks the catalog does not cover (Laravel, Godot, Solidity, Jenkins, Pulumi…) and 12 outside software altogether.

```bash
node bench/scorecard/run.mjs                 # print the scorecard
node bench/scorecard/run.mjs --check         # fail on a regression against baseline.json (CI)
node bench/scorecard/run.mjs --failures tune # list failing tune briefs while developing
node bench/scorecard/run.mjs --write-baseline
```

## Gold labels

Briefs are grouped. Every brief in a group shares one label: `accept` is a list of regular expressions over skill IDs, and any matching skill is a correct answer. `expect: none` means no skill fits, so READY is wrong and abstaining is right. `forbid` lists IDs that must never be returned. Before scoring, the runner checks that every `accept` pattern matches at least one routable skill; a pattern that matches nothing is a labeling error and stops the run.

Labels were written from the catalog's skill descriptions before the hybrid retriever was tuned. They were not edited to match router output afterwards.

### Label changes when the catalog grows

When newly vendored or newly verified catalog skills cover a group's topic, their IDs are added to `accept`. The test is the new skill's own description, never what the router returns. When a new skill covers a brief in an `expect: none` group, the brief moves to its own `match` group. The baseline is not rewritten for these changes.

| Date | Change | Reason |
| --- | --- | --- |
| 2026-12-09 | `kubernetes` += `engineering-ops/kubernetes-patterns`; `terraform` += `engineering-ops/terraform-patterns`; `redis` += `backend-api/redis-patterns`; `go` += `backend-api/golang-patterns`, `engineering-ops/golang-testing` | Vendored from affaan-m/ECC. Each description covers workloads, state, data structures or idiomatic code for its stack. |
| 2026-12-09 | `web-appsec` and `auth-review` += the Django, Rails, Laravel, Spring Boot and Quarkus security skills (`web-appsec` also gets Perl) | Each description covers authentication, authorization, CSRF and injection for its framework. A scope gate keeps them off briefs that do not name the framework. |
| 2026-12-09 | `ios-swift` += `swiftui-patterns`, `swift-concurrency-6-2`, `swift-protocol-di-testing`, `liquid-glass-design`; `testing` += stack testing and TDD skills | Swift, SwiftUI and per-stack testing guides. |
| 2026-12-09 | `blog-newsletter` += `careers-writing/article-writing`; `documents` += `office-productivity/nutrient-document-processing`; `short-form-social` += `marketing-sales/(content-engine\|crosspost)` | The descriptions name blog posts and newsletters, PDF processing, and multi-platform social content. |
| 2026-12-09 | `kubernetes` += wshobson Helm chart, manifest and security-policy skills; `terraform` += `claude-skills/terraform-patterns`, `wshobson/agents/terraform-module-library`; `docker` += `claude-skills/docker-development`; `ci-cd` += `dotnet/skills/authoring-github-workflows`; `hf-training` += `lora-qlora-recipes`; `react-native-expo` += `react-native-architecture`; `ios-swift` += `mobile-ios-design`; `seo` += `canonical-tag`, `xml-sitemap`; `pipelines` += `spark-optimization`, `data-quality-frameworks`; `debugging` += `debugging-strategies`; `web-motion-libs` += `cinematic-scroll-storytelling`; `remotion` += `motionsmith/motion-architect` | Auto-verified community skills from the skills.sh sitemap intake (`catalog/intake/2026-12-skills-sh.json`). Each description names the group's stack or tool and the work. AWS-only skills (for example Spark on Glue or EMR) and design-only skills were not added. |
| 2026-12-09 | universal `literature-review` += `suzheng/k2f/k2f-(thesis\|academic-paper)` | Both descriptions cover synthesizing literature into a thesis or manuscript. `k2f-grant-proposal` was not added: grant writing is not the group's topic. |
| 2026-12-09 | Moved from `uncovered-stacks` to `match` groups: Spring Boot REST API, Rails with Hotwire, Kotlin Jetpack Compose, 2D platformer in Godot, low-poly character in Blender | A vendored skill's description now names the stack and the work. Laravel with Livewire and Nuxt 3 stay uncovered: no description mentions Livewire, and the Nuxt skill targets Nuxt 4. |

## Splits

The tune or test split of a brief comes from the first byte of the SHA-256 of its text, so nobody chooses it. Thresholds are calibrated on tune. `--failures` refuses to list test briefs, so the test split stays a fair measurement.

## Metrics

The runner scores the `find_kit` card an agent receives, in reading order: selected skills, then candidates, then alternative kits.

| Metric | Meaning |
| :--- | :--- |
| Top-1 | The first returned skill is acceptable. |
| Recall@5 | An acceptable skill is among the first five returned. |
| READY correct | READY, and the kit includes an acceptable skill. |
| False NO_MATCH | NO_MATCH with no acceptable candidate, although one exists. Lower is better. |
| Confident wrong | READY without an acceptable skill, or READY on a brief nothing fits. Lower is better. |
| READY precision | Share of READY answers that are correct. |
| Correct abstain | On briefs nothing fits, the answer is not READY. |
| Constraints | No returned skill matches a `forbid` pattern. |

## Results

Before the hybrid retriever (commit `7d4409e`) and after it, all 516 briefs:

| Metric | Before | After |
| :--- | ---: | ---: |
| Top-1 | 51.3% | 68.2% |
| Recall@5 | 54.8% | 87.9% |
| READY correct | 35.1% | 43.6% |
| False NO_MATCH ↓ | 28.9% | 5.5% |
| Confident wrong ↓ | 17.1% | 8.1% |
| READY precision | 64.5% | 82.6% |
| Correct abstain | 90.0% | 90.0% |
| Constraint adherence | 100% | 100% |

The held-out test split alone after the change: top-1 63.8%, recall@5 88.3%, confident wrong 7.6%, correct abstain 95.8%.

Limits: groups share labels, so a brief whose best answer differs from its group's is scored against the group. Several "top-1 misses" are kits where a curated process skill leads and the specialist follows it. The 60 no-fit briefs are judged only on not answering READY; returning candidates for them is allowed, because the calling agent judges candidates.

## Universal suite

`universal.json` holds 203 everyday and non-developer briefs (careers, legal, finance, education, health, research, office, marketing, business, sales, 3D and games, agent efficiency, media, design, writing, translation) and 10 briefs that no skill fits. They were labeled on 9 December 2026 from catalog descriptions and the planned intake in `docs/plans/UNIVERSAL-KIT-PLAN.md`, before any routing change.

```bash
node bench/scorecard/run.mjs --suite universal                  # print the universal scorecard
node bench/scorecard/run.mjs --suite universal --check          # compare with universal-baseline.json
```

Differences from the core suite:

- A group whose accept patterns match no routable skill yet is a **coverage gap**. It is still scored, because people still send those briefs, and it is listed under the table instead of stopping the run.
- `acceptResources` lists resource ID patterns that also count as a useful answer. **Useful@5** is an acceptable skill in the first five or an acceptable resource.
- **Empty card** is the share of all briefs where the card offers no skill, candidate, alternative or resource. The target is 0%.
