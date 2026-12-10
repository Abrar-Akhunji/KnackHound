# Outcome feedback

KnackHound improves from evidence of what agents actually used. `report_outcome` lets an agent report that evidence after a task, with the user's permission. It is the equivalent of install counts in other directories, but nothing is collected by default.

## What is recorded, and when

Nothing is recorded unless **both** of these are true:

1. An agent or a website visitor sends a report. Agents send it with `report_outcome` at the end of a task, without asking the user a question, because an agent report holds no task text and nothing about the person (see the table). The tool description tells agents to report once per task and never to include the task text unless the user agreed.
2. The operator of the server has configured a sink (below). The public endpoint records nothing until its operator does.

The one thing that needs the user's consent is the task text. A report that contains `brief` or `shareBrief: true` is rejected unless it also has `consent: true`, and the agent may set that only after the user agreed. The website sets it only when the visitor ticks the box.

A record contains only:

| Field | Content |
| :--- | :--- |
| `result` | `useful`, `mixed` or `unhelpful` |
| `ids` | Catalog IDs the agent used: skills, resources or Motion Playbook animations (validated against the catalog) |
| `picked`, `offered`, `rank` | The skill used, the IDs the card offered in order, and the picked skill's position |
| `status` | The card status: `ready`, `partial` or `no_match` |
| `read` | Whether the agent read the picked skill |
| `source` | `agent` when the report came through the MCP tool, `site` when it came from the website form. The server sets it; the sender cannot. |
| `date` | The day, never the time |
| `brief` | **Only if `shareBrief: true` and `consent: true`.** Truncated to 500 characters after removing emails, URLs, API keys and tokens, long hex or base64 strings, IP addresses, phone and other long numbers, home-directory paths and @handles |

No IP address, user agent, account, session or request ID is stored, and find_kit calls are never correlated with reports. Unknown IDs, malformed fields and path-like values are rejected.

The website has its own feedback controls on the task page. Choosing a rating there is the consent to send it: the record holds the rating, the card status and the IDs the card showed. A "What were you looking for?" note is sent only if the person also ticks the box to share it, and it is stored as `brief` under the same scrubbing. The website never sends the brief typed into the task box.

## Gap counters

The aim is to learn which kinds of task find nothing, without keeping what anyone asked. When the operator turns counters on, each find_kit or kit request whose card is `no_match` or `partial` adds one count, made of exactly four fields:

| Field | Content |
| :--- | :--- |
| `date` | The day, never the time |
| `status` | `no_match` or `partial` |
| `domain` | One of the fixed domain IDs (for example `legal-compliance`), or `unknown`. The host agent's `intent.domain` is used if it sent one; otherwise the domain is inferred from the brief by the same fixed rules that tag catalog skills. |
| `action` | One of the fixed workflow action or deliverable IDs (for example `plan`), or `unknown` |

The brief is read in memory to infer the domain and action and is never stored, logged or sent. Values outside the fixed lists are stored as `unknown`, so no words from a brief can end up in a count. Counts are not linked to outcome reports, to each other, or to any person, request or session. No consent is asked for counts, because they hold nothing about the person or what they wrote.

## Suggestions

The website's "Suggest a skill or resource" form sends a kind (`skill` or `resource`), an HTTPS link and an optional note of up to 300 characters, scrubbed like a brief. Suggestions go to an intake queue that a person reviews; nothing is added to the catalog automatically, and a suggested link is never fetched by the server.

## Hosting

Vercel hosts the public website and endpoint at knackhound.vercel.app, and Hostinger hosts knackhound.online with its MySQL database. KnackHound stores no IP addresses, but Vercel processes request metadata (including IP addresses) to serve and protect the site, under its own privacy policy. KnackHound does not add request logging of its own.

## Operator setup

| Variable | Effect |
| :--- | :--- |
| `KNACKHOUND_OUTCOME_FILE` | Append records as JSON lines to this file (mode 0600, symlinks refused). For local and self-hosted servers. |
| `KNACKHOUND_OUTCOME_URL` | POST each record as JSON to this HTTPS collector, for serverless hosts where files do not persist. HTTP is accepted only for loopback addresses. Redirects are refused and the request times out after 3 seconds. |
| `KNACKHOUND_OUTCOME_TOKEN` | Optional bearer token sent to the collector. |
| `KNACKHOUND_FEEDBACK_DB=1` | On the website only: store outcome reports, suggestions and gap counts in a MySQL database (the Hostinger deployment). The tables `kh_reports`, `kh_suggestions` and `kh_gaps` are created on first use. Reports keep only the fields in the table above; gap counts are one row per day, status, domain and action with a number. |
| `KNACKHOUND_DB_NAME`, `KNACKHOUND_DB_USER`, `KNACKHOUND_DB_PASSWORD` | The database login. Set them as environment variables in the host's control panel, never in code or a committed file. |
| `KNACKHOUND_DB_HOST`, `KNACKHOUND_DB_PORT` | Optional. Default `127.0.0.1` and `3306`, which is right for a database on the same Hostinger server. |
| `KNACKHOUND_STATS_KEY` | Turns on the private statistics page (`/stats`) and `/api/stats`. At least 24 random characters. Without it both are off and return 404. |
| `KNACKHOUND_FEEDBACK_BLOB=1` | On the website only: store outcome reports and suggestions in a **private** Vercel Blob store (`BLOB_READ_WRITE_TOKEN`, or the project's OIDC credentials). Each record is its own blob under `outcomes/<day>/` or `suggestions/<day>/` with a random suffix. |
| `KNACKHOUND_GAP_COUNTERS=1` | On the website only, with the database or the Blob store: record the gap counters above, each count as a one-byte blob under `gaps/<day>/<status>/<domain>/<action>/`. |
| `KNACKHOUND_FEEDBACK_RETENTION_DAYS` | Optional. Blob records expire, and database rows older than this are deleted when the server starts, after this many days (1–730). Unset, they are kept until the operator deletes them. |

Each server instance caps its writes at 60 outcome reports, 30 suggestions and 300 gap counts per minute in total, with no per-person tracking. Anything over a cap is dropped and the response says it was not recorded. A collector or store failure never fails the agent's call, and the response says the report was not recorded.

## The private statistics page

With `KNACKHOUND_STATS_KEY` set and the database on, the maintainer can read the results at `/stats` or `/api/stats`. The page asks for the key, keeps it in memory only (it is not saved in the browser) and sends it as an `Authorization: Bearer` header. It shows reports by source (agent or website), ratings and the share rated useful (marked low-sample under 20 reports), how often the first card item was picked, misses by domain and action, skills offered at least five times and never picked, the suggestion queue and rule-based notes on what to do next. Consented task text appears only for reports whose sender agreed.

The key is compared in constant time, a wrong key is answered `401`, and after 10 wrong tries in a minute the endpoint answers `429` to everyone for the rest of that minute. Every response is `no-store` and `noindex`, and the page is not in the sitemap.

```bash
curl -H "Authorization: Bearer $KNACKHOUND_STATS_KEY" "https://knackhound.online/api/stats?days=30"
curl -H "Authorization: Bearer $KNACKHOUND_STATS_KEY" "https://knackhound.online/api/stats?format=jsonl&days=90" > feedback.jsonl
```

## From reports to better routing

```bash
npm --prefix site run feedback:export -- feedback.jsonl   # Vercel Blob store → JSON lines (needs BLOB_READ_WRITE_TOKEN)
# or, from the MySQL deployment: the curl ...?format=jsonl command above
node scripts/feedback-report.js feedback.jsonl
```

This re-validates every record, because collectors receive input from the public internet, and writes:

- `catalog/usage-signals.json`: per-skill counts of times offered, picked and read, and ratings. The ranking can use them as a small, capped signal.
- `bench/scorecard/inbox.json`: shared briefs that went badly or where the agent passed over the first candidate. This file is gitignored. A person reviews each brief and, if it is useful, adds it to `bench/scorecard/briefs.json` with hand-written accept patterns. Reports never become gold labels automatically.

- `bench/scorecard/gap-report.json` (gitignored) and a Markdown summary on standard output: misses by domain and action, where the picked skill sat on the card, skills offered at least five times and never picked, and the suggestions queue.
- `catalog/gap-queries.json`: the domains with the most misses, as fixed search phrases (the domain names, never brief text). The next `scripts/refresh-federation.js` run adds them to its GitHub topic and SkillsMP queries, so the refresh looks where people found nothing.

Usage counts can be inflated by anyone who can call the endpoint, so treat them as a weak signal: cap their weight, and rate-limit the collector.
