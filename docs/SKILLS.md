# Skill Catalog

Generated from `registry/skills.json` (catalog date 2026-11-17). See [release checks](RELEASING.md) to regenerate.

377 records across 21 domains. 324 are eligible for delivery. A star (★) marks a featured entry.

| Domain | Skills | Featured |
| :--- | ---: | ---: |
| [Agent Orchestration & Governance](#orchestrator) `orchestrator` | 25 | 7 |
| [Planning, Specs & Requirements](#planning) `planning` | 22 | 5 |
| [Architecture & Knowledge Modeling](#architecture) `architecture` | 6 | 5 |
| [Engineering Operations & Code Quality](#engineering-ops) `engineering-ops` | 76 | 7 |
| [UI/UX, Design Systems & Motion](#ui-ux) `ui-ux` | 38 | 10 |
| [Frontend Engineering](#frontend) `frontend` | 18 | 6 |
| [Mobile Engineering](#mobile) `mobile` | 13 | 2 |
| [Backend, APIs & Data](#backend-api) `backend-api` | 38 | 3 |
| [Security & Reverse Engineering](#security-bug-bounty) `security-bug-bounty` | 12 | 3 |
| [Browser Agents & Automations](#automations) `automations` | 6 | 5 |
| [Scraping & Lead Generation](#scraping-leads) `scraping-leads` | 2 | 2 |
| [Writing & Social Publishing](#social-media) `social-media` | 11 | 4 |
| [Video, Motion & Generative Media](#media) `media` | 19 | 4 |
| [Agent Tooling & Configuration](#agent-tooling) `agent-tooling` | 22 | 6 |
| [Careers & Writing](#careers-writing) `careers-writing` | 1 | 1 |
| [Business, Operations & Finance](#business-finance) `business-finance` | 15 | 1 |
| [Legal & Compliance](#legal-compliance) `legal-compliance` | 5 | 1 |
| [Research & Science](#research-science) `research-science` | 7 | 1 |
| [Office & Productivity](#office-productivity) `office-productivity` | 4 | 1 |
| [Marketing & Sales](#marketing-sales) `marketing-sales` | 6 | 1 |
| [3D, Games & Real-Time](#3d-games) `3d-games` | 31 | 2 |

<a id="orchestrator"></a>

## Agent Orchestration & Governance

`skills/orchestrator` — Routing, grilling, multi-agent coordination, context control, and reliability invariants.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **find-skills** | `skills/orchestrator/find-skills` | MIT | Helps users discover and install agent skills when they ask questions like "how do I do X", "find a skill for X", "is there a skill that can...", or express interest in extending capabilities. This skill should be used … |
| ★ **gravitas** | `skills/orchestrator/gravitas` | MIT | Use for software implementation, debugging, refactoring, review, migration, and other repository-changing engineering work where correctness must be verified. Enforces scoped reconnaissance, adaptive planning, evidence-… |
| ★ **grill-me** | `skills/orchestrator/grill-me` | MIT | A relentless interview to sharpen a plan or design. |
| ★ **grilling** | `skills/orchestrator/grilling` | unverified (metadata only) | Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases. |
| ★ **master-router** | `skills/orchestrator/master-router` | unverified (metadata only) | Route a developer's task to KnackHound workflows, skills, resources, and verification steps. Use when starting a build, planning a change, reviewing work, or preparing a release with KnackHound. |
| ★ **model-council** | `skills/orchestrator/model-council` | CC0-1.0 | The user invoked Model Council. Run their query independently across several frontier models in parallel, then synthesize one model-forward answer organized around where the models agree, disagree, and diverge. The synt… |
| ★ **swarm** | `skills/orchestrator/swarm` | unverified (metadata only) | (Preview & Quota Heavy) Run a swarm: several agents working in parallel on one task, each in its own conversation, collaborating through a shared message board. Use when the work splits into pieces that can be done at t… |
| **caveman** | `skills/orchestrator/caveman` | Apache-2.0 | Terse caveman voice: answer first, fluff gone, every technical fact kept. Use for /caveman, "caveman mode", "talk like caveman", "be brief", "less tokens". Stays on until "stop caveman" or "normal mode". |
| **caveman-compress** | `skills/orchestrator/caveman-compress` | Apache-2.0 | Compress a memory file such as CLAUDE.md or a todo list into caveman format to save input tokens, keeping a readable backup. Sends the file's text to the configured model provider. Trigger: /caveman-compress. |
| **caveman-stats** | `skills/orchestrator/caveman-stats` | Apache-2.0 | Show recorded output and cache-read token usage and mode attribution for the current Claude Code session, or locate the host's native usage report. Trigger: /caveman-stats. |
| **context-engineering** | `skills/orchestrator/context-engineering` | MIT | Optimizes agent context setup. Use when starting a new session, when agent output quality degrades, when switching between tasks, or when you need to configure rules files and context for a project. |
| **cost-aware-llm-pipeline** | `skills/orchestrator/cost-aware-llm-pipeline` | MIT | Cost optimization patterns for LLM API usage — model routing by task complexity, budget tracking, retry logic, and prompt caching. Use when LLM spend needs to come down, or when routing tasks across model tiers and budg… |
| **council** | `skills/orchestrator/council` | MIT | Convene a four-voice council for ambiguous decisions, tradeoffs, and go/no-go calls. Use when multiple valid paths exist and you need structured disagreement before choosing. |
| **dispatching-parallel-agents** | `skills/orchestrator/dispatching-parallel-agents` | MIT | Use when facing 2+ independent tasks that can be worked on without shared state or sequential dependencies |
| **headroom** | `skills/orchestrator/headroom` | Apache-2.0 | Use when a Python or TypeScript app sends large tool outputs, logs, JSON, search results or long chat history to an LLM and the task is to cut input tokens, reduce token cost, fit a context window, or trim tool results … |
| **megacave** | `skills/orchestrator/megacave` | Apache-2.0 | Caveman in Classical Chinese: 文言文 register, far fewer characters, technical terms verbatim. Invoke only with /megacave or /caveman wenyan. Stays on until "stop caveman" or "normal mode". |
| **prompt-caching-strategy** | `skills/orchestrator/prompt-caching-strategy` | MIT | Optimize LLM prompt caching hit rate to reduce API costs and improve latency. Analyzes prompt structure, identifies cacheable vs non-cacheable content, and recommends restructuring to maximize cache reuse. TRIGGER when:… |
| **prompt-engineering-patterns** | `skills/orchestrator/prompt-engineering-patterns` | unverified (metadata only) | This skill should be used when the user asks to "optimize a prompt", "improve prompt performance", "design a prompt template", "write better prompts", "debug prompt issues", "use chain-of-thought", "structured prompting… |
| **recursive-decision-ledger** | `skills/orchestrator/recursive-decision-ledger` | MIT | Run repeated rollouts ("Prime Gauss" style recursive prompting) while keeping an append-only decision ledger of trials, marks, coherence checks, and promotion gates, so recursive confidence never auto-approves live trad… |
| **santa-method** | `skills/orchestrator/santa-method` | MIT | Multi-agent adversarial verification: two independent reviewers with the same rubric must both pass before output ships, with a fix-and-re-review convergence loop and human escalation cap. Use when gating publishing, pr… |
| **subagent-driven-development** | `skills/orchestrator/subagent-driven-development` | MIT | Use when executing implementation plans with independent tasks in the current session |
| **swarm_monitor** | `skills/orchestrator/swarm-monitor` | unverified (metadata only) | ONLY for the native-swarm worker whose brief says it is the monitor. On a timer, it checks whether the whole swarm has stalled and calls on the one member who can unstick it. Coordinators and other workers: do not load … |
| **token-budget-advisor** | `skills/orchestrator/token-budget-advisor` | MIT | Offer a choice of response depth (25%/50%/75%/100%) with token estimates before answering, then answer at that level. Use when the user asks to control response length or token budget, such as 'token budget', 'short ver… |
| **ultracave** | `skills/orchestrator/ultracave` | Apache-2.0 | Caveman at maximum compression: fragments, one word when one word is enough, each fact once. Invoke only with /ultracave or /caveman ultra. Stays on until "stop caveman" or "normal mode". |
| **using-agent-skills** | `skills/orchestrator/using-agent-skills` | MIT | Discovers and invokes agent skills. Use when starting a session, or when you need to decide which skill or workflow applies to the piece of work at hand. This is the meta-skill that governs how all other skills are disc… |

<a id="planning"></a>

## Planning, Specs & Requirements

`skills/planning` — Turning intent into PRDs, specs, tickets, implementation plans, and approved scope.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **brainstorming** | `skills/planning/brainstorming` | MIT | You MUST use this before any creative work - creating features, building components, adding functionality, modifying behavior, or planning anything new, in software or out of it (a talk, a business, a renovation). |
| ★ **planning-and-task-breakdown** | `skills/planning/planning-and-task-breakdown` | MIT | Breaks work into ordered tasks. Use when you have a spec or clear requirements and need to break work into implementable tasks. Use when a task feels too large to start, when you need to estimate scope, or when parallel… |
| ★ **to-spec** | `skills/planning/to-spec` | MIT | Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed. |
| ★ **vibe-planning-6docs** | `skills/planning/vibe-planning-6docs` | unknown (metadata only) | Turn an app idea into six connected planning documents before an AI coding agent builds it. Use when starting a new app, scoping version one, writing a PRD/TRD, mapping app flow, defining UI/UX or backend schema, or pro… |
| ★ **writing-plans** | `skills/planning/writing-plans` | MIT | Use when you have a spec or requirements for a multi-step task, before touching code |
| **autopilot** | `skills/planning/autopilot` | unverified (metadata only) | Keep a PR merge-ready by triaging comments, resolving clear conflicts, and fixing CI in a loop. |
| **constraint-driven-development** | `skills/planning/constraint-driven-development` | MIT | Establishes a project's quality bar as a written contract and stops agents quietly lowering it. Interviews the user on which dimensions matter, supplies sane default thresholds when they have no number in mind, records … |
| **executing-plans** | `skills/planning/executing-plans` | MIT | Use when executing an implementation plan in the current session as the implementer yourself — your human partner chose inline execution, or no subagent tool is available |
| **goal** | `skills/planning/goal` | unverified (metadata only) | Set a goal that Codex will pursue to completion. |
| **greenfield-project-scaffolding** | `skills/planning/greenfield-project-scaffolding` | Apache-2.0 | Use only when all three gates already hold. (1) This same user turn explicitly says to start, implement, build, scaffold, or go ahead with a new project now; prior answers, planning, decisions, and reminders never autho… |
| **idea-refine** | `skills/planning/idea-refine` | MIT | Refines raw ideas into sharp, actionable concepts through structured divergent and convergent thinking. Use when an idea is still vague, when you need to stress-test assumptions before committing to a plan, or when you … |
| **interview-me** | `skills/planning/interview-me` | MIT | Extracts what the user actually wants instead of what they think they should want. Achieves this through one-question-at-a-time interview until ~95% confidence about the underlying intent. Use when an ask is underspecif… |
| **plan** | `skills/planning/meta-plan` | Apache-2.0 | On an explicit planning request, always call `read_skill` for this skill before answering. Research first, then return one concise inline plan; do not create a plan file unless the user explicitly asks or a governing wo… |
| **prototype** | `skills/planning/prototype` | MIT | Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, or explore what a UI should look like. |
| **requirements-clarification** | `skills/planning/requirements-clarification` | Apache-2.0 | Clarify a material user-owned product decision before substantive implementation commitments. Use only when request and named/governing evidence still leave a choice that would materially change scope, platform support,… |
| **research** | `skills/planning/research` | MIT | Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to … |
| **retro** | `skills/planning/retro` | MIT | Conduct a retrospective on a coding session. |
| **spec-driven-development** | `skills/planning/spec-driven-development` | MIT | Creates specs before coding. Use when starting a new project, feature, or significant change and no specification exists yet. Use when drafting a PRD or requirements document with objectives and scope, or when requireme… |
| **to-tickets** | `skills/planning/to-tickets` | MIT | Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each declaring its blocking edges, published to the configured tracker (edges as text in one file per ticket locally, or native blocki… |
| **triage** | `skills/planning/triage` | MIT | Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs. |
| **wait-what** | `skills/planning/wait-what` | MIT | Stop. That last message did not land: re-pitch it. |
| **wayfinder** | `skills/planning/wayfinder` | MIT | Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on your issue tracker, and resolve them one at a time until the way to the destination is clear. |

<a id="architecture"></a>

## Architecture & Knowledge Modeling

`skills/architecture` — Codebase design, domain modeling, ADRs, dependency boundaries, and knowledge graphs.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **codebase-design** | `skills/architecture/codebase-design` | MIT | Shared vocabulary for designing deep modules. Use when the user wants to design or improve a module's interface, find deepening opportunities, decide where a seam goes, make code more testable or AI-navigable, or when a… |
| ★ **documentation-and-adrs** | `skills/architecture/documentation-and-adrs` | MIT | Records decisions and documentation, and detects when documentation has drifted from the code it describes. Use when you need to document an architecture decision (ADR) or the reasoning behind a design choice, when chan… |
| ★ **domain-modeling** | `skills/architecture/domain-modeling` | MIT | Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a GLOSSARY.md, or recording or editing an ADR. |
| ★ **graphify** | `skills/architecture/graphify` | unverified (metadata only) | any input (code, docs, papers, images, videos) to knowledge graph. Use when user asks any question about a codebase, documents, or project content - especially if graphify-out/ exists, treat the question as a /graphify … |
| ★ **improve-codebase-architecture** | `skills/architecture/improve-codebase-architecture` | MIT | Scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through whichever one you pick. |
| **api-and-interface-design** | `skills/architecture/api-and-interface-design` | MIT | Guides stable API and interface design. Use when designing APIs, module boundaries, or any public interface. Use when creating REST or GraphQL endpoints, defining type contracts between modules, or establishing boundari… |

<a id="engineering-ops"></a>

## Engineering Operations & Code Quality

`skills/engineering-ops` — TDD, debugging, review, verification, migrations, performance, and dead-code cleanup.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **code-review** | `skills/engineering-ops/code-review` | MIT | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes: Standards (does the code follow this repo's documented coding standards?) and Spec (does the code match what the originating is… |
| ★ **code-review-and-quality** | `skills/engineering-ops/code-review-and-quality` | MIT | Conducts multi-axis code review. Use before merging any change. Use when reviewing code written by yourself, another agent, or a human. Use when you need to assess code quality across multiple dimensions before it enter… |
| ★ **code-simplification** | `skills/engineering-ops/code-simplification` | MIT | Simplifies code for clarity. Use when refactoring code for clarity without changing behavior. Use when code works but is harder to read, maintain, or extend than it should be. Use when reviewing code that has accumulate… |
| ★ **karpathy-guidelines** | `skills/engineering-ops/karpathy-guidelines` | MIT | Behavioral guidelines to reduce common LLM coding mistakes. Use when writing, reviewing, or refactoring code to avoid overcomplication, make surgical changes, surface assumptions, and define verifiable success criteria. |
| ★ **systematic-debugging** | `skills/engineering-ops/systematic-debugging` | MIT | Use when encountering any bug, test failure, or unexpected behavior, before proposing fixes |
| ★ **tdd** | `skills/engineering-ops/tdd` | unverified (metadata only) | Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests. |
| ★ **verification-before-completion** | `skills/engineering-ops/verification-before-completion` | MIT | Use when about to claim work is complete, fixed, or passing, before committing or creating PRs - requires running verification commands and confirming output before making any success claims; evidence before assertions … |
| **code-review (Anthropic)** | `skills/engineering-ops/anthropic-code-review` | CC0-1.0 | Review the current diff, or a PR number/branch/path target, for correctness bugs (plus reuse/simplification/efficiency cleanups where the model's recipe covers them) at the effort level given first, before any target (l… |
| **debug** | `skills/engineering-ops/anthropic-debug` | CC0-1.0 | Enable debug logging for this session and help diagnose issues |
| **simplify** | `skills/engineering-ops/anthropic-simplify` | CC0-1.0 | Review the changed code for reuse, simplification, efficiency, and altitude cleanups, then apply the fixes. Quality only — it does not hunt for bugs; use /code-review for that. |
| **verify** | `skills/engineering-ops/anthropic-verify` | CC0-1.0 | Verify that a code change actually does what it's supposed to by exercising it end-to-end and observing behavior — drive the affected flow, not just tests or typecheck. Run before committing nontrivial changes; bootstra… |
| **caveman-commit** | `skills/engineering-ops/caveman-commit` | Apache-2.0 | Write a Conventional Commits message compressed to intent only. Use for "write a commit", "commit message", /commit or /caveman-commit. |
| **caveman-explore** | `skills/engineering-ops/caveman-explore` | Apache-2.0 | Read-only repository explorer for cold-start orientation, broad cross-file localization, or when a direct search failed. Skip it when the exact file or symbol is already named. Returns path:line citations only; its read… |
| **caveman-review** | `skills/engineering-ops/caveman-review` | Apache-2.0 | Compressed code review - one line per finding with location, problem and fix. Use for /caveman-review, "review this PR", or "review the diff". |
| **cisco-ios-patterns** | `skills/engineering-ops/cisco-ios-patterns` | MIT | Cisco IOS and IOS-XE review patterns for show commands, config hierarchy, wildcard masks, ACL placement, interface hygiene, and safe change-window verification. Use when reading, writing, or reviewing Cisco IOS / IOS-XE… |
| **cpp-testing** | `skills/engineering-ops/cpp-testing` | MIT | Use only when writing/updating/fixing C++ tests, configuring GoogleTest/CTest, diagnosing failing or flaky tests, or adding coverage/sanitizers. |
| **csharp-testing** | `skills/engineering-ops/csharp-testing` | MIT | C# and .NET testing patterns with xUnit, FluentAssertions, mocking, integration tests, and test organization best practices. Use when writing or reviewing xUnit tests, mocks, or integration tests in a C# / .NET project. |
| **debugging-and-error-recovery** | `skills/engineering-ops/debugging-and-error-recovery` | MIT | Guides systematic root-cause debugging. Use when tests fail, builds break, something that worked yesterday broke, behavior doesn't match expectations, or you encounter any unexpected error. Use when you need to figure o… |
| **deprecation-and-migration** | `skills/engineering-ops/deprecation-and-migration` | MIT | Manages deprecation and migration. Use when removing old systems, APIs, or features. Use when migrating users from one implementation to another. Use when migrating a database schema in production, such as renaming or d… |
| **diagnosing-bugs** | `skills/engineering-ops/diagnosing-bugs` | MIT | Diagnosis loop for hard bugs and performance regressions. Use when the user says "diagnose"/"debug this", or reports something broken/throwing/failing/slow. |
| **django-verification** | `skills/engineering-ops/django-verification` | MIT | Run the full Django verification loop — environment check, mypy/ruff/black linting, migration safety, pytest with coverage targets, pip-audit and bandit security scans, settings and logging review, and diff review — pro… |
| **doubt-driven-development** | `skills/engineering-ops/doubt-driven-development` | MIT | Subjects every non-trivial decision to a fresh-context adversarial review before it stands. Use when you want every assumption cross-examined before proceeding, when stress-testing a plan for hidden failure modes, when … |
| **durable-test-collateral** | `skills/engineering-ops/durable-test-collateral` | Apache-2.0 | Load the body before the first implementation edit for a bug fix or behavior change, or when the user or governing specification makes reusable tests a deliverable. It keeps the smallest focused test with the delivered … |
| **finishing-a-development-branch** | `skills/engineering-ops/finishing-a-development-branch` | MIT | Use when implementation is complete, all tests pass, and you need to decide how to integrate the work |
| **fsharp-testing** | `skills/engineering-ops/fsharp-testing` | MIT | F# testing patterns with xUnit, FsUnit, Unquote, FsCheck property-based testing, integration tests, and test organization best practices. Use when writing F# tests with xUnit, FsUnit, Unquote, or FsCheck. |
| **git-guardrails-claude-code** | `skills/engineering-ops/git-guardrails` | MIT | Set up Claude Code hooks to block dangerous git commands (push, reset --hard, clean, branch -D, etc.) before they execute. Use when user wants to prevent destructive git operations, add git safety hooks, or block git pu… |
| **git-workflow-and-versioning** | `skills/engineering-ops/git-workflow-and-versioning` | MIT | Structures git workflow practices. Use when making any code change. Use when committing, branching, resolving conflicts, splitting uncommitted work in a messy working tree into clean atomic commits, opening or reviewing… |
| **golang-testing** | `skills/engineering-ops/golang-testing` | MIT | Go testing patterns including table-driven tests, subtests, benchmarks, fuzzing, and test coverage. Follows TDD methodology with idiomatic Go practices. Use when writing Go tests — table-driven cases, subtests, benchmar… |
| **homelab-network-readiness** | `skills/engineering-ops/homelab-network-readiness` | MIT | Readiness checklist for homelab VLAN segmentation, local DNS filtering (Pi-hole, AdGuard Home), and WireGuard-style remote access. Use when planning or reviewing home network changes — splitting a flat network into trus… |
| **homelab-network-setup** | `skills/engineering-ops/homelab-network-setup` | MIT | Practical home and homelab network planning for gateways, switches, access points, IP ranges, DHCP reservations, DNS, cabling, and common beginner mistakes. Use when planning or fixing a home or homelab network — gatewa… |
| **homelab-pihole-dns** | `skills/engineering-ops/homelab-pihole-dns` | MIT | Pi-hole installation, blocklist management, DNS-over-HTTPS setup, DHCP integration, local DNS records, and troubleshooting broken DNS resolution on a home network. Use when the task explicitly involves Pi-hole — install… |
| **homelab-vlan-segmentation** | `skills/engineering-ops/homelab-vlan-segmentation` | MIT | Segmenting home networks into VLANs for IoT, guest, trusted, and server traffic using UniFi, pfSense/OPNsense, and MikroTik — including switch trunk config, firewall rules, and wireless SSID mapping. Use when splitting … |
| **homelab-wireguard-vpn** | `skills/engineering-ops/homelab-wireguard-vpn` | MIT | WireGuard VPN server setup, peer configuration, key generation, split tunneling vs full tunnel routing, and remote access to a home network from mobile and laptop clients. Use when setting up WireGuard for remote access… |
| **implement** | `skills/engineering-ops/implement` | MIT | Implement a piece of work based on a spec or set of tickets. |
| **implement-spec** | `skills/engineering-ops/implement-spec` | MIT | Implement the result of /to-spec and /to-tickets in code. |
| **incremental-implementation** | `skills/engineering-ops/incremental-implementation` | MIT | Delivers changes incrementally in thin, verifiable slices. Use when implementing any feature or change that touches more than one file, or when picking up the next task from a plan. Use when rolling a change out behind … |
| **investigate-first** | `skills/engineering-ops/investigate-first` | Apache-2.0 | Diagnose ambiguous failures before editing. Use for unknown causes, intermittent behavior, performance regressions, or investigations needing evidence-ranked hypotheses. |
| **kotlin-testing** | `skills/engineering-ops/kotlin-testing` | MIT | Kotlin testing patterns with Kotest, MockK, coroutine testing, property-based testing, and Kover coverage. Follows TDD methodology with idiomatic Kotlin practices. Use when writing Kotlin tests with Kotest or MockK, or … |
| **kubernetes-patterns** | `skills/engineering-ops/kubernetes-patterns` | MIT | Kubernetes workload patterns, resource management, RBAC, probes, autoscaling, ConfigMap/Secret handling, and kubectl debugging for production-grade deployments. Use when writing or reviewing Kubernetes manifests, or deb… |
| **laravel-tdd** | `skills/engineering-ops/laravel-tdd` | MIT | Laravel testing strategies with PHPUnit, Pest, model factories, HTTP tests, Sanctum authentication testing, mocking, and coverage. Use when writing Laravel tests with PHPUnit or Pest, or driving a Laravel feature test-f… |
| **laravel-verification** | `skills/engineering-ops/laravel-verification` | MIT | Verification loop for Laravel projects: env checks, linting, static analysis, tests with coverage, security scans, and deployment readiness. Use when verifying a Laravel project before merge or deploy — lint, static ana… |
| **lean-build** | `skills/engineering-ops/lean-build` | Apache-2.0 | Build feature work with high overbuilding risk. Use for new behavior, product slices, or integrations where repository reuse, strict scope, and an explicit stop condition matter. |
| **memory-leak-debugging** | `skills/engineering-ops/memory-leak-debugging` | CC0-1.0 | Diagnoses and resolves memory leaks in JavaScript/Node.js applications. Use when a user reports high memory usage, OOM errors, or wants to capture, compare, or inspect heap snapshots with Chrome DevTools MCP memory tool… |
| **migration** | `skills/engineering-ops/migration` | Apache-2.0 | Implement reversible compatibility-safe transitions. Use for schema, data, API, protocol, configuration, or dependency migrations requiring rollback and preservation proof. |
| **netmiko-ssh-automation** | `skills/engineering-ops/netmiko-ssh-automation` | MIT | Safe Python Netmiko patterns for read-only collection, bounded batch SSH, TextFSM parsing, guarded config changes, timeouts, and network automation error handling. Use when automating network device access with Python N… |
| **network-bgp-diagnostics** | `skills/engineering-ops/network-bgp-diagnostics` | MIT | Diagnostics-only BGP troubleshooting patterns for neighbor state, route exchange, prefix policy, AS path inspection, and safe evidence collection. Use when a BGP neighbor is down, routes are missing, or prefix policy an… |
| **network-config-validation** | `skills/engineering-ops/network-config-validation` | MIT | Pre-deployment checks for router and switch configuration, including dangerous commands, duplicate addresses, subnet overlaps, stale references, management-plane risk, and IOS-style security hygiene. Use when reviewing … |
| **network-interface-health** | `skills/engineering-ops/network-interface-health` | MIT | Diagnose interface errors, drops, CRCs, duplex mismatches, flapping, speed negotiation issues, and counter trends on routers, switches, and Linux hosts. Use when an interface shows errors, drops, CRCs, flapping, or a du… |
| **observability-and-instrumentation** | `skills/engineering-ops/observability-and-instrumentation` | MIT | Instruments code so production behavior is visible and diagnosable. Use when adding logging, metrics, tracing, or alerting. Use when shipping any feature that runs in production and you need evidence it works. Use when … |
| **performance-optimization** | `skills/engineering-ops/performance-optimization` | MIT | Optimizes application performance across frontend, backend, queries, and databases. Use when performance requirements exist, when you suspect performance regressions, when Core Web Vitals or load times need improvement,… |
| **ponytail** | `skills/engineering-ops/ponytail` | MIT | Lazy senior dev mode: the smallest change that fully solves the task, and a reply a busy human understands in one read. Use on any coding task (writing, fixing, refactoring, reviewing, choosing dependencies) and when th… |
| **ponytail-audit** | `skills/engineering-ops/ponytail-audit` | MIT | Quality audit of a whole repo: bugs, security holes, what breaks under real load, risky code without tests, slow paths, and what to delete, merge or split. Ranked, each finding explained in plain English. One-shot repor… |
| **ponytail-debt** | `skills/engineering-ops/ponytail-debt` | MIT | List every `shortcut:` comment (and older `ponytail:` ones) as a debt ledger. One-shot report, changes nothing. Use for "ponytail debt", "what did ponytail defer", "list the shortcuts", /ponytail-debt. |
| **ponytail-review** | `skills/engineering-ops/ponytail-review` | MIT | Quality review of a change: is the logic right, is it safe, does it hold under real load, is risky code tested, is it fast enough, and is every line needed. Reads the connected code, not only the diff. Each finding is e… |
| **pr** | `skills/engineering-ops/pr` | MIT | Use when writing a PR body. |
| **python-testing** | `skills/engineering-ops/python-testing` | MIT | Python testing strategies using pytest, TDD methodology, fixtures, mocking, parametrization, and coverage requirements. Use when writing pytest tests — fixtures, mocks, parametrization, or coverage. |
| **quarkus-tdd** | `skills/engineering-ops/quarkus-tdd` | MIT | Test-driven development for Quarkus 3.x LTS using JUnit 5, Mockito, REST Assured, Camel testing, and JaCoCo. Use when adding features, fixing bugs, or refactoring event-driven services. |
| **quarkus-verification** | `skills/engineering-ops/quarkus-verification` | MIT | Verification loop for Quarkus projects: build, static analysis (Checkstyle, PMD, SpotBugs), tests with JaCoCo coverage, OWASP dependency and container security scans, GraalVM native compilation, health checks, and confi… |
| **receiving-code-review** | `skills/engineering-ops/receiving-code-review` | MIT | Use when receiving code review feedback, before implementing suggestions, especially if feedback seems unclear or technically questionable - requires technical rigor and verification, not performative agreement or blind… |
| **requesting-code-review** | `skills/engineering-ops/requesting-code-review` | MIT | Use when completing tasks, implementing major features, or before merging to verify work meets requirements |
| **review** | `skills/engineering-ops/review` | unverified (metadata only) | Review code changes with the Bugbot or Security Review subagent. |
| **review-agent** | `skills/engineering-ops/review-agent` | CC0-1.0 | Perform a read-only, defect-first review of a specified code change and return every actionable finding. Use when another agent delegates review of uncommitted changes, a base-branch diff, a commit, or custom review ins… |
| **review-bugbot** | `skills/engineering-ops/review-bugbot` | unverified (metadata only) | Review code changes with Bugbot subagent. |
| **rust-testing** | `skills/engineering-ops/rust-testing` | MIT | Rust testing patterns including unit tests, integration tests, async testing, property-based testing, mocking, and coverage. Follows TDD methodology. Use when writing Rust tests — unit, integration, async, property-base… |
| **safe-refactor** | `skills/engineering-ops/safe-refactor` | Apache-2.0 | Restructure code while preserving behavior. Use for extraction, consolidation, ownership moves, or cleanup where verification must bracket structural edits. |
| **setup-pre-commit** | `skills/engineering-ops/setup-pre-commit` | MIT | Set up Husky pre-commit hooks with lint-staged (Prettier), type checking, and tests in the current repo. Use when user wants to add pre-commit hooks, set up Husky, configure lint-staged, or add commit-time formatting/ty… |
| **shipping-and-launch** | `skills/engineering-ops/shipping-and-launch` | MIT | Prepares production launches. Use when preparing to deploy to production, or when asking what needs to be in place before shipping. Use when you need a pre-launch checklist, when setting up monitoring, when planning a s… |
| **source-driven-development** | `skills/engineering-ops/source-driven-development` | MIT | Grounds every implementation decision in official documentation. Use when you want to verify an approach against the official docs before implementing it, or when you want authoritative, source-cited code free from outd… |
| **springboot-tdd** | `skills/engineering-ops/springboot-tdd` | MIT | Test-driven development for Spring Boot using JUnit 5, Mockito, MockMvc, Testcontainers, and JaCoCo. Use when adding features, fixing bugs, or refactoring. |
| **springboot-verification** | `skills/engineering-ops/springboot-verification` | MIT | Run the full Spring Boot verification loop — Maven or Gradle build, SpotBugs, PMD, and Checkstyle static analysis, unit and Testcontainers integration tests with JaCoCo coverage, OWASP dependency and secret scans, and d… |
| **surgical-patch** | `skills/engineering-ops/surgical-patch` | Apache-2.0 | Fix bugs and small behavior changes at the narrowest responsible layer. Use when regression proof, preserved surrounding behavior, and task-relevant tests matter. |
| **terraform-patterns** | `skills/engineering-ops/terraform-patterns` | MIT | Terraform and OpenTofu infrastructure-as-code patterns for project layout, remote state, modules, variables, secrets, safe plan/apply workflows, and CI. Use when writing or reviewing .tf files, structuring modules or en… |
| **test-driven-development** | `skills/engineering-ops/test-driven-development` | MIT | Use when implementing any feature or bugfix, before writing implementation code |
| **using-git-worktrees** | `skills/engineering-ops/using-git-worktrees` | MIT | Use when starting feature work that needs isolation from current workspace or before executing implementation plans - ensures an isolated workspace exists via native tools or git worktree fallback |
| **verify-and-stop** | `skills/engineering-ops/verify-and-stop` | Apache-2.0 | Prove existing work meets acceptance conditions without expanding scope. Use for validation-only tasks, completion checks, focused gate runs, and last-mile proof. |
| **windows-desktop-e2e** | `skills/engineering-ops/windows-desktop-e2e` | MIT | E2E testing for Windows native desktop apps (WPF, WinForms, Win32/MFC, Qt) using pywinauto and Windows UI Automation. Use when writing E2E tests for a Windows native desktop app with pywinauto or UI Automation. |

<a id="ui-ux"></a>

## UI/UX, Design Systems & Motion

`skills/ui-ux` — Visual hierarchy, design tokens, accessibility, taste, and production motion.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **astryx** | `skills/ui-ux/astryx` | MIT | Astryx, a design system and UI library, is available on this computer through the astryx command; use it when building or changing UI, choosing components, layout, styling or theming, working with a design system, or in… |
| ★ **baseline-ui** | `skills/ui-ux/baseline-ui` | MIT | Quickly deslop UI code by fixing spacing, hierarchy, typography, and small layout issues. Use when the interface needs a fast cleanup or polish pass. |
| ★ **emil-design-eng** | `skills/ui-ux/emil-design-eng` | MIT | Emil Kowalski's design-engineering philosophy for UI polish, component design, animation decisions, and the invisible details that make software feel great. Use when building or reviewing a UI component's interactions a… |
| ★ **framer-motion-animator** | `skills/ui-ux/framer-motion-animator` | unverified (metadata only) | Creates smooth animations and micro-interactions using Framer Motion including page transitions, gestures, scroll-based animations, and orchestrated sequences. Use when users request "add animation", "framer motion", "p… |
| ★ **impeccable** | `skills/ui-ux/impeccable` | Apache-2.0 | Use to design, redesign, critique, audit, polish or animate a frontend: websites, landing pages, dashboards, app UI, components, native iOS/Android screens, or a design system (DESIGN.md). |
| ★ **improve-ui** | `skills/ui-ux/improve-ui` | MIT | Audit an existing product surface against its own design evidence, identify verified UI problems, and write self-contained implementation plans for another agent. Strictly read-only on product source. Use when asked to … |
| ★ **refactoring-ui** | `skills/ui-ux/refactoring-ui` | MIT | Audit and fix visual hierarchy, spacing, color, and depth in web UIs. Use when the user mentions "my UI looks off" (or amateur/unprofessional), "fix the design", "Tailwind styling", "color palette", "visual hierarchy", … |
| ★ **design-taste-frontend** | `skills/ui-ux/taste-skill` | MIT | tasteskill 2.5.1, the anti-slop frontend skill. Builds professional company websites at the level of figma.com and x.ai: plain copy in a voice of its own, one system, one section per screen, equal edges, real photograph… |
| ★ **ui-skills-root** | `skills/ui-ux/ui-skills-root` | MIT | Use before UI-related work to select the smallest useful UI Skills context through the ui-skills CLI. |
| ★ **ui-ux-pro-max** | `skills/ui-ux/ui-ux-pro-max` | MIT | UI/UX design intelligence for web, mobile, and desktop. This skill should be used when designing, building, reviewing, or fixing interfaces, including pages, components, design systems, accessibility, interaction, respo… |
| **animate** | `skills/ui-ux/animate` | MIT | Build an animation from scratch, making the decisions in the order that determines whether it feels right — should it animate at all, what purpose, which tool, which properties, which curve and duration, how it interrup… |
| **animation-vocabulary** | `skills/ui-ux/animation-vocabulary` | MIT | Reverse-lookup glossary that turns a vague description of a web animation or motion effect into its exact term ("the bouncy thing when a popover opens" → Pop in; "the iOS rubber-band scroll" → Rubber-banding). Use when … |
| **design** | `skills/ui-ux/anthropic-design` | CC0-1.0 | Make a new Design artifact from a brief |
| **apple-design** | `skills/ui-ux/apple-design` | MIT | Apple's approach to interface design and fluid, physical motion, translated for the web. Use when building or reviewing gesture-driven UI, spring animations, drag/swipe/sheet interactions, momentum and interruptible tra… |
| **brand-guidelines** | `skills/ui-ux/brand-guidelines` | Apache-2.0 | Applies Anthropic's official brand colors and typography to any sort of artifact that may benefit from having Anthropic's look-and-feel. Use it when brand colors or style guidelines, visual formatting, or company design… |
| **canvas-design** | `skills/ui-ux/canvas-design` | Apache-2.0 | Create beautiful visual art in .png and .pdf documents using design philosophy. You should use this skill when the user asks to create a poster, piece of art, design, or other static piece. Create original visual design… |
| **cockpit-ui** | `skills/ui-ux/cockpit-ui` | MIT | Build, change or wire in a UI control styled as the cockpit of a 1990s giant-robot anime (painted pieces mounted on a painted backing sheet, screens drawn live, sound-effect lettering, impact frames and a cut-in panel w… |
| **component-canvas** | `skills/ui-ux/component-canvas` | MIT | Build a full-screen, interactive canvas to explore existing UI components and their variants with pan and zoom. |
| **create-canvas** | `skills/ui-ux/create-canvas` | MIT | Build a freeform canvas to explore, compare, and iterate on anything. |
| **create-design-md** | `skills/ui-ux/create-design-md` | MIT | Create or update a DESIGN.md from an existing product repository or public website. Use when asked to document an interface's design language, reconstruct its visual system, extract design tokens and guidance from curre… |
| **find-animation-opportunities** | `skills/ui-ux/find-animation-opportunities` | MIT | Search a codebase or UI for places that don't animate but should, and reject everything that shouldn't. Read-only; it proposes motion with exact values, it does not implement it. Use when the user asks "what could be an… |
| **fixing-accessibility** | `skills/ui-ux/fixing-accessibility` | MIT | Audit and fix HTML accessibility issues including ARIA labels, keyboard navigation, focus management, color contrast, and form errors. Use when adding interactive controls, forms, dialogs, or reviewing WCAG compliance. |
| **fixing-motion-performance** | `skills/ui-ux/fixing-motion-performance` | MIT | Audit and fix animation performance issues including layout thrashing, compositor properties, scroll-linked motion, and blur effects. Use when animations stutter, transitions jank, or reviewing CSS/JS animation performa… |
| **framer-ui-skills** | `skills/ui-ux/framer-ui-skills` | MIT | Framer's UI design system. Use when building interfaces inspired by Framer's aesthetic - dark mode, Inter font, 4px grid. |
| **gestures** | `skills/ui-ux/gestures` | MIT | Build drag, swipe, and sheet interactions that track the finger 1:1 and stay interruptible. Use when building or fixing anything the user drags, swipes, flings, holds, or dismisses with a gesture — drawers, sheets, swip… |
| **hairline-adopt** | `skills/ui-ux/hairline-adopt` | MIT | Use when someone has an SVG (an icon, a logo, an illustration) and wants it as a Hairline figure, or runs /hairline-adopt with a file. Reads the drawing, rebuilds its object as an isometric line figure on the engine of … |
| **hairline-create** | `skills/ui-ux/hairline-create` | MIT | Use when someone asks for a new Hairline figure, or runs /hairline-create with an idea. Draws one isometric line figure that answers the pointer, in the style and on the engine of @lucasmarkes/hairline, and hands it ove… |
| **hallmark** | `skills/ui-ux/hallmark` | MIT | Design skill for websites and new pages that look designed, not generated. Use when the user asks to build or design something new, or names Hallmark. Never use it on an existing design unless the user names Hallmark, a… |
| **hi-fi-design** | `skills/ui-ux/hi-fi-design` | CC0-1.0 | The design process for high-fidelity, polished work — the system prompt tells Claude to invoke it before starting any design |
| **improve-animations** | `skills/ui-ux/improve-animations` | MIT | Survey a codebase's animation and motion code as a senior motion advisor, then produce a prioritized audit and self-contained implementation plans for other agents (or cheaper models) to execute. Read-only on source cod… |
| **linear-ui-skills** | `skills/ui-ux/linear-ui-skills` | MIT | Linear's UI design system. Use when building interfaces inspired by Linear's aesthetic - dark mode, Inter font, 4px grid. |
| **pick-ui-library** | `skills/ui-ux/pick-ui-library` | MIT | Pick the library for a frontend task from a curated list — primitives, toasts, drawers, command menus, OTP, numbers, charts, virtualization, drag and drop, state, styling. |
| **pinball-ui** | `skills/ui-ux/pinball-ui` | MIT | Build, change or wire in a UI control styled as a real pinball part (a photographed body, a chrome ball drawn live in WebGL that mirrors what is under it, recorded solenoid, relay and chime sounds), using the Pinball UI… |
| **review-animations** | `skills/ui-ux/review-animations` | MIT | Reviews animation and motion code against a high craft bar derived from Emil Kowalski's design engineering philosophy. Default to flagging; approval is earned. |
| **rubber-hose-ui** | `skills/ui-ux/rubber-hose-ui` | MIT | Build, change or wire in a UI control that is a 1930s rubber-hose cartoon character (a painted body with a face, noodle limbs drawn in code, white gloves, big shoes, squash and stretch, hand-lettered sound effects), usi… |
| **theme-factory** | `skills/ui-ux/theme-factory` | Apache-2.0 | Toolkit for styling artifacts with a theme. These artifacts can be slides, docs, reportings, HTML landing pages, etc. There are 10 pre-set themes with colors/fonts that you can apply to any artifact that has been creati… |
| **unslop** | `skills/ui-ux/unslop` | CC-BY-4.0 | Turns vibecoded, AI-looking UI into a designed interface with its own character. Finds a direction from the product itself, then fixes spacing, color, icons, copy, type, layout, details, visuals and motion in that order… |
| **wireframe** | `skills/ui-ux/wireframe` | CC0-1.0 | Explore many ideas with wireframes and storyboards |

<a id="frontend"></a>

## Frontend Engineering

`skills/frontend` — React, Next.js, Three.js, web APIs, performance, and production UI implementation.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **vercel-composition-patterns** | `skills/frontend/composition-patterns` | MIT | React composition patterns that scale. Use when refactoring components with boolean prop proliferation, building flexible component libraries, or designing reusable APIs. Triggers on tasks involving compound components,… |
| ★ **dataviz** | `skills/frontend/dataviz` | CC0-1.0 | Use this skill whenever you are about to create ANY chart, graph, plot, dashboard, or data visualization, in ANY output medium — an HTML or React artifact, inline SVG, plotting code in any library (matplotlib, plotly, d… |
| ★ **frontend-design** | `skills/frontend/frontend-design` | Apache-2.0 | Guidance for distinctive, intentional visual design when building new UI or reshaping an existing one. Helps with aesthetic direction, typography, and making choices that don't read as templated defaults. |
| ★ **threejs-fundamentals** | `skills/frontend/threejs-fundamentals` | unverified (metadata only) | Three.js scene setup, cameras, renderer, Object3D hierarchy, coordinate systems. Use when setting up 3D scenes, creating cameras, configuring renderers, managing object hierarchies, or working with transforms. |
| ★ **vercel-react-best-practices** | `skills/frontend/vercel-react-best-practices` | MIT | React and Next.js performance optimization guidelines from Vercel Engineering. This skill should be used when writing, reviewing, or refactoring React/Next.js code to ensure optimal performance patterns. Triggers on tas… |
| ★ **web-design-guidelines** | `skills/frontend/web-design-guidelines` | MIT (metadata only) | Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices". |
| **debug-optimize-lcp** | `skills/frontend/debug-optimize-lcp` | CC0-1.0 | Guides debugging and optimizing Largest Contentful Paint (LCP) using Chrome DevTools MCP tools. Use this skill whenever the user asks about LCP performance, slow page loads, Core Web Vitals optimization, or wants to und… |
| **deploy-with-vercel** | `skills/frontend/deploy-with-vercel` | unverified (metadata only) | Link this repository to a Vercel project and deploy it using the Vercel MCP tools. |
| **fixing-metadata** | `skills/frontend/fixing-metadata` | MIT | Audit and fix HTML metadata including page titles, meta descriptions, canonical URLs, Open Graph tags, Twitter cards, favicons, JSON-LD structured data, and robots directives. Use when adding SEO metadata, fixing social… |
| **frontend-ui-engineering** | `skills/frontend/frontend-ui-engineering` | MIT | Builds production-quality, accessible, responsive user-facing UIs. Use when building or modifying interfaces and pages, creating components, implementing layouts, meeting WCAG accessibility requirements, managing state,… |
| **generative_ui** | `skills/frontend/generative-ui` | CC0-1.0 | How to render rich interactive HTML widgets inline in the chat or as standalone artifacts. Use this skill when you want to show the user diagrams, data visualizations, interactive controls, educational walkthroughs, or … |
| **nuxt4-patterns** | `skills/frontend/nuxt4-patterns` | MIT | Nuxt 4 app patterns for hydration safety, performance, route rules, lazy loading, and SSR-safe data fetching with useFetch and useAsyncData. Use when building or reviewing a Nuxt 4 app, or debugging hydration mismatches… |
| **vercel-react-view-transitions** | `skills/frontend/react-view-transitions` | MIT | Guide for implementing smooth, native-feeling animations using React's View Transition API (`<ViewTransition>` component, `addTransitionType`, and CSS view transition pseudo-elements). Use this skill whenever the user w… |
| **threejs-interaction** | `skills/frontend/threejs-interaction` | unverified (metadata only) | Three.js interaction - raycasting, controls, mouse/touch input, object selection. Use when handling user input, implementing click detection, adding camera controls, or creating interactive 3D experiences. |
| **vercel-optimize** | `skills/frontend/vercel-optimize` | MIT (metadata only) | Use for Vercel cost and performance optimization on deployed projects, especially Next.js, SvelteKit, Nuxt, and limited Astro apps. Collect Vercel metrics, usage, project config, and code scan results first; investigate… |
| **vite-patterns** | `skills/frontend/vite-patterns` | MIT | Vite build tool patterns including config, plugins, HMR, env variables, proxy setup, SSR, library mode, dependency pre-bundling, and build optimization. Activate when working with vite.config.ts, Vite plugins, or Vite-b… |
| **vue-patterns** | `skills/frontend/vue-patterns` | MIT | Vue.js 3 Composition API patterns, component architecture, reactivity best practices, Pinia state management, Vue Router navigation, and Nuxt SSR patterns. Activates for Vue, Nuxt, Vite, or Pinia projects. Use when buil… |
| **web-artifacts-builder** | `skills/frontend/web-artifacts-builder` | Apache-2.0 | Suite of tools for creating elaborate, multi-component claude.ai HTML artifacts using modern frontend web technologies (React, Tailwind CSS, shadcn/ui). Use for complex artifacts requiring state management, routing, or … |

<a id="mobile"></a>

## Mobile Engineering

`skills/mobile` — Flutter, React Native, SwiftUI, Jetpack Compose, and native interaction patterns.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **flutter-apply-architecture-best-practices** | `skills/mobile/flutter-architecture` | unverified (metadata only) | Architects a Flutter application using the recommended layered approach (UI, Logic, Data). Use when structuring a new project or refactoring for scalability. |
| ★ **vercel-react-native-skills** | `skills/mobile/react-native-skills` | MIT | React Native and Expo best practices for building performant mobile apps. Use when building React Native components, optimizing list performance, implementing animations, or working with native modules. Triggers on task… |
| **android-clean-architecture** | `skills/mobile/android-clean-architecture` | MIT | Clean Architecture patterns for Android and Kotlin Multiplatform projects — module structure, dependency rules, UseCases, Repositories, and data layer patterns. Use when structuring modules, layers, or data flow in an A… |
| **animate-expo** | `skills/mobile/animate-expo` | MIT | Build animations in React Native and Expo, making the decisions in the order that determines whether they feel right — should it animate, which thread it runs on, which properties, spring or timing, how the gesture hand… |
| **compose-multiplatform-patterns** | `skills/mobile/compose-multiplatform-patterns` | MIT | Compose Multiplatform and Jetpack Compose patterns for KMP projects — state management, navigation, theming, performance, and platform-specific UI. Use when building Compose or Jetpack Compose UI, state, navigation, or … |
| **foundation-models-on-device** | `skills/mobile/foundation-models-on-device` | MIT | Apple FoundationModels framework for on-device LLM — text generation, guided generation with @Generable, tool calling, and snapshot streaming in iOS 26+. Use when adding on-device LLM features with Apple FoundationModel… |
| **kotlin-coroutines-flows** | `skills/mobile/kotlin-coroutines-flows` | MIT | Kotlin Coroutines and Flow patterns for Android and KMP — structured concurrency, Flow operators, StateFlow, error handling, and testing. Use when writing coroutines or Flow code on Android or KMP, or debugging cancella… |
| **liquid-glass-design** | `skills/mobile/liquid-glass-design` | MIT | iOS 26 Liquid Glass design system — dynamic glass material with blur, reflection, and interactive morphing for SwiftUI, UIKit, and WidgetKit. Use when building iOS 26 Liquid Glass UI in SwiftUI, UIKit, or WidgetKit. |
| **mobile-native** | `skills/mobile/mobile-native` | MIT | Make a web app feel native on a phone — the small CSS and meta-tag fixes that separate "a website in a browser" from something that feels installed. Covers sticky hover states, tap highlight flashes, the 100vh bug, inpu… |
| **swift-concurrency-6-2** | `skills/mobile/swift-concurrency-6-2` | MIT | Swift 6.2 Approachable Concurrency — single-threaded by default, @concurrent for explicit background offloading, isolated conformances for main actor types. Use when adopting Swift 6.2 concurrency — offloading with @con… |
| **swift-protocol-di-testing** | `skills/mobile/swift-protocol-di-testing` | MIT | Protocol-based dependency injection for testable Swift code — mock file system, network, and external APIs using focused protocols and Swift Testing. Use when Swift code needs testing and file system, network, or extern… |
| **swiftui-patterns** | `skills/mobile/swiftui-patterns` | MIT | SwiftUI architecture patterns, state management with @Observable, view composition, navigation, performance optimization, and modern iOS/macOS UI best practices. Use when building or reviewing SwiftUI views, @Observable… |
| **write-swift** | `skills/mobile/write-swift` | MIT | How to write modern Swift well — modeling with value types, Swift 6 data-race safety and approachable concurrency (@concurrent, main-actor-by-default, actors, task groups), protocols and generics (some vs any), API desi… |

<a id="backend-api"></a>

## Backend, APIs & Data

`skills/backend-api` — API contracts, MCP servers, databases, ORMs, and analytical pipelines.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **mcp-builder** | `skills/backend-api/mcp-builder` | Apache-2.0 | Guide for creating high-quality MCP (Model Context Protocol) servers that enable LLMs to interact with external services through well-designed tools. Use when building MCP servers to integrate external APIs or services,… |
| ★ **prisma-orm-setup** | `skills/backend-api/prisma-orm-setup` | MIT | Set up Prisma ORM in an application, connect its database, or troubleshoot the connection of an existing Prisma 6, 7, or 8 app. Defaults new applications to Prisma ORM 8 and loads the package-owned prisma-8 skill; keeps… |
| ★ **supabase-postgres-best-practices** | `skills/backend-api/supabase-postgres-best-practices` | MIT | Postgres best practices maintained by Supabase, for Postgres running anywhere. Load this skill BEFORE writing or changing anything that lives in a Postgres database: creating or altering tables and columns (including ch… |
| **bun-runtime** | `skills/backend-api/bun-runtime` | MIT | Bun as runtime, package manager, bundler, and test runner. When to choose Bun vs Node, migration notes, and Vercel support. |
| **clickhouse-io** | `skills/backend-api/clickhouse-io` | MIT | ClickHouse database patterns, query optimization, analytics, and data engineering best practices for high-performance analytical workloads. Use when writing ClickHouse schemas or queries, or when an analytical query is … |
| **cpp-coding-standards** | `skills/backend-api/cpp-coding-standards` | MIT | C++ coding standards based on the C++ Core Guidelines (isocpp.github.io). Use when writing, reviewing, or refactoring C++ code to enforce modern, safe, and idiomatic practices. |
| **using-dbt-for-analytics-engineering** | `skills/backend-api/dbt-analytics-engineering` | Apache-2.0 | Builds and modifies dbt models, writes SQL transformations using ref() and source(), creates tests, and validates results with dbt show. Use when doing any dbt work - building or modifying models, debugging errors, expl… |
| **troubleshooting-dbt-job-errors** | `skills/backend-api/dbt-job-troubleshooting` | Apache-2.0 | Diagnoses dbt Cloud/platform job failures by analyzing run logs, querying the Admin API, reviewing git history, and investigating data issues. Use when a dbt Cloud/platform job fails and you need to diagnose the root ca… |
| **adding-dbt-unit-test** | `skills/backend-api/dbt-unit-testing` | Apache-2.0 | Creates unit test YAML definitions that mock upstream model inputs and validate expected outputs. Use when adding unit tests for a dbt model or practicing test-driven development (TDD) in dbt. |
| **django-celery** | `skills/backend-api/django-celery` | MIT | Django + Celery async task patterns — configuration, task design, beat scheduling, retries, canvas workflows, monitoring, and testing. Use when adding background jobs, scheduled tasks, or async processing to a Django ap… |
| **django-patterns** | `skills/backend-api/django-patterns` | MIT | Django architecture patterns, REST API design with DRF, ORM best practices, caching, signals, middleware, and production-grade Django apps. Use when building or reviewing Django apps, DRF APIs, ORM queries, or caching. |
| **dotnet-patterns** | `skills/backend-api/dotnet-patterns` | MIT | Idiomatic C# and .NET patterns, conventions, dependency injection, async/await, and best practices for building robust, maintainable .NET applications. Use when writing or reviewing C# / .NET code — DI, async, or genera… |
| **fastapi-patterns** | `skills/backend-api/fastapi-patterns` | MIT | FastAPI best practices covering project structure, Pydantic v2 schemas, dependency injection, async handlers, authentication, authorization, transactional service layers, and testing with httpx and pytest. Use when buil… |
| **golang-patterns** | `skills/backend-api/golang-patterns` | MIT | Idiomatic Go patterns, best practices, and conventions for building robust, efficient, and maintainable Go applications. Use when writing or reviewing Go code and idiomatic structure or conventions are in question. |
| **healthcare-cdss-patterns** | `skills/backend-api/healthcare-cdss-patterns` | MIT | Clinical Decision Support System (CDSS) development patterns. Drug interaction checking, dose validation, clinical scoring (NEWS2, qSOFA), alert severity classification, and integration into EMR workflows. Use when buil… |
| **healthcare-emr-patterns** | `skills/backend-api/healthcare-emr-patterns` | MIT | EMR/EHR development patterns for healthcare applications. Clinical safety, encounter workflows, prescription generation, clinical decision support integration, and accessibility-first UI for medical data entry. Use when… |
| **healthcare-eval-harness** | `skills/backend-api/healthcare-eval-harness` | MIT | Patient safety evaluation harness for healthcare application deployments. Automated test suites for CDSS accuracy, PHI exposure, clinical workflow integrity, and integration compliance. Blocks deployments on safety fail… |
| **java-coding-standards** | `skills/backend-api/java-coding-standards` | MIT | Java coding standards for Spring Boot and Quarkus services: naming, immutability, Optional usage, streams, exceptions, generics, CDI, reactive patterns, and project layout. Automatically applies framework-specific conve… |
| **jpa-patterns** | `skills/backend-api/jpa-patterns` | MIT | JPA/Hibernate patterns for entity design, relationships, query optimization, transactions, auditing, indexing, pagination, and pooling in Spring Boot. Use when designing JPA entities or relationships, or when a Hibernat… |
| **kotlin-ktor-patterns** | `skills/backend-api/kotlin-ktor-patterns` | MIT | Ktor server patterns including routing DSL, plugins, authentication, Koin DI, kotlinx.serialization, WebSockets, and testApplication testing. Use when building a Ktor server — routing, plugins, auth, DI, serialization, … |
| **kotlin-patterns** | `skills/backend-api/kotlin-patterns` | MIT | Idiomatic Kotlin patterns, best practices, and conventions for building robust, efficient, and maintainable Kotlin applications with coroutines, null safety, and DSL builders. Use when writing or reviewing Kotlin code a… |
| **laravel-patterns** | `skills/backend-api/laravel-patterns` | MIT | Laravel architecture patterns, routing/controllers, Eloquent ORM, service layers, queues, events, caching, and API resources for production apps. Use when building or reviewing Laravel apps — controllers, Eloquent, serv… |
| **neon** | `skills/backend-api/neon` | Apache-2.0 | Overview of Neon, a complete set of cloud backend primitives around Lakebase Postgres: Auth, Object Storage, Functions, the AI Gateway, and Realtime. Start here to choose Neon for undecided login, files, APIs, and LLM c… |
| **neon-auth** | `skills/backend-api/neon-auth` | Apache-2.0 | Add authentication to a new app. Use for "add auth", "add login", Neon Auth (Managed Better Auth), identity routing, sign-up, sign-in, password reset, email OTP, magic links, organizations, phone OTP, OAuth, OAuth serve… |
| **neon-postgres** | `skills/backend-api/neon-postgres` | Apache-2.0 | Guides and best practices for working with Lakebase Postgres on Neon: connections, pooled vs direct, schema migrations, branching (including schema-only, reset-from-parent, and branch-per-PR workflows), autoscaling, sca… |
| **nestjs-patterns** | `skills/backend-api/nestjs-patterns` | MIT | NestJS architecture patterns for modules, controllers, providers, DTO validation, guards, interceptors, config, and production-grade TypeScript backends. Use when building or reviewing a NestJS backend — modules, provid… |
| **perl-patterns** | `skills/backend-api/perl-patterns` | MIT | Modern Perl 5.36+ idioms, best practices, and conventions for building robust, maintainable Perl applications. Use when writing or reviewing modern Perl 5.36+ code. |
| **prisma-client-api** | `skills/backend-api/prisma-client-api` | MIT | Prisma Client API reference covering model queries, filters, operators, and client methods. Use when writing database queries, using CRUD operations, filtering data, or configuring Prisma Client. Triggers on "prisma que… |
| **prisma-patterns** | `skills/backend-api/prisma-patterns` | MIT | Prisma ORM patterns for TypeScript backends — schema design, query optimization, transactions, pagination, and critical traps like updateMany returning count not records, $transaction timeouts, migrate dev resetting the… |
| **python-patterns** | `skills/backend-api/python-patterns` | MIT | Pythonic idioms, PEP 8 standards, type hints, and best practices for building robust, efficient, and maintainable Python applications. Use when writing or reviewing Python code and idiomatic structure, typing, or PEP 8 … |
| **pytorch-patterns** | `skills/backend-api/pytorch-patterns` | MIT | PyTorch deep learning patterns and best practices for building robust, efficient, and reproducible training pipelines, model architectures, and data loading. Use when writing or reviewing PyTorch training loops, model a… |
| **quarkus-patterns** | `skills/backend-api/quarkus-patterns` | MIT | Quarkus 3.x LTS architecture patterns with Camel for messaging, RESTful API design, CDI services, data access with Panache, and async processing. Use for Java Quarkus backend work with event-driven architectures. Use wh… |
| **rails-patterns** | `skills/backend-api/rails-patterns` | MIT | Ruby on Rails framework patterns for Rails 7.1+ and 8.x apps. Covers the directory contract, skinny controllers with service objects, form objects, query objects, idiomatic ActiveRecord, background jobs, ViewComponent, … |
| **recsys-pipeline-architect** | `skills/backend-api/recsys-pipeline-architect` | MIT | Design composable recommendation, ranking, and feed pipelines using the six-stage Source→Hydrator→Filter→Scorer→Selector→SideEffect framework popularized by xAI's open-sourced For You algorithm. Use this skill whenever … |
| **redis-patterns** | `skills/backend-api/redis-patterns` | MIT | Redis data structure patterns, caching strategies, distributed locks, rate limiting, pub/sub, and connection management for production applications. Use when adding caching, a distributed lock, rate limiting, or pub/sub… |
| **rust-patterns** | `skills/backend-api/rust-patterns` | MIT | Idiomatic Rust patterns, ownership, error handling, traits, concurrency, and best practices for building safe, performant applications. Use when writing or reviewing Rust code and ownership, error handling, traits, or c… |
| **springboot-patterns** | `skills/backend-api/springboot-patterns` | MIT | Spring Boot architecture patterns, REST API design, layered services, data access, caching, async processing, and logging. Use for Java Spring Boot backend work. Use when building or reviewing a Spring Boot backend — RE… |
| **supabase** | `skills/backend-api/supabase` | MIT | Use when doing ANY task involving Supabase. Triggers: Supabase products (Database, Auth, Edge Functions, Realtime, Storage, Vectors, Cron, Queues); client libraries and SSR integrations (supabase-js, @supabase/ssr) in N… |

<a id="security-bug-bounty"></a>

## Security & Reverse Engineering

`skills/security-bug-bounty` — Security review, hardening, reverse engineering, recon, and vulnerability analysis.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **reverse-engineer-anything** | `skills/security-bug-bounty/reverse-engineer-anything` | unverified (metadata only) | Reverse engineer native, managed, Electron/JavaScript, packaged, firmware, and browser targets with REA. Use shipped-artifact or requested runtime evidence to explain features, compare versions, decompile code, or guide… |
| ★ **review-security** | `skills/security-bug-bounty/review-security` | unverified (metadata only) | Review code changes with Security Review subagent. |
| ★ **security-and-hardening** | `skills/security-bug-bounty/security-and-hardening` | MIT | Hardens code against vulnerabilities. Use when auditing an input handler for vulnerabilities, when handling user input, authentication, data storage, or external integrations, or when checking a login flow is safe again… |
| **security-review** | `skills/security-bug-bounty/anthropic-security-review` | CC0-1.0 | Complete a security review of the pending changes on the current branch |
| **defi-amm-security** | `skills/security-bug-bounty/defi-amm-security` | MIT | Security checklist for Solidity AMM contracts, liquidity pools, and swap flows. Covers reentrancy, CEI ordering, donation or inflation attacks, oracle manipulation, slippage, admin controls, and integer math. Use when a… |
| **django-security** | `skills/security-bug-bounty/django-security` | MIT | Django security best practices, authentication, authorization, CSRF protection, SQL injection prevention, XSS prevention, and secure deployment configurations. Use when reviewing Django authentication, authorization, in… |
| **laravel-security** | `skills/security-bug-bounty/laravel-security` | MIT | Laravel security best practices — authentication, authorization, Eloquent safety, CSRF, XSS prevention, API security, and secure deployment configurations. Use when reviewing Laravel auth, Eloquent safety, CSRF, XSS, AP… |
| **llm-trading-agent-security** | `skills/security-bug-bounty/llm-trading-agent-security` | MIT | Security patterns for autonomous trading agents with wallet or transaction authority. Covers prompt injection, spend limits, pre-send simulation, circuit breakers, MEV protection, and key handling. Use when an autonomou… |
| **perl-security** | `skills/security-bug-bounty/perl-security` | MIT | Comprehensive Perl security covering taint mode, input validation, safe process execution, DBI parameterized queries, web security (XSS/SQLi/CSRF), and perlcritic security policies. Use when reviewing Perl input handlin… |
| **quarkus-security** | `skills/security-bug-bounty/quarkus-security` | MIT | Quarkus security implementation patterns: JWT and OIDC authentication, @RolesAllowed RBAC and SecurityIdentity checks, Bean Validation and custom validators, parameterized Panache queries, BCrypt password hashing, CORS … |
| **rails-security** | `skills/security-bug-bounty/rails-security` | MIT | Ruby on Rails security practices for Rails 7.1+ and 8.x apps. Covers production configuration, authentication, authorization, strong parameters, SQL injection, XSS and output escaping, CSRF, file uploads, API security, … |
| **springboot-security** | `skills/security-bug-bounty/springboot-security` | MIT | Spring Security best practices for authn/authz, validation, CSRF, secrets, headers, rate limiting, and dependency security in Java Spring Boot services. Use when reviewing Spring Security authn/authz, validation, CSRF, … |

<a id="automations"></a>

## Browser Agents & Automations

`skills/automations` — Browser control, web app testing, DevTools inspection, and agent automation.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **agent-reach** | `skills/automations/agent-reach` | MIT | 只读读取各平台内容：搜索、读帖、看评论、取字幕、查行情和职位。 Use when 用户提到或贴出链接：小红书/xiaohongshu、B站/bilibili、Twitter/X、Reddit、 YouTube（字幕、转录）、GitHub、V2EX、雪球/股票行情、LinkedIn/Boss直聘 职位、 Instagram、Facebook、小宇宙播客；或说"帮我搜/看看/读一下这个链接"而自带网页搜索/读取不可用、失败或拿不到正文； … |
| ★ **browser-testing-with-devtools** | `skills/automations/browser-testing-with-devtools` | MIT | Tests in real browsers via Chrome DevTools MCP. Use when building or debugging anything that runs in a browser. Use when you need to inspect the DOM, capture console errors, analyze network requests, profile performance… |
| ★ **chrome-devtools** | `skills/automations/chrome-devtools` | CC0-1.0 | Uses Chrome DevTools via MCP for efficient debugging, troubleshooting and browser automation. Use when debugging web pages, automating browser interactions, analyzing performance, or inspecting network requests. This sk… |
| ★ **ego-browser** | `skills/automations/ego-browser` | unverified (metadata only) | When you need a browser, read this Skill by default. Use it to open and operate websites, fill forms, click buttons, take screenshots, extract page data, sign in, and perform other browser automation tasks, as well as w… |
| ★ **webapp-testing** | `skills/automations/webapp-testing` | Apache-2.0 | Toolkit for interacting with and testing local web applications using Playwright. Supports verifying frontend functionality, debugging UI behavior, capturing browser screenshots, and viewing browser logs. |
| **a11y-debugging** | `skills/automations/a11y-debugging` | CC0-1.0 | Uses Chrome DevTools MCP for accessibility (a11y) debugging and auditing based on web.dev guidelines. Use when testing semantic HTML, ARIA labels, focus states, keyboard navigation, tap targets, and color contrast. |

<a id="scraping-leads"></a>

## Scraping & Lead Generation

`skills/scraping-leads` — Search visibility, lead enrichment, cold outreach, and structured extraction.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **ai-seo** | `skills/scraping-leads/ai-seo` | unverified (metadata only) | When the user wants to optimize content for AI search engines, get cited by LLMs, or appear in AI-generated answers. Also use when the user mentions 'AI SEO,' 'AEO,' 'GEO,' 'LLMO,' 'answer engine optimization,' 'generat… |
| ★ **cold-email** | `skills/scraping-leads/cold-email` | unverified (metadata only) | Write B2B cold emails and follow-up sequences that get replies. Use when the user wants to write cold outreach emails, prospecting emails, cold email campaigns, sales development emails, or SDR emails. Also use when the… |

<a id="social-media"></a>

## Writing & Social Publishing

`skills/social-media` — Human-sounding writing, platform formatting, and publishing workflows.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **human-writer** | `skills/social-media/human-writer` | unverified (metadata only) | Transforms text into authentic, high-retention human writing using Wikipedia's Manual of Style and human engineering prose. Eliminates AI slop, em dashes, robotic symmetries, and formulaic templates. |
| ★ **instagram-autoposting** | `skills/social-media/instagram-autoposting` | unverified (metadata only) | Rules, vertical 9:16 video specifications, caption structures, deduplication guards, and DOM automation patterns for publishing full-screen Instagram Reels for @abrar_akhunji.py. |
| ★ **linkedin-autoposting** | `skills/social-media/linkedin-autoposting` | unverified (metadata only) | Rules, structure, whitespace guidelines, DOM automation patterns, and video upload specifications for publishing professional AI engineering deep dives to LinkedIn for Abrar Akhunji. |
| ★ **writing-guidelines** | `skills/social-media/writing-guidelines` | MIT (metadata only) | Review docs/prose for Writing Guidelines compliance. Use when asked to "review my docs", "check writing style", "audit prose", "review docs voice and tone", or "check this page against the writing handbook". |
| **docs** | `skills/social-media/anthropic-docs` | CC0-1.0 | docs (editable docs people share and comment on; the default for any document, named as a doc or not: a document, report, proposal, resume, cover letter, letter, contract, policy, form, template, worksheet, essay, handb… |
| **internal-comms** | `skills/social-media/internal-comms` | Apache-2.0 | A set of resources to help me write all kinds of internal communications, using the formats that my company likes to use. Claude should use this skill whenever asked to write some sort of internal communications (status… |
| **linkedin-profile-optimizer** | `skills/social-media/linkedin-profile-optimizer` | unverified (metadata only) | Optimize LinkedIn profile for searchability, recruiter visibility, and engagement |
| **writing-beats** | `skills/social-media/writing-beats` | MIT | Writing, exploit; assemble raw material into a journey of beats, grounding each term before a beat leans on it. |
| **writing-fragments** | `skills/social-media/writing-fragments` | MIT | Writing, explore: mine raw fragments, no structure yet. |
| **writing-shape** | `skills/social-media/writing-shape` | MIT | Writing, exploit: shape raw material into an article, paragraph by paragraph. |
| **x-autoposting** | `skills/social-media/x-autoposting` | unverified (metadata only) | Rules, copywriting frameworks, DOM automation patterns, and media specifications for publishing high-retention technical posts and videos to X (Twitter) for @Abrarakhunji. |

<a id="media"></a>

## Video, Motion & Generative Media

`skills/media` — Programmatic video, motion design, canvas, and generative art.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **canvas** | `skills/media/canvas` | unverified (metadata only) | A Codex Canvas is a live React app that the user can open beside the chat. You MUST use a canvas when the agent produces a standalone analytical artifact — quantitative analyses, billing investigations, security audits,… |
| ★ **hyperframes** | `skills/media/hyperframes` | Apache-2.0 | Read first to make, edit, animate or render any video with HyperFrames (HTML rendered to video), including launch films, explainers, music videos, charts, maps, vertical clips, title cards, captions and overlays. Holds … |
| ★ **media-use** | `skills/media/media-use` | Apache-2.0 | Get or make any media for a HyperFrames video - music, sound effects, images, icons, logos, voiceover, avatar and generated video, transcripts, cutouts, colour grades and looks - with HeyGen or free local tools, and mix… |
| ★ **motion-reel** | `skills/media/motion-reel` | unverified (metadata only) | Produce a beat-synced product launch reel / showreel / promo video in code. The pipeline captures a product URL's real brand assets, writes a style guide, measures the beat grid, and gets a shotlist approved. It then bu… |
| **algorithmic-art** | `skills/media/algorithmic-art` | Apache-2.0 (metadata only) | Creating algorithmic art using p5.js with seeded randomness and interactive parameter exploration. Use this when users request creating art using code, generative art, algorithmic art, flow fields, or particle systems. … |
| **cartoon-3d-short** | `skills/media/cartoon-3d-short` | MIT | Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-fiel… |
| **hyperframes-cli** | `skills/media/hyperframes-cli` | Apache-2.0 | The HyperFrames CLI by job - scaffold, check, look at frames, edit the timeline, preview, render locally or in the cloud, publish, project history - plus reading its JSON and recovering from build or render failures. |
| **hyperframes-registry** | `skills/media/hyperframes-registry` | Apache-2.0 | About 450 ready-made HyperFrames blocks and components installed as editable source - transitions, overlays, titles, kinetic type, captions, charts, map overlays, 3D, camera moves. Use it before hand-building any named … |
| **motion-film-studio** | `skills/media/motion-film-studio` | MIT | Run any motion graphics or launch video project from brief to finished MP4, and choose between eight very different art directions. Use whenever the user asks for a launch video, product film, promo, showreel, explainer… |
| **motion-isometric-machine** | `skills/media/motion-isometric-machine` | MIT | Make a motion graphics film in the Isometric machine direction: the product as a working factory line seen from one fixed parallel angle. Use for launch videos, product films, promos, brand films and social ads when the… |
| **motion-liquid** | `skills/media/motion-liquid` | MIT | Make a motion graphics film in the Liquid direction: one body of colour that splits, joins and floods the frame. Use for launch videos, product films, promos, brand films and social ads when the user asks for Liquid, or… |
| **motion-night-studio** | `skills/media/motion-night-studio` | MIT | Make a motion graphics film in the Night studio direction: a real 3D object in the dark, revealed only by moving light. Use for launch videos, product films, promos, brand films and social ads when the user asks for Nig… |
| **motion-one-line** | `skills/media/motion-one-line` | MIT | Make a motion graphics film in the One line direction: a single stroke that draws the entire film and never lifts. Use for launch videos, product films, promos, brand films and social ads when the user asks for One line… |
| **motion-paper-theatre** | `skills/media/motion-paper-theatre` | MIT | Make a motion graphics film in the Paper theatre direction: a pop-up stage cut from card, animated by hand at 12 drawings a second. Use for launch videos, product films, promos, brand films and social ads when the user … |
| **motion-print-riot** | `skills/media/motion-print-riot` | MIT | Make a motion graphics film in the Print riot direction: two inks, coarse dots, torn paper and cut-out letters at 8 frames a second. Use for launch videos, product films, promos, brand films and social ads when the user… |
| **motion-single-take** | `skills/media/motion-single-take` | MIT | Make a motion graphics film in the Single take direction: one product screen in real space, filmed as one unbroken camera move. Use for launch videos, product films, promos, brand films and social ads when the user asks… |
| **motion-type-machine** | `skills/media/motion-type-machine` | MIT | Make a motion graphics film in the Type machine direction: only letters, stretched to fill the frame and cut hard on the beat. Use for launch videos, product films, promos, brand films and social ads when the user asks … |
| **stickman** | `skills/media/stickman` | MIT | Make cinematic stickman story videos as MP4 from code, plus ElevenLabs voiceover scripts, a free built-in open-source voiceover (no ElevenLabs needed), YouTube titles and thumbnail prompts. Use for /stickman or any stic… |
| **visualize** | `skills/media/visualize` | unverified (metadata only) | Use /visualize for creating compact charts, diagrams, or other visuals inline as part of the conversation itself. It chooses among Markdown tables, Mermaid, inline HTML, and other supported in-transcript forms. Use Canv… |

<a id="agent-tooling"></a>

## Agent Tooling & Configuration

`skills/agent-tooling` — Creating, configuring, and operating skills, hooks, rules, subagents, and agent CLIs.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **create-skill** | `skills/agent-tooling/create-skill` | unverified (metadata only) | Create Codex Agent Skills. Use when authoring a new skill or asking about SKILL.md structure. |
| ★ **loop** | `skills/agent-tooling/loop` | unverified (metadata only) | Run a prompt or skill in this session on a recurring or variable interval (e.g. /loop 5m /foo). |
| ★ **sdk** | `skills/agent-tooling/sdk` | unverified (metadata only) | Guide users building apps, scripts, CI pipelines, or automations on top of the Codex SDK - TypeScript (`@cursor/sdk`) or Python (`cursor-sdk` / `cursor_sdk`). Use when the user mentions integrating, installing, or writi… |
| ★ **skill-creator** | `skills/agent-tooling/skill-creator` | Apache-2.0 | Create new skills, modify and improve existing skills, and measure skill performance. Use when users want to create a skill from scratch, edit, or optimize an existing skill, run evals to test a skill, benchmark skill p… |
| ★ **split-to-prs** | `skills/agent-tooling/split-to-prs` | unverified (metadata only) | Split current work into small reviewable PRs. Use when the user asks to split a chat, set of changes, branch, or PR. |
| ★ **writing-skills** | `skills/agent-tooling/writing-skills` | MIT | Use when creating new skills, editing existing skills, or verifying skills work before deployment |
| **automate** | `skills/agent-tooling/automate` | unverified (metadata only) | Use this skill to create Codex Automations. |
| **babysit** | `skills/agent-tooling/babysit` | unverified (metadata only) | Keep a PR merge-ready by triaging comments, resolving clear conflicts, and fixing CI in a loop. |
| **create-hook** | `skills/agent-tooling/create-hook` | unverified (metadata only) | Create Codex hooks. Use when you want to create a hook, write hooks.json, add hook scripts, or automate behavior around agent events. |
| **create-rule** | `skills/agent-tooling/create-rule` | unverified (metadata only) | Create Codex rules for persistent AI guidance. Use when you want to create a rule, add coding standards, set up project conventions, configure file-specific patterns, create RULE.md files, or asks about .cursor/rules/ o… |
| **create-subagent** | `skills/agent-tooling/create-subagent` | unverified (metadata only) | Create custom subagents for specialized AI tasks. Use when you want to create a new type of subagent, set up task-specific agents, configure code reviewers, debuggers, or domain-specific assistants with custom prompts. |
| **migrate-to-skills** | `skills/agent-tooling/migrate-to-skills` | unverified (metadata only) | Convert 'Applied intelligently' Codex rules (.cursor/rules/*.mdc) and slash commands (.cursor/commands/*.md) to Agent Skills format (.cursor/skills/). Use when you want to migrate rules or commands to skills, convert .m… |
| **new-repo** | `skills/agent-tooling/new-repo` | unverified (metadata only) | Create a Codex-hosted repo for the current project and push it. Use when a project has no git remote yet and the user asks to create a repo on Codex, push the project to Codex, or set up a Codex-hosted remote; installs … |
| **onboard** | `skills/agent-tooling/onboard` | unverified (metadata only) | Use /onboard for a focused Codex onboarding flow that learns basic preferences, picks a first goal, and routes the user to the right next action. |
| **origin** | `skills/agent-tooling/origin` | unverified (metadata only) | Install, sign in, update, or repair the origin CLI for repos hosted on Codex (origin.cursor.com). Use when the CLI is missing or outdated, git push/pull fails to authenticate against origin.cursor.com, or the user asks … |
| **rename-chat** | `skills/agent-tooling/rename-chat` | unverified (metadata only) | Rename the current chat to match its focus. Use only when the user invokes /rename-chat. Optional text after the command steers the title. |
| **share** | `skills/agent-tooling/share` | unverified (metadata only) | Save, back up, or share the current project on Codex — creates a repo (a saved, versioned copy that isn't public) even for users who have never used git, handling all setup automatically. Use when the user asks to save,… |
| **shell** | `skills/agent-tooling/shell` | unverified (metadata only) | Runs the rest of a /shell request as a literal shell command. Use only when the user explicitly invokes /shell and wants the following text executed directly in the terminal. |
| **statusline** | `skills/agent-tooling/statusline` | unverified (metadata only) | Configure a custom status line in the CLI. Use when the user mentions status line, statusline, statusLine, CLI status bar, prompt footer customization, or wants to add session context above the prompt. |
| **update-cli-config** | `skills/agent-tooling/update-cli-config` | unverified (metadata only) | View and modify Codex CLI configuration settings in ~/.cursor/cli-config.json. Use when the user wants to change CLI settings, configure permissions, switch approval mode, enable vim mode, toggle display options, config… |
| **update-cursor-settings** | `skills/agent-tooling/update-cursor-settings` | unverified (metadata only) | Modify Codex/VSCode user settings in settings.json. Use when you want to change editor settings, preferences, configuration, themes, font size, tab size, format on save, auto save, keybindings, or any settings.json valu… |
| **writing-for-agents** | `skills/agent-tooling/writing-for-agents` | MIT | Writing documents for agents. Use when creating or editing skills, or modifying AGENTS.md or CLAUDE.md. |

<a id="careers-writing"></a>

## Careers & Writing

`skills/careers-writing` — Resumes, cover letters, interviews, articles, editing, and long-form writing.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **article-writing** | `skills/careers-writing/article-writing` | MIT | Write articles, guides, blog posts, tutorials, newsletter issues, and other long-form content in a distinctive voice derived from supplied examples or brand guidance. Use when the user wants polished written content lon… |

<a id="business-finance"></a>

## Business, Operations & Finance

`skills/business-finance` — Strategy, market research, investors, pricing, supply chain, operations, and personal finance.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **market-research** | `skills/business-finance/market-research` | MIT | Conduct market research, competitive analysis, investor due diligence, and industry intelligence with source attribution and decision-oriented summaries. Use when the user wants market sizing, competitor comparisons, fu… |
| **benchmark-methodology** | `skills/business-finance/benchmark-methodology` | MIT | Score a scoped competitor set into comparable profile cards: nine weighted dimensions (positioning, voice, visual craft, offer packaging, evidence, enterprise-readiness, thought leadership, pricing, client tension) with… |
| **carrier-relationship-management** | `skills/business-finance/carrier-relationship-management` | Apache-2.0 | Manage truckload, LTL, and intermodal carrier portfolios: sourcing and FMCSA vetting, freight rate and fuel-surcharge negotiation, RFPs and routing guides, carrier scorecards, allocation, and renewals. Use when onboardi… |
| **competitive-platform-analysis** | `skills/business-finance/competitive-platform-analysis` | MIT | Use when scoping a competitive landscape — identifying, categorising, and score-filtering a competitor set before any benchmarking begins. Decides who counts as a competitor, which tier they belong to, and which sources… |
| **competitive-report-structure** | `skills/business-finance/competitive-report-structure` | MIT | Assemble scored competitor profile cards (from benchmark-methodology) into a decision-grade competitive report with landscape map, competitor tiers, benchmarking matrix, white-space analysis, strategic recommendations, … |
| **customer-billing-ops** | `skills/business-finance/customer-billing-ops` | MIT | Operate customer billing workflows such as subscriptions, refunds, churn triage, billing-portal recovery, and plan analysis using connected billing tools like Stripe. Use when the user needs to help a customer, inspect … |
| **energy-procurement** | `skills/business-finance/energy-procurement` | Apache-2.0 | Procure electricity and natural gas for commercial and industrial facilities: tariff and rate-schedule optimization, demand-charge mitigation, supplier RFPs, fixed/index/block-and-index hedging, renewable PPA and REC ev… |
| **inventory-demand-planning** | `skills/business-finance/inventory-demand-planning` | Apache-2.0 | Codified demand planning expertise for multi-location retailers: demand forecasting method selection, ABC/XYZ segmentation, safety stock and reorder-point optimization, promotional lift and post-promo dip estimation, an… |
| **investor-materials** | `skills/business-finance/investor-materials` | MIT | Create and update pitch decks, one-pagers, investor memos, accelerator applications, financial models, and fundraising materials. Use when the user needs investor-facing documents, projections, use-of-funds tables, mile… |
| **investor-outreach** | `skills/business-finance/investor-outreach` | MIT | Draft cold emails, warm intro blurbs, follow-ups, update emails, and investor communications for fundraising. Use when the user wants outreach to angels, VCs, strategic investors, or accelerators and needs concise, pers… |
| **logistics-exception-management** | `skills/business-finance/logistics-exception-management` | Apache-2.0 | Codified freight-exception handling expertise for shipment delays, damages, losses, shortages, and carrier disputes, with escalation protocols, carrier-specific behaviors by mode, claims procedures, and eat-the-cost vs … |
| **product-lens** | `skills/business-finance/product-lens` | MIT | Validate the why before building through four product diagnostics — a YC-style product diagnostic that produces PRODUCT-BRIEF.md with a go/no-go recommendation, a founder review scoring product-market-fit signals, a use… |
| **production-scheduling** | `skills/business-finance/production-scheduling` | Apache-2.0 | Codified expertise for production scheduling, job sequencing, line balancing, changeover optimization, and bottleneck resolution in discrete and batch manufacturing. Informed by production schedulers with 15+ years expe… |
| **quality-nonconformance** | `skills/business-finance/quality-nonconformance` | Apache-2.0 | Quality control and non-conformance management for regulated manufacturing (FDA 21 CFR 820, IATF 16949, AS9100): NCR lifecycle and disposition, 5-Why/Ishikawa/fault-tree/8D root cause analysis, CAPA systems, SPC interpr… |
| **returns-reverse-logistics** | `skills/business-finance/returns-reverse-logistics` | Apache-2.0 | Codified expertise for returns authorization, receipt and inspection, disposition decisions, refund processing, fraud detection, and warranty claims management. Informed by returns operations managers with 15+ years exp… |

<a id="legal-compliance"></a>

## Legal & Compliance

`skills/legal-compliance` — Contract drafting and review, privacy, regulatory compliance, and trade rules. Not legal advice.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **customs-trade-compliance** | `skills/legal-compliance/customs-trade-compliance` | Apache-2.0 | Codified customs and trade compliance expertise — HS/HTS tariff classification with GRI rules, commercial invoices and entry documentation, Incoterms 2020, FTA qualification and duty optimization (USMCA, RCEP, FTZs, dra… |
| **esign-field-placement** | `skills/legal-compliance/esign-field-placement` | MIT | Deterministic method for placing signature, date, and text fields in a web e-signature composer through a browser automation session, using a fixed signature page, numeric Location panel coordinates instead of drag, and… |
| **healthcare-phi-compliance** | `skills/legal-compliance/healthcare-phi-compliance` | MIT | Protected Health Information (PHI) and PII compliance patterns for healthcare applications: data classification, row-level access control, tamper-proof audit trails, schema tagging, and common leak vectors such as logs,… |
| **hipaa-compliance** | `skills/legal-compliance/hipaa-compliance` | MIT | HIPAA-specific entrypoint for healthcare privacy and security work. Use when a task is explicitly framed around HIPAA, PHI handling, covered entities, BAAs, breach posture, or US healthcare compliance requirements. |
| **master-agreement-generator** | `skills/legal-compliance/master-agreement-generator` | MIT | Generate review drafts of counterparty master agreements from one template plus a JSON spec, with role-selected clauses and a Schedule A workflow limited to the executed agreement's notice authority. Use when you need r… |

<a id="research-science"></a>

## Research & Science

`skills/research-science` — Literature search, scholarly databases, evidence review, data analysis, and scientific workflows.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **scientific-thinking-literature-review** | `skills/research-science/scientific-thinking-literature-review` | MIT | Systematic literature-review workflow for academic, biomedical, technical, and scientific topics, including search planning, source screening, synthesis, citation checks, and evidence logging. Use when the task is to fi… |
| **deep-research** | `skills/research-science/deep-research` | MIT | Produce cited research reports from multiple web sources using firecrawl and exa MCP tools — plan sub-questions, search and deep-read sources, then synthesize findings with inline citations and confidence levels. Use wh… |
| **scientific-db-openalex-database** | `skills/research-science/scientific-db-openalex-database` | MIT | OpenAlex REST API workflows for cross-disciplinary literature search, DOI/PMID lookup, open-access links, citation counts, and reproducible search logs. Use when a task needs scholarly works from every field (not only b… |
| **scientific-db-pubmed-database** | `skills/research-science/scientific-db-pubmed-database` | MIT | Direct PubMed and NCBI E-utilities search workflows for biomedical literature, MeSH queries, PMID lookup, citation retrieval, and API-backed literature monitoring. Use when a task needs biomedical literature from PubMed… |
| **scientific-db-uspto-database** | `skills/research-science/scientific-db-uspto-database` | MIT | USPTO patent and trademark data workflow for official record lookup, PatentSearch queries, TSDR checks, assignment data, and reproducible IP research logs. Use when a task needs official United States patent or trademar… |
| **scientific-pkg-gget** | `skills/research-science/scientific-pkg-gget` | MIT | gget CLI and Python workflow for quick genomic database queries, sequence lookup, BLAST-style searches, enrichment checks, and reproducible bioinformatics evidence logs. Use when a task needs quick bioinformatics lookup… |
| **scientific-thinking-scholar-evaluation** | `skills/research-science/scientific-thinking-scholar-evaluation` | MIT | Structured scholarly-work evaluation for papers, proposals, literature reviews, methods sections, evidence quality, citation support, and research-writing feedback. Use when evaluating academic or scientific work — pape… |

<a id="office-productivity"></a>

## Office & Productivity

`skills/office-productivity` — Documents, spreadsheets, slides, email, calendars, PDFs, and workspace tools.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **google-workspace-ops** | `skills/office-productivity/google-workspace-ops` | MIT | Operate across Google Drive, Docs, Sheets, and Slides as one workflow surface for plans, trackers, decks, and shared documents. Use when the user needs to find, summarize, edit, migrate, or clean up Google Workspace ass… |
| **jira-integration** | `skills/office-productivity/jira-integration` | MIT | Retrieves Jira tickets, analyzes requirements, updates ticket status, adds comments, or transitions issues via MCP or direct REST API patterns. |
| **nutrient-document-processing** | `skills/office-productivity/nutrient-document-processing` | MIT | Process, convert, OCR, extract, redact, sign, and fill documents using the Nutrient DWS API. Works with PDFs, DOCX, XLSX, PPTX, HTML, and images. Use when converting, OCRing, extracting from, redacting, signing, or fill… |
| **visa-doc-translate** | `skills/office-productivity/visa-doc-translate` | MIT | Translate visa document images (bank deposit, employment, income, and retirement certificates; HEIC, PNG, or JPG) into English via OCR and produce a bilingual PDF pairing the original image with a formatted certified-st… |

<a id="marketing-sales"></a>

## Marketing & Sales

`skills/marketing-sales` — Campaigns, brand voice, content systems, SEO, lead research, and sales outreach.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **marketing-campaign** | `skills/marketing-sales/marketing-campaign` | MIT | End-to-end marketing campaign planning and execution. Covers audience research, positioning, campaign angle definition, landing page copy, email sequences, social posts, ad copy, short-form video scripts, and content ca… |
| **brand-discovery** | `skills/marketing-sales/brand-discovery` | MIT | Run a structured, resumable multi-session brand identity interview across 8 modules (purpose, positioning, audience, personality, voice, narrative, founder tension) using laddering, 5 Whys, and projective techniques, pe… |
| **brand-voice** | `skills/marketing-sales/brand-voice` | MIT | Build a source-derived writing style profile from real posts, essays, launch notes, docs, or site copy, then reuse that profile across content, outreach, and social workflows. Use when the user wants voice consistency w… |
| **content-engine** | `skills/marketing-sales/content-engine` | MIT | Create platform-native content systems for X, LinkedIn, TikTok, YouTube, newsletters, and repurposed multi-platform campaigns. Use when the user wants social posts, threads, scripts, content calendars, or one source ass… |
| **crosspost** | `skills/marketing-sales/crosspost` | MIT | Multi-platform content distribution across X, LinkedIn, Threads, and Bluesky. Adapts content per platform using content-engine patterns. Never posts identical content cross-platform. Use when the user wants to distribut… |
| **lead-intelligence** | `skills/marketing-sales/lead-intelligence` | MIT | AI-native lead intelligence and outreach pipeline. Replaces Apollo, Clay, and ZoomInfo with agent-powered signal scoring, mutual ranking, warm path discovery, source-derived voice modeling, and channel-specific outreach… |

<a id="3d-games"></a>

## 3D, Games & Real-Time

`skills/3d-games` — Blender modeling, rigging, texturing, rendering and export, and game development.

| Skill | Path | License | What it does |
| :--- | :--- | :--- | :--- |
| ★ **blender-core** | `skills/3d-games/blender-core` | MIT | Foundation for any Blender 5.2+ task an agent drives - running bpy via MCP (live) or headless CLI, context overrides, locale-safe node lookup, enum discovery, 5.x API changes, verification. Use first for any Blender, bp… |
| ★ **blender-workflow-recipes** | `skills/3d-games/blender-workflow-recipes` | MIT | End-to-end Blender 5.3 playbooks chaining the blender-* skills with QA gates - game props (mid-poly, high-to-low), game characters (sculpt/AI mesh to rigged, animated export), Roblox props/accessories/avatars, AI or dow… |
| **blender-addon-development** | `skills/3d-games/blender-addon-development` | MIT | Write Blender 5.3 add-ons as extensions - blender_manifest.toml, operators/panels/menus/property groups/preferences, bpy.props rules after 5.0, undo/redo, modal and timer patterns, gpu drawing (no bgl), bundling Python … |
| **blender-animation** | `skills/3d-games/blender-animation` | MIT | Animation in Blender 5.3 - slotted/layered actions and the channelbag API, Python keyframing, F-curves, game loops with pop/hitch checks, NLA clips, pose library, mocap/BVH/Mixamo retargeting with auto bone maps, baking… |
| **blender-asset-qa** | `skills/3d-games/blender-asset-qa` | MIT | Mandatory review gate for any mesh or asset created or edited in Blender. Detects z-fighting, floating/detached parts, inverted or inconsistent normals, non-manifold/open geometry, degenerate faces, duplicate verts, n-g… |
| **blender-character-rigging** | `skills/3d-games/blender-character-rigging` | MIT | Character rigging in Blender 5.3 - Rigify metarig fit/generate, bone naming/roll/collections, DEF/MCH/control layers, IK/FK, robust skinning (heat + proxy fallback), weight-painting rules, correctives, engine game skele… |
| **blender-clothing** | `skills/3d-games/blender-clothing` | MIT | Game clothing in Blender 5.3 - garments from body regions (ease offset, thickness), skin-weight transfer, hiding covered body faces, cloth-sim draping for folds, body-morph shape keys on garments, layered clothing, pose… |
| **blender-environment-kits** | `skills/3d-games/blender-environment-kits` | MIT | Game environments in Blender 5.3 - terrain from noise or heightmaps (erosion, terraces, play areas, slope/height materials, 16-bit heightmaps + splat maps for UE/Unity), biome scatter by slope/height/mask with Poisson s… |
| **blender-export-pipelines** | `skills/3d-games/blender-export-pipelines` | MIT | Export from Blender 5.3 with verified presets - Roblox (FBX/glTF, cages, R15, SurfaceAppearance), Unity (FBX, Humanoid), Unreal (FBX skeletal, Nanite, UCX), Godot/web (GLB, meshopt/Draco, WebP), USD. Scale/axes, smoothi… |
| **blender-facial-shapekeys** | `skills/3d-games/blender-facial-shapekeys` | MIT | Facial rigs and shape keys in Blender 5.3 - ARKit 52 blendshapes, visemes for lip-sync, sculpting expressions, splitting symmetric shapes into Left/Right, mirroring, corrective and combination shapes, drivers and contro… |
| **blender-game-optimization** | `skills/3d-games/blender-game-optimization` | MIT | Optimize Blender assets for real-time engines - triangle/material/texture/bone budgets per platform (mobile, Roblox, web, VR, console, PC), LOD chains, decimation modes, mesh cleanup, draw-call reduction (material mergi… |
| **blender-geometry-nodes** | `skills/3d-games/blender-geometry-nodes` | MIT | Geometry Nodes in Blender 5.3 - fields, domains, attributes, instancing, zones (simulation/repeat/for-each), closures/bundles, lists, SDF grids, node tools, baking, plus a JSON-to-node-tree builder and socket inspector.… |
| **blender-hair-grooming** | `skills/3d-games/blender-hair-grooming` | MIT | Hair and fur in Blender 5.3 - hair curves on a surface, guides + interpolated children with the bundled hair node assets (clump, curl, noise, droop), density masks, Principled Hair BSDF (melanin), Curves Sculpt combing,… |
| **blender-hardsurface-modeling** | `skills/3d-games/blender-hardsurface-modeling` | MIT | Hard-surface and prop modeling in Blender 5.3 - blockout-to-detail flow, non-destructive modifier stacks (Mirror, Boolean Exact/Manifold, Bevel, Weighted Normal, Smooth by Angle), mid-poly vs subdivision vs high-to-low … |
| **blender-lighting-lookdev** | `skills/3d-games/blender-lighting-lookdev` | MIT | Lighting, cameras and look-dev in Blender 5.3 - studio 3-point and product lighting, HDRI environments, sun/sky exteriors, interiors, light linking, physically based light units, camera focal lengths/composition/DOF, cy… |
| **blender-motion-state-inspection** | `skills/3d-games/blender-motion-state-inspection` | MIT | Inspects Blender characters, rigs, poses, animation retargeting, ground contact, facing direction, or model-vs-motion alignment where screenshots alone are not enough. |
| **blender-pbr-materials** | `skills/3d-games/blender-pbr-materials` | MIT | Physically based materials in Blender 5.3 - metal/roughness rules, Principled BSDF inputs, color spaces (sRGB vs Non-Color), measured albedo/F0 values, texture-set auto-wiring, ORM channel packing, DirectX vs OpenGL nor… |
| **blender-pipeline-automation** | `skills/3d-games/blender-pipeline-automation` | MIT | Automate Blender 5.3 at scale - headless CLI flags, batch convert/inventory/run-any-skill-script over folders of .blend/.fbx/.glb/.obj/.usd, sharding, bpy pip module, library linking, path management, render-farm and CI… |
| **blender-rendering** | `skills/3d-games/blender-rendering` | MIT | Render with Blender 5.3 Cycles/EEVEE/Workbench - quality presets, GPU setup, adaptive sampling, denoising, light paths, color management (AgX, Khronos PBR Neutral, ACES), PNG/EXR/MP4 output, passes, the 5.0 compositor A… |
| **blender-retopology-uv** | `skills/3d-games/blender-retopology-uv` | MIT | Retopology and UVs in Blender 5.3 - auto retopo (Quadriflow, Decimate, planar), deformation edge flow, seams, unwrap (Angle Based, Minimum Stretch, Smart), pixel-margin packing, texel density measure/set, lightmap UV2, … |
| **blender-scene-setup** | `skills/3d-games/blender-scene-setup` | MIT | Set up and audit Blender scenes the way studios do - units and real-world scale, collection layout, naming conventions (SM_/SK_/T_/M_), origins, linking vs appending, library overrides, asset libraries and catalogs, col… |
| **blender-sculpting** | `skills/3d-games/blender-sculpting` | MIT | Sculpting in Blender 5.3 - base-to-detail workflow, voxel remesh, dyntopo, multires, 5.x brush types, masks/face sets, symmetry, plus headless-safe procedural ops for agents (remesh, symmetrize, multires, inflate, noise… |
| **blender-simulation** | `skills/3d-games/blender-simulation` | MIT | Physics in Blender 5.3 - rigid bodies (density mass, shapes, bake to keys), classic cloth presets and pinning, new node-based Cloth/Hair Dynamics (XPBD, Collider, effectors), Mantaflow fluids, hair curves, GN simulation… |
| **blender-stylized-npr** | `skills/3d-games/blender-stylized-npr` | MIT | Stylized / NPR looks in Blender 5.3 - toon and cel shading (bands, shadow tint, rim, hard specular), anime faces with custom normals, inverted-hull outlines with smoothed outline normals for game engines, Line Art and F… |
| **blender-texture-baking** | `skills/3d-games/blender-texture-baking` | MIT | Bake texture maps in Blender 5.3 Cycles - high-to-low normal maps with cage/extrusion, AO, curvature, ID, thickness, base color/roughness/metallic from procedurals, ORM packing, OpenGL vs DirectX, margins, GPU baking, f… |
| **blender-texturing** | `skills/3d-games/blender-texturing` | MIT | Texture authoring in Blender 5.3 - smart-material layers (edge wear, cavity grime, dust, rust, roughness breakup) from curvature/AO masks, z-fight-safe decal and sticker placement, trim sheets, tiling + vertex-color ble… |
| **blender-time-of-day** | `skills/3d-games/blender-time-of-day` | MIT | Time of day and atmosphere in Blender 5.3 - measured sky + sun for dawn, morning, noon, golden hour, sunset, blue hour, overcast, night/moonlight with stars and city glow, exposure balance, height fog from visibility, g… |
| **blender-video-editing** | `skills/3d-games/blender-video-editing` | MIT | Video in Blender 5.3 - Video Sequencer edits from Python (clips, image sequences, crossfades, titles, music fades, proxies, color management, H.264/AAC output) and motion tracking (feature detection, camera solve, scene… |
| **blender-weather-fx** | `skills/3d-games/blender-weather-fx` | MIT | Weather effects in Blender 5.3 - looping Geometry Nodes rain, snow, dust, ash and embers with ground hits and splashes, wet surfaces, puddles with animated ripples, wall streaks, snow cover (shader + real snow geometry)… |
| **godot-patterns** | `skills/3d-games/godot-patterns` | MIT | Idiomatic Godot 4 GDScript patterns - static typing, scene and node design, signals, resources, autoloads, input, and lifecycle safety. Use when writing or reviewing GDScript, designing scenes, or deciding where game st… |
| **godot-testing** | `skills/3d-games/godot-testing` | MIT | Testing Godot 4 GDScript projects - a zero-dependency headless check scene, gdUnit4 and GUT suites, scene-runner tests, signal assertions, and CI commands. Use when adding tests to a Godot project, setting up CI, or pro… |

