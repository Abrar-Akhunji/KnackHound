# KnackHound website

This workspace contains the Next.js site and the supplied Motion Playbook Vite package in `motion-playbook-source/`. Each package uses its own lockfile and toolchain.

From the KnackHound repository root:

```sh
npm ci
npm --prefix site ci
npm --prefix site/motion-playbook-source ci
npm --prefix site run dev
```

Both the site development command and the production build compile the Playbook directly from its source package into `site/public/motion-playbook/`. The KnackHound header opens `/playbook`, which displays that built application. Use `npm --prefix site run build:motion-playbook` to rebuild it while the site is running. The standalone application is also available at `/motion-playbook/index.html` and accepts the source package's native hash links.

## Search and agent discovery

Set `KNACKHOUND_SITE_URL` to the site's public origin at build time. If the API already uses `KNACKHOUND_ORIGIN`, it also supplies the canonical origin when `KNACKHOUND_SITE_URL` is unset. Skills and motion examples appear as individual sitemap entries. The resource directory exposes source links and descriptions in server-rendered HTML. `/llms.txt` documents how to read the catalog and retrieve prompts through MCP or HTTP.

Regenerate the public catalog after editing source entries or changing the default prompt:

```sh
cd motion-playbook-source
WRITE_MOTION_CATALOG=1 npx --no-install vitest run tests/motion-catalog.test.ts
```

The production build checks the catalog for drift without the environment variable. Build and start with matching origins for the discovery tests:

```sh
KNACKHOUND_SITE_URL=http://127.0.0.1:3049 npm run build
npm start -- --hostname 127.0.0.1 --port 3049
# In a second terminal
KNACKHOUND_TEST_ORIGIN=http://127.0.0.1:3049 node --test tests/discovery.test.cjs
```
