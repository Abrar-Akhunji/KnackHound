"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Clapperboard } from "lucide-react";
import { filmPath, matchingDirections, type FilmCatalog } from "@/lib/motion-film-kit";

// Keep GitHub matches separate from the pinned catalog's filters, counts and exports.
export function FilmKitLink({ query }: { query: string }) {
  const [catalog, setCatalog] = useState<FilmCatalog>();
  const searching = Boolean(query.trim());
  useEffect(() => {
    if (!searching || catalog) return;
    const controller = new AbortController();
    fetch("/api/motion-film-kit", { signal: controller.signal })
      .then(response => response.ok ? response.json() : undefined)
      .then(data => { if (data?.directions) setCatalog(data); })
      .catch(() => {}); // The full directory link still works if suggestions fail.
    return () => controller.abort();
  }, [searching, catalog]);
  const matches = searching && catalog ? matchingDirections(catalog.directions, query) : [];
  return (
    <aside className="film-link" aria-label="Motion Film Kit">
      <Link href={filmPath} prefetch={false}><Clapperboard size={18} /> Motion Film Kit <ArrowUpRight size={15} /></Link>
      {matches.length ? (
        <>
          {catalog?.stale ? "Saved directions" : "Install from GitHub"}
          {matches.slice(0, 4).map(direction =>
            <a key={direction.name} href={filmPath + "#" + direction.name}>{direction.title}</a>
          )}
        </>
      ) : "Browse motion directions and install one or the entire kit from GitHub."}
    </aside>
  );
}
