import { MotionFilmKit } from "@/components/explorer/MotionFilmKit";
import { getFilmCatalog } from "@/lib/film-catalog";
import { filmPath } from "@/lib/motion-film-kit";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata(filmPath, "Motion Film Kit | KnackHound",
  "Explore motion design directions for launch films, demos and social videos. Install a single direction with its dependencies or the full kit from GitHub.");

export default async function MotionFilmPage() {
  return <MotionFilmKit catalog={await getFilmCatalog()} />;
}
