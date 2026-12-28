# Release KnackHound

Build the CLI and website from the same reviewed commit. The CLI, MCP server and site share the root package version. The revision in `catalog/counts.json` fingerprints the engine, dependency lock, pinned source records and catalog inputs. Use Git to identify the exact commit, including site-only changes.

## Prepare

1. Check `npm view knackhound versions --json` and choose an unused version. Update the root and site packages and their lockfiles together. The separate lightweight client and Motion Playbook keep their own versions.
2. Check [license evidence](LICENSING.md) and [third-party notices](../THIRD_PARTY_NOTICES.md). Keep private copies outside the tree. Leave `KNACKHOUND_PUBLISHED_CLI` unset during candidate testing.
3. Use Node 22 as in CI. From the repository root run the following commands in order.

```sh
npm ci
npm --prefix site ci
npm --prefix site/motion-playbook-source ci
npm run audit:dependencies
npm run build:registry
npm run build:index
npm run validate
npm run docs
node bin/knackhound.js stats --json
git diff --check
```

The audit covers all three lockfiles, including development dependencies. Resolve any advisories and rerun the checks before publishing. The package test also audits the versions resolved by a fresh consumer install.

Review the generated changes, including the explicit npm allowlist in `package.json`. A record may remain searchable even when its files are withheld. Commit the generated files with their sources.

## Verify the candidate

```sh
npm test
npm run scorecard:check
npm run scorecard:universal:check
node bench/scorecard/release.cjs
npm run bench:adversarial
node scripts/check-delivery.js
npm run check:package -- --out ../knackhound-release
```

The last command packs the checkout, checks tar members, file hashes, executable bits and notices, then installs the tarball in a temporary directory. It checks CLI and MCP reads, allowed installs and restricted requests. It saves the exact tested archive without overwriting an existing one. Omit `--out` for CI. Avoid concurrent pack and test runs in the same tree. After an interrupted pack, `node scripts/package-slim.js --clean` removes generated ignore files.

## Verify the website

```sh
npm run prepare:mirror
export KNACKHOUND_SITE_URL=http://127.0.0.1:3049
npm --prefix site run build
npm --prefix site run typecheck
node bench/public-briefs/round3/check-built.cjs
npm --prefix site start -- --hostname 127.0.0.1 --port 3049
```

The build checks the release identity, notices and server file traces. In a second terminal, run the browser and HTTP tests with Chrome available. Set `CHROME_PATH` to its executable if needed.

```sh
cd site
KNACKHOUND_TEST_ORIGIN=http://127.0.0.1:3049 node --test tests/*.test.cjs tests/*.test.mjs
```

## Publish and verify

These checks leave npm and the live site untouched. Once publication is authorized, publish the tested tarball and record its checksum and Git commit. From a clean directory, compare `npx --yes knackhound@<version> stats --json` with the candidate’s `catalog/counts.json`. Check the registry version and integrity with `npm view knackhound@<version> version dist.integrity`.

After verifying the registry, rebuild the same commit with the production `KNACKHOUND_SITE_URL` or `KNACKHOUND_ORIGIN`. The Hostinger build looks up its exact CLI version on npm and sets `KNACKHOUND_PUBLISHED_CLI` for that build only. A failed lookup leaves the install command hidden. On other hosts, set the variable to the verified version at build time. After deployment, compare `GET /api/release` with the CLI output and run `node scripts/check-mcp.js https://<host>/api/mcp` from the checkout.

If a check fails, stop promotion. Keep install instructions disabled until the versions agree. For a live mismatch, restore a known good site build and point npm’s release tag at a previously verified version when appropriate. Publish any corrected package under a new version.
