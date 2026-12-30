import { SubmissionError } from "@/lib/community";
import { queue, review } from "@/lib/community-db";
import { body, failure, guard, json, pageNumber } from "@/lib/community-http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    guard(request, true);
    const params = new URL(request.url).searchParams;
    const status = params.get("status") ?? "pending";
    if (status !== "pending" && status !== "approved" && status !== "archived") throw new SubmissionError("Invalid queue.");
    return json(await queue(status, pageNumber(params)));
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    guard(request, true);
    return json(await review(await body(request)));
  } catch (error) { return failure(error); }
}
