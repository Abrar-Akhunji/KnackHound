# Outcome feedback

KnackHound improves from evidence of what agents actually used. `report_outcome` lets an agent report that evidence after a task, with the user's permission. It is the equivalent of install counts in other directories, but nothing is collected by default.

## What is recorded, and when

Nothing is recorded unless **both** of these are true:

1. The agent calls `report_outcome` with `consent: true`. The tool description tells agents to ask the user first.
2. The operator of the server has configured a sink (below). The public endpoint records nothing until its operator does.

A record contains only:

| Field | Content |
| :--- | :--- |
| `result` | `useful`, `mixed` or `unhelpful` |
| `ids` | Catalog IDs the agent used (validated against the catalog) |
| `picked`, `offered`, `rank` | The skill used, the IDs the card offered in order, and the picked skill's position |
| `status` | The card status: `ready`, `partial` or `no_match` |
| `read` | Whether the agent read the picked skill |
| `date` | The day, never the time |
| `brief` | **Only if `shareBrief: true`.** Truncated to 500 characters after removing emails, URLs, API keys and tokens, long hex or base64 strings, IP addresses, phone and other long numbers, home-directory paths and @handles |

No IP address, user agent, account, session or request ID is stored, and find_kit calls are never logged or correlated with reports. Unknown IDs, malformed fields and path-like values are rejected.

## Operator setup

| Variable | Effect |
| :--- | :--- |
| `KNACKHOUND_OUTCOME_FILE` | Append records as JSON lines to this file (mode 0600, symlinks refused). For local and self-hosted servers. |
| `KNACKHOUND_OUTCOME_URL` | POST each record as JSON to this HTTPS collector, for serverless hosts where files do not persist. HTTP is accepted only for loopback addresses. Redirects are refused and the request times out after 3 seconds. |
| `KNACKHOUND_OUTCOME_TOKEN` | Optional bearer token sent to the collector. |

A collector failure never fails the agent's call; the response says the report was not recorded.

## From reports to better routing

```bash
node scripts/feedback-report.js outcomes.jsonl
```

This re-validates every record, because collectors receive input from the public internet, and writes:

- `catalog/usage-signals.json`: per-skill counts of times offered, picked and read, and ratings. The ranking can use them as a small, capped signal.
- `bench/scorecard/inbox.json`: shared briefs that went badly or where the agent passed over the first candidate. This file is gitignored. A person reviews each brief and, if it is useful, adds it to `bench/scorecard/briefs.json` with hand-written accept patterns. Reports never become gold labels automatically.

Usage counts can be inflated by anyone who can call the endpoint, so treat them as a weak signal: cap their weight, and rate-limit the collector.
