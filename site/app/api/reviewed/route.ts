import { field, parseDraft, SubmissionError } from "@/lib/community";
import { groups } from "@/lib/community-groups";
import { searchReviewed, submit } from "@/lib/community-db";
import { body, failure, guard, json, pageNumber } from "@/lib/community-http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const q = field(params.get("q") ?? "", "search", 160);
    const kind = params.get("kind") ?? "";
    if (kind && kind !== "skill" && kind !== "resource") throw new SubmissionError("Invalid kind.");
    const category = field(params.get("category") ?? "", "category", 80);
    return json(await searchReviewed({ q, kind, category, page: pageNumber(params) }));
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    guard(request, false);
    await submit(parseDraft(await body(request), groups));
    return json({ received: true }, 202);
  } catch (error) { return failure(error); }
}
