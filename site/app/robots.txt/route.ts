import { absolute } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const sitemap = absolute("/sitemap.xml");
  return new Response([
    "User-Agent: *",
    "Allow: /",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    ...(sitemap ? ["", `Sitemap: ${sitemap}`] : []),
    "",
  ].join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
