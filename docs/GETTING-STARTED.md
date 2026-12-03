# Getting Started

The repository is a catalog plus a CLI. Skills live in `skills/<domain>/<skill>/`, the generated index is `registry/skills.json`, and `bin/knackhound.js` browses, searches, scans, validates, and exports them.

Nothing here needs a build step or install to read. The CLI runs on Node 18 or newer and has no dependencies.

## Start with a task

Connect MCP and give your agent a normal task brief, or run the CLI router directly. [Setup and worked examples](WORKFLOWS.md).

```bash
node bin/knackhound.js find "Redesign my portfolio website"
```

## Browse

```bash
node bin/knackhound.js stats                 # totals and license breakdown
node bin/knackhound.js domains               # 14 domains with counts
node bin/knackhound.js list                  # every skill, grouped
node bin/knackhound.js list engineering-ops  # one domain
node bin/knackhound.js list --featured       # the curated shortlist
```

## Search

```bash
node bin/knackhound.js search "dead code"
node bin/knackhound.js search playwright
node bin/knackhound.js info engineering-ops/code-review
```

Search covers skill IDs, names, descriptions, and capabilities, then repeats the query against the resource catalog.

For agent integrations, `search <query> --json` always returns an object with `query`, `skills`, and `resources`. Both result arrays are present even when empty; resource matches are included in JSON as well as human-readable output.

## Recommend skills for a project

```bash
cd ~/code/my-app
node ~/Desktop/KnackHound/bin/knackhound.js scan
```

`scan` reads `package.json`, selected framework and project config files. It recommends skills that exist in this registry, and prints the export command for the list.

## Install into an agent

Skills are plain directories with a `SKILL.md`, so installing means placing the directory where your agent looks for skills.

| Agent | Default location | Command |
| :--- | :--- | :--- |
| Claude Code | `.claude/skills/` | `node bin/knackhound.js export --target claude --ids domain/skill` |
| Cursor | `.cursor/skills/` | `node bin/knackhound.js export --target cursor --ids domain/skill` |
| Antigravity project | `.agents/skills/` | `node bin/knackhound.js export --target antigravity --ids domain/skill` |
| Agents CLI convention | `.agents/skills/` | `node bin/knackhound.js export --target agents --ids domain/skill` |

Export copies into the current directory unless you pass `--out`:

```bash
node bin/knackhound.js export --target claude --ids orchestrator/gravitas,engineering-ops/tdd --out ~/code/my-app
```

Existing directories are compared with the catalog. Exact copies are retained and verified; differing directories are skipped without being counted as verified installs. Pass `--force` to replace a selected directory completely, including removing obsolete files. Unrelated skill directories are preserved. Exports reject symlink destinations and source/destination overlap.

Every export writes a version 2 `knackhound.export.json`. Its `skills` array lists only tracked directories whose names, file types, permissions, and bytes match the current catalog. Earlier tracked installs are rechecked and preserved in that list when they still match. `verified` records their SHA-256 tree digests; `requestedSkills`, `written`, `retained`, `skipped`, and `unverified` distinguish this run's selections and results from verified installed contents. The manifest describes the check at export time; later user edits can change those contents. Pass `--json` to receive the same manifest on stdout.

### One skill, curated or community: `add`

Available from a repository checkout now, and in the npm package from version 0.1.0.

```bash
node bin/knackhound.js add frontend/frontend-design                      # .agents/skills/frontend-design
node bin/knackhound.js add federated/notharshhaa/devops-skills/k8s-review --target claude
```

`add` installs one skill into the skills-CLI layout. Curated skills go through `export`, with the same checks and manifest. Community (`federated/…`) skills are fetched from their pinned upstream commit and must match their reviewed SHA-256; the folder gets a `KNACKHOUND_SOURCE.json` with the repository, commit, license and a hash per file. Bundled scripts are left out unless you pass `--include-scripts` after reviewing them, and are never made executable. Metadata-only skills are refused with a link to read them upstream. `--force` replaces only a folder that KnackHound installed for the same skill.

### Installed from npm

The npm package leaves out large binary assets of vendored skills (about 38 MB). Each one is recorded with a SHA-256 in its skill's `SOURCE.json`; `export`, `add` and archives fetch the missing files from the pinned upstream commit, verify them, and keep them in `~/.cache/knackhound` (or `$KNACKHOUND_CACHE`). To prepare an offline machine, run `knackhound fetch --all` once while online.

You can also copy a single skill by hand:

```bash
cp -R skills/engineering-ops/tdd ~/code/my-app/.claude/skills/
```

## Verify the catalog

```bash
python3 scripts/build-registry.py   # regenerate from disk
npm run validate                    # fail on drift, broken paths, bad URLs
npm run docs                        # regenerate docs/SKILLS.md, docs/RESOURCES.md, notices
```

`validate` exits non-zero when a registry entry points at a missing directory, `SKILL.md` is missing, a `SOURCE.json` is absent, IDs or display names collide, counts disagree with disk, or a resource URL is not HTTPS. Warnings cover unverified licenses, a skill without frontmatter, and duplicate upstream names that are disambiguated in the registry.

## Read a skill correctly

Load only the `SKILL.md` needed for the task. Many skills have supporting folders (`references/`, `rules/`, `scripts/`, `templates/`, `prompts/`) that the skill body points at. Read those only when the body tells you to.

The frontmatter `description` is the activation contract. If a request does not match it, the skill is probably the wrong tool.
