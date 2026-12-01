# Naming

The project is **KnackHound**: a knack is a skill, and the hound finds the right one for the task. It was previously called SkillKit. The unscoped `skillkit` npm name belongs to an unrelated CLI (rohitg00/skillkit), which made a distinct name necessary.

| Surface | Name |
| --- | --- |
| npm package and CLI | `knackhound` |
| Remote client package | `knackhound-client` |
| MCP server | `knackhound` |
| Repository | [abrar225/KnackHound](https://github.com/abrar225/KnackHound) |
| Animation catalog | Motion Playbook (unchanged) |

On 1 December 2026 the npm registry returned 404 for `knackhound` and `knack-hound`, GitHub returned 404 for the `knackhound` account, and the registry RDAP services returned 404 for `knackhound.com`, `.dev`, `.ai`, `.sh` and `.io`. These checks show availability at the time of the request. They do not reserve a name or establish trademark clearance.

Deployments configured before the rename may still set `SKILLKIT_SITE_URL`, `SKILLKIT_ORIGIN` or `SKILLKIT_UPSTREAM_SEARCH`. The code reads the `KNACKHOUND_*` names first and falls back to the old ones.

Earlier candidates (Briefloom, Cuefolio, Taskweft, and the directions in `site/PRODUCT_NAMES.md`) were not adopted.
