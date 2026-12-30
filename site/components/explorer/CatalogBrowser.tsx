"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, BookOpen, Boxes, Grid2X2, List, Orbit, Search, X } from "lucide-react";
import type { Domain, Resource, Skill } from "@/lib/registry";
import { searchResources, searchSkills } from "@/lib/search";
import {
  domainNames,
  formatDate,
  readViewCounts,
  type ViewCounts,
} from "@/lib/catalog";
import { CatalogSpiral } from "./CatalogSpiral";
import { FilmKitLink } from "./FilmKitLink";
import { ReviewedLinks } from "@/components/community/ReviewedLinks";
import { SkillCard } from "./SkillCard";
import { ResourceCard } from "./ResourceCard";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  mode: "skills" | "resources";
  skills: Skill[];
  resources: Resource[];
  domains: Domain[];
  categories: { id: string; name: string; count: number }[];
  generatedAt: string;
};
export function CatalogBrowser({
  mode,
  skills,
  resources,
  domains,
  categories,
  generatedAt,
}: Props) {
  const params = useSearchParams();
  const resultsGrid = useRef<HTMLDivElement>(null);
  const query = params.get("q") ?? "";
  const group = params.get("category") ?? "all";
  const collection = params.get("collection") ?? "all";
  const capability = params.get("capability") ?? "all";
  const pricing = params.get("pricing") ?? "all";
  const sort = params.get("sort") ?? "name";
  const requestedLayout = params.get("view");
  const layout = requestedLayout === "grid" || requestedLayout === "list" ? requestedLayout : "spiral";
  const [visible, setVisible] = useState(24);
  const [views, setViews] = useState<ViewCounts>({});
  const deferredQuery = useDeferredValue(query);
  useEffect(() => {
    const sync = () => setViews(readViewCounts());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const update = (key: string, value: string, resetVisible = true) => {
    const next = new URLSearchParams(params.toString());
    if (value === "all" || value === "" || (key === "sort" && value === "name"))
      next.delete(key);
    else next.set(key, value);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${next.size ? `?${next}` : ""}`,
    );
    if (resetVisible) setVisible(24);
  };
  const reset = () => {
    const view = params.get("view");
    window.history.replaceState(null, "", view ? `?view=${encodeURIComponent(view)}` : window.location.pathname);
    setVisible(24);
  };

  const groups =
    mode === "skills"
      ? domains.map((domain) => ({
          id: domain.id,
          name: domainNames[domain.id] ?? domain.name,
          count: domain.skillCount,
        }))
      : categories;
  const capabilities = useMemo(
    () => [...new Set(skills.flatMap((skill) => skill.capabilities))].sort(),
    [skills],
  );
  const result = useMemo(() => {
    if (mode === "skills") {
      const matched = searchSkills(skills, deferredQuery).filter(
        (skill) =>
          (group === "all" || skill.domain === group) &&
          (capability === "all" || skill.capabilities.includes(capability)) &&
          (collection !== "featured" || skill.featured) &&
          (collection !== "viewed" || Number(views[skill.id]) > 0),
      );
      return matched.sort((a, b) =>
        collection === "viewed"
          ? (Number(views[b.id]) || 0) - (Number(views[a.id]) || 0) ||
            a.id.localeCompare(b.id)
          : collection === "recent"
            ? (b.catalogedAt ?? "").localeCompare(a.catalogedAt ?? "") ||
              a.id.localeCompare(b.id)
            : sort === "files"
              ? b.files - a.files || a.id.localeCompare(b.id)
              : deferredQuery
                ? 0
                : a.displayName.localeCompare(b.displayName),
      );
    }
    return searchResources(resources, deferredQuery)
      .filter(
        (resource) =>
          (group === "all" || resource.category === group) &&
          (pricing === "all" || resource.pricing === pricing),
      )
      .sort((a, b) => (deferredQuery ? 0 : a.name.localeCompare(b.name)));
  }, [
    mode,
    skills,
    resources,
    deferredQuery,
    group,
    capability,
    collection,
    pricing,
    sort,
    views,
  ]);
  useEffect(() => {
    const grid = resultsGrid.current;
    if (!grid || layout !== "grid") return;
    const media = gsap.matchMedia(grid);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const art = grid.querySelectorAll<HTMLElement>(".catalog-artwork");
      if (!art.length) return;
      const triggers = ScrollTrigger.batch(Array.from(art), {
        once: true,
        start: "top 94%",
        batchMax: 4,
        onEnter: (cards) => {
          gsap.fromTo(cards,
            { clipPath: "inset(0 0 13% 0 round 8px)" },
            {
              clipPath: "inset(0 0 0% 0 round 8px)",
              duration: 0.62,
              stagger: 0.065,
              ease: "power3.out",
              clearProps: "clipPath",
            }
          );
        },
      });
      return () => {
        triggers.forEach((trigger) => trigger.kill());
        gsap.killTweensOf(art, "clipPath");
        art.forEach((cover) => cover.style.removeProperty("clip-path"));
      };
    });
    return () => media.revert();
  }, [result, visible, layout]);

  const total = mode === "skills" ? skills.length : resources.length;
  const activeFilters =
    group !== "all" ||
    capability !== "all" ||
    pricing !== "all" ||
    query !== "" ||
    collection !== "all";
  return (
    <div className={`page-wrap catalog-page ${mode}-catalog`}>
      <div className="page-heading">
        <span className="catalog-masthead-art" aria-hidden="true">
          {mode === "skills" ? <BookOpen strokeWidth={1} /> : <Boxes strokeWidth={1} />}
        </span>
        <h1>{mode === "skills" ? "Agent skills" : "Developer resources"}</h1>
        <p>
          {mode === "skills"
            ? `${skills.length} instructions you can browse by task, domain, and included files.`
            : `${resources.length} tools, libraries, and references. Filter by category or pricing.`}
        </p>
        <span className="snapshot">
          Catalog snapshot{" "}
          <time dateTime={generatedAt}>{formatDate(generatedAt)}</time>
        </span>
      </div>
      <div className="catalog-search">
        <Search size={23} />
        <input
          aria-label={`Search ${mode}`}
          placeholder={
            mode === "skills"
              ? "What are you working on? Try “animation” or “debugging”…"
              : "Find a tool, library, or reference…"
          }
          value={query}
          onChange={(event) => update("q", event.target.value)}
        />
        {query && (
          <button
            aria-label="Clear search"
            className="icon-button"
            onClick={() => update("q", "")}
          >
            <X size={18} />
          </button>
        )}
        <span className="search-total">
          {total} {mode}
        </span>
      </div>
      <ReviewedLinks kind={mode === "skills" ? "skill" : "resource"} query={deferredQuery} group={group} />
      {mode === "skills" && (group === "all" || group === "media") && (
        <FilmKitLink query={deferredQuery} />
      )}
      <div className="catalog-layout">
        <section className="catalog-results" aria-label={`${mode} results`}>
          <div className="catalog-toolbar">
            {mode === "skills" ? (
              <div className="collection-tabs" aria-label="Skill collections">
                {[
                  ["all", "All skills"],
                  ["featured", "Featured"],
                  ["recent", "Recent"],
                  ["viewed", "Viewed here"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    aria-pressed={collection === id}
                    className={collection === id ? "active" : ""}
                    onClick={() => update("collection", id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="toolbar-label">Explore the collection</span>
            )}
            <div className="view-switch">
              <button
                aria-label="Grid view"
                aria-pressed={layout === "grid"}
                onClick={() => update("view", "grid", false)}
              >
                <Grid2X2 size={16} />
              </button>
              <button
                aria-label="List view"
                aria-pressed={layout === "list"}
                onClick={() => update("view", "list", false)}
              >
                <List size={17} />
              </button>
              <button
                type="button"
                aria-label="Spiral view"
                title="Spiral view"
                aria-pressed={layout === "spiral"}
                onClick={() => update("view", "spiral", false)}
              >
                <Orbit size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="catalog-category-bar">
            <label>
              Category{" "}
              <select
                aria-label="Browse categories"
                value={group}
                onChange={(event) => update("category", event.target.value)}
              >
                <option value="all">
                  All {mode} ({total})
                </option>
                {groups.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name} ({entry.count})
                  </option>
                ))}
              </select>
            </label>
            <div className="category-shortcuts">
              {groups.slice(0, 5).map((entry) => (
                <button
                  key={entry.id}
                  aria-pressed={group === entry.id}
                  onClick={() =>
                    update("category", group === entry.id ? "all" : entry.id)
                  }
                >
                  {entry.name}
                  <span>{entry.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="result-meta">
            <span role="status">
              {result.length} {mode === "skills" ? "curated skills" : mode}
              {query ? ` matching “${query}”` : ""}
            </span>
            <div>
              {mode === "skills" ? (
                <>
                  <label className="select-label">
                    Includes{" "}
                    <select
                      aria-label="Filter by capability"
                      value={capability}
                      onChange={(event) =>
                        update("capability", event.target.value)
                      }
                    >
                      <option value="all">Any files</option>
                      {capabilities.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="select-label">
                    <ArrowDownUp size={13} />
                    <select
                      aria-label="Sort skills"
                      value={sort}
                      onChange={(event) => update("sort", event.target.value)}
                      disabled={
                        collection === "recent" || collection === "viewed"
                      }
                    >
                      <option value="name">Name A–Z</option>
                      <option value="files">Most files</option>
                    </select>
                  </label>
                </>
              ) : (
                <label className="select-label">
                  Pricing{" "}
                  <select
                    aria-label="Filter by pricing"
                    value={pricing}
                    onChange={(event) => update("pricing", event.target.value)}
                  >
                    <option value="all">All pricing</option>
                    {[...new Set(resources.map((resource) => resource.pricing))]
                      .sort()
                      .map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>
          </div>
          {collection === "viewed" && mode === "skills" && (
            <p className="collection-note">
              Ranked by instruction views in this browser.
            </p>
          )}
          {collection === "recent" && mode === "skills" && (
            <p className="collection-note">
              Sorted by catalog retrieval date, then by skill ID for entries with the same date.
            </p>
          )}
          {activeFilters && (
            <div className="active-filters">
              <span>
                {group === "all"
                  ? "Filtered collection"
                  : (groups.find((entry) => entry.id === group)?.name ?? group)}
              </span>
              <button onClick={reset}>
                Clear filters <X size={12} />
              </button>
            </div>
          )}
          {layout === "spiral" ? (
            result.length > 0 && (
              <CatalogSpiral
                key={JSON.stringify([mode, deferredQuery, group, capability, collection, pricing, sort])}
                mode={mode}
                items={result.slice(0, visible)}
                busy={query !== deferredQuery}
              />
            )
          ) : (
            <div
              className={`catalog-grid ${layout === "list" ? "list-layout" : ""} ${mode === "resources" ? "resource-grid" : ""}`}
              ref={resultsGrid}
              aria-busy={query !== deferredQuery}
            >
              {result
                .slice(0, visible)
                .map((item) =>
                  mode === "skills" ? (
                    <SkillCard
                      key={item.id}
                      skill={item as Skill}
                      views={
                        collection === "viewed"
                          ? Number(views[item.id]) || 0
                          : undefined
                      }
                    />
                  ) : (
                    <ResourceCard key={item.id} resource={item as Resource} />
                  ),
                )}
            </div>
          )}
          {result.length === 0 && (
            <div className="empty-state">
              <Search size={30} />
              <h2>
                {collection === "viewed"
                  ? "No skills viewed yet"
                  : mode === "skills" ? "No matching curated skills" : "No matching curated resources"}
              </h2>
              <p>
                {collection === "viewed"
                  ? "Open a skill’s instructions to start your local most-viewed collection."
                  : "Try a shorter search or clear a filter to see more of the catalog."}
              </p>
              <button className="button" onClick={reset}>
                Browse all {mode}
              </button>
            </div>
          )}
          {visible < result.length && (
            <div className="load-more">
              <p>
                Showing {Math.min(visible, result.length)} of {result.length}
              </p>
              <button
                className="button ghost"
                onClick={() => setVisible((value) => value + 24)}
              >
                Show {Math.min(24, result.length - visible)} more
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
