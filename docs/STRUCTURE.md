# Repository Structure

```
KnackHound/
├── bin/knackhound.js          CLI: list, search, info, domains, resources, scan, validate, export, stats
├── bin/mcp-server.js           stdio MCP tools and startup prompt
├── lib/                        shared routing, skill-file reading, and export layout
├── workflows/routes.json       task routes, existing skill IDs, resources, and stage checks
├── registry/
│   ├── skills.json             generated index of every skill on disk (source of truth for tooling)
│   ├── domains.json            domain taxonomy with counts and flagship skills
│   └── resources.json          generated aggregate of every resource entry
├── resources/*.json            hand-curated resource sources, one file per category
├── skills/<domain>/<skill>/    SOURCE.json plus skill files when permitted
├── catalog/counts.json         generated CLI and site release identity and counts
├── scripts/
│   ├── import-manifest.json    reproducible source-to-destination map for every vendored skill
│   ├── import-skills.py        clones upstream repos, copies skills verbatim, writes SOURCE.json
│   ├── build-registry.py       regenerates the three registry files from disk
│   ├── build-docs.js           regenerates docs/SKILLS.md, docs/RESOURCES.md, THIRD_PARTY_NOTICES.md
│   ├── release.cjs             derives the npm allowlist and checks the release identity
│   ├── check-package.cjs       inspects npm archive contents and tests an isolated installation
│   └── validate-registry.js    checks registries against disk, licenses, counts, and URLs
├── docs/                       human documentation plus generated catalogs
├── llms.txt                    generated task map for URL-reading assistants
├── bin/http-server.js          remote MCP and read-only task API
├── AGENTS.md                   operating rules for agents working in this repo
├── CLAUDE.md                   Claude Code entry point
├── .cursorrules                Cursor entry point
└── THIRD_PARTY_NOTICES.md      upstream projects, commits, licenses, and unverified entries
```

## What counts as a skill

A full skill contains `SKILL.md`, usually with YAML frontmatter for the name, description and other metadata. The body is the instruction set the agent loads. Unresolved records contain only `SOURCE.json`. Delivery also requires [license evidence](LICENSING.md).

Supporting files are optional and stay inside the skill directory:

| Folder | Purpose |
| :--- | :--- |
| `references/` | long-form source material the skill points at |
| `rules/` | granular rule files loaded on demand |
| `scripts/` | executable helpers the skill tells the agent to run |
| `assets/` | images, fonts, or fixtures |
| `templates/`, `prompts/` | scaffolds and prompt fragments |
| `evals/` | test assertions, present only in some original skills |

`SOURCE.json` is required in this repository and is not part of the upstream skill format. It records origin, license, upstream repository, path, and commit. The build script fails without it.

## What counts as a resource

Resources are links, not vendored code. Each entry in `resources/*.json` has an `id`, `name`, `url`, `type`, `pricing`, `license`, `description`, `why`, and `tags`. The build script adds `category` from the filename and refuses entries without `id` or `url`.

Resources exist for material that cannot be vendored responsibly: paid products, unlicensed repositories, living documentation, and tools that change faster than a copy would.

## Domains

| Domain | Scope |
| :--- | :--- |
| `orchestrator` | Routing, requirements grilling, multi-agent coordination, context control, reliability rules |
| `planning` | PRDs, specs, tickets, implementation plans, brainstorming |
| `architecture` | Codebase design, domain modeling, ADRs, interface boundaries, knowledge graphs |
| `engineering-ops` | TDD, debugging, review, verification, migrations, performance, dead-code cleanup |
| `ui-ux` | Visual hierarchy, design tokens, accessibility, motion, critique |
| `frontend` | React, Next.js, Three.js, browser APIs, performance |
| `mobile` | Flutter, React Native, SwiftUI |
| `backend-api` | API contracts, MCP servers, Postgres, ORMs, dbt |
| `security-bug-bounty` | Security review, hardening, reverse engineering, recon |
| `automations` | Browser control, web app testing, DevTools inspection |
| `scraping-leads` | Search visibility, lead enrichment, cold outreach |
| `social-media` | Human-sounding writing, platform formatting, publishing |
| `media` | Programmatic video, motion design, canvas, generative art |
| `agent-tooling` | Skills, hooks, rules, subagents, agent CLI configuration |
| `careers-writing` | Career materials, interviews, writing and editing |
| `business-finance` | Strategy, pricing, operations and finance |
| `legal-compliance` | Contracts, privacy and regulatory compliance |
| `research-science` | Literature search, evidence review and data analysis |
| `office-productivity` | Documents, spreadsheets, slides and workspace tools |
| `marketing-sales` | Campaigns, brand voice, lead research and outreach |
| `3d-games` | Modeling, rigging, rendering and game development |

Domains are declared once in `scripts/build-registry.py`. Adding one means adding an entry there and a directory under `skills/`, then rebuilding.

## Generated versus handwritten

Generated and safe to overwrite:

- `registry/skills.json`, `registry/domains.json`, `registry/resources.json`
- `docs/SKILLS.md`, `docs/RESOURCES.md`
- `THIRD_PARTY_NOTICES.md`, `llms.txt`
- `catalog/counts.json`, `catalog/search-index/`, the npm file allowlist and package description

Handwritten and safe to edit:

- local metadata in `skills/` (treat vendored skills as read-only)
- `resources/*.json`
- `docs/GETTING-STARTED.md`, `docs/STRUCTURE.md`, `docs/ADDING-A-SKILL.md`, `docs/ADDING-A-RESOURCE.md`, `docs/LICENSING.md`
- `README.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules`
- `bin/`, `scripts/`, `lib/`, `workflows/`
