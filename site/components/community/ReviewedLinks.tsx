"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Kind, Results } from "@/lib/community";

export function ReviewedLinks({ kind, query, group }: { kind: Kind; query: string; group: string }) {
  const [data, setData] = useState<Results>();
  const params = new URLSearchParams({ kind, q: query.trim().slice(0, 160) });
  const href = "/reviewed?" + params;
  if (group !== "all") params.set("category", group);
  const url = "/api/reviewed?" + params;
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (res.ok) {
          const results = await res.json();
          if (!controller.signal.aborted) setData(results);
        }
      } catch { /* This collection does not block local search. */ }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url]);

  return (
    <aside className="kh-reviewed-links" aria-label="Community contributions">
      <Link href={"/submit?kind=" + kind}>+ Submit a {kind}</Link>
      <Link href={href} prefetch={false}>Reviewed {kind === "skill" ? "skills" : "resources"}{data ? " (" + data.total + ")" : ""} →</Link>
      {data?.items.slice(0, 3).map(entry =>
        <a key={entry.id} href={entry.url} target="_blank" rel="noreferrer ugc">{entry.title} ↗</a>
      )}
    </aside>
  );
}
