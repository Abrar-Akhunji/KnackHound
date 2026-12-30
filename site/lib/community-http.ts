import { createHash, timingSafeEqual } from "node:crypto";
import { readRequestBody } from "@modelcontextprotocol/sdk/server/requestBody.js";
import { SubmissionError } from "./community";
import { siteOrigin } from "./seo";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
export function json(value: unknown, status = 200) { return Response.json(value, { status, headers }); }
export function failure(error: unknown) {
  if (error instanceof SubmissionError) return json({ error: error.message }, error.status);
  return json({ error: "Service unavailable. Please retry shortly." }, 503);
}

let minute = -1, failures = 0, submissions = 0;
const digest = (secret: string) => createHash("sha256").update(secret).digest();
export function guard(request: Request, admin: boolean) {
  const origin = request.headers.get("origin");
  const expected = siteOrigin ?? new URL(request.url).origin;
  if ((origin && origin !== expected) || request.headers.get("sec-fetch-site") === "cross-site") {
    throw new SubmissionError("Origin not allowed.", 403);
  }
  const current = Math.floor(Date.now() / 60000);
  if (minute !== current) { minute = current; failures = 0; submissions = 0; }
  const key = process.env.KNACKHOUND_STATS_KEY ?? "";
  if (key.length < 24) throw new SubmissionError("Review is not configured.", 503);
  if (admin) {
    if (failures >= 10) throw new SubmissionError("Too many attempts. Wait one minute.", 429);
    if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest("Bearer " + key))) {
      failures++;
      throw new SubmissionError("Enter the administrator key.", 401);
    }
  } else if (++submissions > 30) {
    throw new SubmissionError("Submission limit reached. Please try again in a minute.", 429);
  }
}

export async function body(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw new SubmissionError("Use JSON.", 415);
  }
  const raw = await readRequestBody(request, 8192);
  if (raw.tooLarge) throw new SubmissionError("Submission too large.", 413);
  try {
    const value = JSON.parse(raw.text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch { /* Report malformed input without echoing it. */ }
  throw new SubmissionError("Invalid submission.");
}

export function pageNumber(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 100000) throw new SubmissionError("Invalid page.");
  return page;
}
