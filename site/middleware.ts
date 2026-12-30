import { NextResponse, type NextRequest } from "next/server";
import { discoveryLinks, homeMarkdown } from "@/lib/home-markdown";

export function middleware(request: NextRequest) {
  const accept = request.headers.get("accept") ?? "";
  const markdown = accept.split(",").some((range) => {
    const [mediaType, ...parameters] = range.trim().toLowerCase().split(";");
    return mediaType.trim() === "text/markdown" &&
      !parameters.some((parameter) => /^\s*q=0(?:\.0*)?\s*$/.test(parameter));
  });

  if (markdown) return homeMarkdown();
  const response = NextResponse.next();
  response.headers.set("Link", discoveryLinks);
  response.headers.append("Vary", "Accept");
  return response;
}

export const config = { matcher: "/" };
