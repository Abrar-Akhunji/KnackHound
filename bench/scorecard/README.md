# Routing scorecard

516 stratified briefs across 19 areas (infrastructure, security, payments, ML, mobile, frontend, backend, data, engineering process, writing, content, media, office documents, automation, everyday tasks), including 45 briefs that no catalog skill fits: 37 for stacks the catalog does not cover (Laravel, Jenkins, Pulumi, Paddle…) and 8 outside software altogether.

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

When newly vendored or newly verified catalog skills cover a group's topic, their IDs are added to `accept`. The test is the new skill's own description, never what the router returns. When a new skill covers a brief in an `expect: none` group, the brief moves to its own `match` group. A short, unanchored pattern that starts matching skills on other topics as the catalog grows is narrowed, again judged by each matched skill's description. The baseline is not rewritten for these changes.

| Date | Change | Reason |
| --- | --- | --- |
| 2026-12-09 | `kubernetes` += `engineering-ops/kubernetes-patterns`; `terraform` += `engineering-ops/terraform-patterns`; `redis` += `backend-api/redis-patterns`; `go` += `backend-api/golang-patterns`, `engineering-ops/golang-testing` | Vendored from affaan-m/ECC. Each description covers workloads, state, data structures or idiomatic code for its stack. |
| 2026-12-09 | `web-appsec` and `auth-review` += the Django, Rails, Laravel, Spring Boot and Quarkus security skills (`web-appsec` also gets Perl) | Each description covers authentication, authorization, CSRF and injection for its framework. A scope gate keeps them off briefs that do not name the framework. |
| 2026-12-09 | `ios-swift` += `swiftui-patterns`, `swift-concurrency-6-2`, `swift-protocol-di-testing`, `liquid-glass-design`; `testing` += stack testing and TDD skills | Swift, SwiftUI and per-stack testing guides. |
| 2026-12-09 | `blog-newsletter` += `careers-writing/article-writing`; `documents` += `office-productivity/nutrient-document-processing`; `short-form-social` += `marketing-sales/(content-engine\|crosspost)` | The descriptions name blog posts and newsletters, PDF processing, and multi-platform social content. |
| 2026-12-09 | `kubernetes` += wshobson Helm chart, manifest and security-policy skills; `terraform` += `claude-skills/terraform-patterns`, `wshobson/agents/terraform-module-library`; `docker` += `claude-skills/docker-development`; `ci-cd` += `dotnet/skills/authoring-github-workflows`; `hf-training` += `lora-qlora-recipes`; `react-native-expo` += `react-native-architecture`; `ios-swift` += `mobile-ios-design`; `seo` += `canonical-tag`, `xml-sitemap`; `pipelines` += `spark-optimization`, `data-quality-frameworks`; `debugging` += `debugging-strategies`; `web-motion-libs` += `cinematic-scroll-storytelling`; `remotion` += `motionsmith/motion-architect` | Auto-verified community skills from the skills.sh sitemap intake (`catalog/intake/2026-12-skills-sh.json`). Each description names the group's stack or tool and the work. AWS-only skills (for example Spark on Glue or EMR) and design-only skills were not added. |
| 2026-12-09 | universal `literature-review` += `suzheng/k2f/k2f-(thesis\|academic-paper)` | Both descriptions cover synthesizing literature into a thesis or manuscript. `k2f-grant-proposal` was not added: grant writing is not the group's topic. |
| 2026-12-09 | Moved from `uncovered-stacks` to `match` groups: Spring Boot REST API, Rails with Hotwire, Kotlin Jetpack Compose, 2D platformer in Godot, low-poly character in Blender | A vendored skill's description now names the stack and the work. Laravel with Livewire and Nuxt 3 stay uncovered: no description mentions Livewire, and the Nuxt skill targets Nuxt 4. |
| 2026-12-09 | Narrowed `brand` (core) to leave out brand-mention monitoring, brand protection, brand SEO, influencer collaborations and a terminal spinner; `video-edit` `resolve`/`davinci` to leave out a PR-thread resolver, an MSBuild reference resolver and the DaVinci MCP server's own release checklist; `blog-newsletter` `timonwa/writing-skills/` to leave out its API-reference, README, docs-set and codebase-research skills | These skills arrived with the skills.sh intake and matched only by substring. The `docs` group already accepts the timonwa documentation skills. |
| 2026-12-09 | Moved to `match` groups: three Stripe briefs (`stripe-server`), the PayPal brief, the Solidity NFT brief, Prometheus and Grafana (into `observability`), and the cover letter, salary negotiation, Japan trip and index funds briefs (new `everyday` area) | `stripe-integration` covers checkout, subscriptions and webhooks; `paypal-integration` covers PayPal checkout; `nft-standards` covers ERC-721 contracts; `prometheus-configuration` and `grafana-dashboards` cover the monitoring stack; `cover-letter-generator`, `salary-negotiation-prep`, `k2f-travel-planner` and `fund-vehicles` cover the rest. Stripe Connect, Paddle, Razorpay, Apple Pay, Unity player movement (the Unity skill is ECS/DOTS only), taxes, lease drafting and the wedding speech stay uncovered. |
| 2026-12-09 | `linkedin` += `kostja94/marketing-skills/linkedin-posts`, `aboudjem/humanizer-skill/humanizer`; `react-perf` += `web-quality-skills/core-web-vitals`; `ui-design` += `owl-listener/designer-skills/(visual-hierarchy\|critique-visual-hierarchy)`; `blog-newsletter` += `content-humanizer`, `humanizer`, `avoid-ai-writing`, `mohamedabdallah-14/unslop/unslop` | The descriptions cover LinkedIn post copy (the humanizer names LinkedIn posts), fixing LCP and other Core Web Vitals, UI visual hierarchy (both self-describe as ui-design), and rewriting prose that reads as AI-generated, which the group already accepts through `ai-writing-humanizer` and `anti-ai-slop`. |
| 2026-12-09 | `emptyCard` (`run.mjs`) no longer counts a card that asks a question or a follow-up question as empty | When nothing in the catalog relates to a brief, the card names no unrelated skill and asks one follow-up question instead. Under the old definition the current router scores 6.9% empty cards on the universal suite, and 0% under the new one. No label changed. |
| 2026-12-09 | Universal suite: narrowed `legal`, `nda`, `compliance`, `finance`, `budget`, `financial`, `study`, `quiz`, `flashcard`, `teach`, `recipe`, `scientific`, `ads`, `marketing`, `business`, `product`, `sprint-plan`, `lead-`, `game`, `writing` and `content-` to the skills whose descriptions cover each group's topic | Substring matches had started to credit unrelated skills: `nda` matched "standards" and "foundation", `recipe` matched Google Workspace CLI recipes, `ads` matched "spreadsheet", `finance` matched freight and manufacturing skills, `game` matched every Blender tool. Re-scored at the baseline commit `d11d0a2` with the corrected labels: top-1 31.6%, recall@5 47.2%, empty card 23.2%, against the recorded 30.6%, 46.6% and 23.2%, so the baseline stays. `meal-fitness` is now an honest coverage gap. |
| 2026-12-09 | Universal suite: added the description-verified skills found while narrowing: personal debt, savings, emergency fund and lending skills; CFO, SaaS metrics, cash-flow and QuickBooks/Xero P&L skills; idea-validation, competitor and fundraising skills; PM user-story, retro, prioritization and PRD skills | Each description names the group's work. |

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

Limits: groups share labels, so a brief whose best answer differs from its group's is scored against the group. Several "top-1 misses" are kits where a curated process skill leads and the specialist follows it. The 45 no-fit briefs are judged only on not answering READY; returning candidates for them is allowed, because the calling agent judges candidates.

## Universal suite

`universal.json` holds 203 everyday and non-developer briefs (careers, legal, finance, education, health, research, office, marketing, business, sales, 3D and games, agent efficiency, media, design, writing, translation) and 10 briefs that no skill fits. They were labeled on 9 December 2026 from catalog descriptions and the planned intake in `docs/plans/UNIVERSAL-KIT-PLAN.md`, before any routing change.

```bash
node bench/scorecard/run.mjs --suite universal                  # print the universal scorecard
node bench/scorecard/run.mjs --suite universal --check          # compare with universal-baseline.json
```

Differences from the core suite:

- A group whose accept patterns match no routable skill yet is a **coverage gap**. It is still scored, because people still send those briefs, and it is listed under the table instead of stopping the run.
- `acceptResources` lists resource ID patterns that also count as a useful answer. **Useful@5** is an acceptable skill in the first five or an acceptable resource.
- **Empty card** is the share of all briefs where the card offers no skill, candidate, alternative or resource, and asks no question. A card whose only content is a follow-up question (`followUp`, set when no catalog skill relates to the brief) is not empty; that was the maintainer's decision for unrelated briefs. Since 2026-12-09 the metric counts that question; before, it did not. Under the earlier definition the current router scores 6.9% (14 of 203 briefs). The target is 0%.
