# Community review

## Submit a link

Open [Submit](https://knackhound.online/submit), choose Skill or Resource, add a name, public HTTPS link, category and description. Tags and a license label are optional. All fields except the private admin note become public on approval. Leave out access credentials and personal data.

For skills, link to a GitHub folder containing `SKILL.md`, the file itself, or a repository with that file at its root. Use a commit URL for branches with slashes or to submit a specific revision. Submit other tools, docs, templates or datasets as resources. No uploads or scripts run on the server.

## Review

Open [Admin](https://knackhound.online/admin) and enter the existing KnackHound statistics key. Everyone with that key now has moderation rights. Keep it private. The panel uses a bearer header and keeps the key in page memory. Lock the panel when finished.

1. Open a pending entry. Check the public title, tags, category, attribution, licensing and destination. Treat external links and text as untrusted.
2. For a skill, select **Review SKILL.md** and review the pinned source and supporting files. The viewer shows plain text. Confirmation checks that GitHub still reports the same revision.
3. Approve and confirm to publish immediately. Reject with a private reason to place an entry in Archive.
4. Archive an approved entry to remove it from public results. Restore from Archive returns it to Pending. A new approval is required.

Only the first decision against a particular version succeeds. Refresh after a conflict. Duplicate submissions of the same URL or GitHub skill path share the original review record. If a previously approved branch changes, archive the listing, restore it and inspect the new source before publishing again. Legacy feedback suggestions remain available under [Statistics](https://knackhound.online/stats).

## Find approved links

* [Reviewed collection](https://knackhound.online/reviewed) and the Skills and Resources directories show approved entries separately from the versioned catalogs.
* The hosted MCP tool `search_reviewed` accepts `q` plus optional `kind` and zero-based `page`. It returns up to eight entries per page.
* Public JSON is available at `GET /api/reviewed?q=animation&kind=skill&page=0`. Omit filters to browse 20 at a time. Results include a total.
* In this checkout use `node bin/knackhound.js search animation --online --json`. Without a checkout, use the public HTTP endpoint from a terminal.

```sh
curl -fsSG https://knackhound.online/api/reviewed --data-urlencode 'q=animation'
```

Approval lists a source link. It grants no redistribution rights and does not add files to the npm package, local registry, bundled search index or agent execution paths. Offline searches continue to use the packaged catalog.

## Operator notes

Use the existing Hostinger MySQL variables documented in [Feedback](FEEDBACK.md) and a private `KNACKHOUND_STATS_KEY` of at least 24 characters. Set `KNACKHOUND_ORIGIN=https://knackhound.online`. Keep existing environment variables when configuring deployment. Never save a masked value as a replacement.

The app creates two InnoDB tables on first use. `kh_submissions` stores the listing, searchable fields and current state. `kh_reviews` records each transition and private note in the same transaction. These records persist across builds and are independent of feedback retention. The shared key does not identify individual moderators. Submission and failed login limits apply per server process. Database errors fail closed.

The production source is `Abrar-Akhunji/KnackHound` on `main`. Use Node 22, npm, Next.js, root `site`, script `build:hostinger`, output `.next`. Check the build commit, environment key names, `/api/release`, `/api/reviewed`, and hosted MCP after a deployment.

For the integration test, use a disposable loopback build and a separate test database. With `KNACKHOUND_TEST_ORIGIN=http://127.0.0.1:3049` and the matching test key in the environment, run `KH_REVIEW_TEST=1 node --test site/tests/community.test.mjs`. It creates and archives a test listing. Never point a local write test at production data.
