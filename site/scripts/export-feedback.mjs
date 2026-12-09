#!/usr/bin/env node
// Export the website's private feedback store (docs/FEEDBACK.md) as JSON lines for
// scripts/feedback-report.js. Needs BLOB_READ_WRITE_TOKEN for the store; reads only.
//
//   npm --prefix site run feedback:export -- feedback.jsonl [--since YYYY-MM-DD]
//
// Outcome reports and suggestions are copied as stored. Gap counts are rebuilt from their
// pathnames alone, as { type: 'gap', date, status, domain, action }.

import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { get, list } from "@vercel/blob";

const require = createRequire(import.meta.url);
const { parseGapPath } = require("../../lib/feedback.js");

const args = process.argv.slice(2);
const sinceAt = args.indexOf("--since");
const since = sinceAt >= 0 ? args[sinceAt + 1] : "";
const output = args.filter((value, index) => index !== sinceAt && index !== sinceAt + 1)[0];
if (!output || (since && !/^\d{4}-\d{2}-\d{2}$/.test(since))) {
  console.error("Usage: npm --prefix site run feedback:export -- <feedback.jsonl> [--since YYYY-MM-DD]");
  process.exit(2);
}
const day = (pathname) => pathname.split("/")[1] || "";

async function* blobs(prefix) {
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    yield* page.blobs;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

const lines = [];
const counts = { outcomes: 0, suggestions: 0, gaps: 0, skipped: 0 };
for (const prefix of ["outcomes/", "suggestions/"]) {
  for await (const blob of blobs(prefix)) {
    if (since && day(blob.pathname) < since) continue;
    const result = await get(blob.pathname, { access: "private" });
    if (result?.statusCode !== 200 || !result.stream) {
      counts.skipped += 1;
      continue;
    }
    const body = await new Response(result.stream).text();
    try {
      lines.push(JSON.stringify(JSON.parse(body)));
      counts[prefix.slice(0, -1)] += 1;
    } catch {
      counts.skipped += 1;
    }
  }
}
for await (const blob of blobs("gaps/")) {
  const count = parseGapPath(blob.pathname);
  if (!count || (since && count.date < since)) {
    if (!count) counts.skipped += 1;
    continue;
  }
  lines.push(JSON.stringify({ type: "gap", ...count }));
  counts.gaps += 1;
}
writeFileSync(path.resolve(process.env.INIT_CWD || process.cwd(), output), lines.join("\n") + (lines.length ? "\n" : ""), { mode: 0o600 });
console.log(JSON.stringify(counts));
