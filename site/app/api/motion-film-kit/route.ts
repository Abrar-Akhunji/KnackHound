import { getFilmCatalog } from "@/lib/film-catalog";

export const dynamic = "force-dynamic";

// Shared by the skills search. Queries stay in the browser.
export async function GET() {
  return Response.json(await getFilmCatalog(), { headers: { "Cache-Control": "no-store" } });
}
