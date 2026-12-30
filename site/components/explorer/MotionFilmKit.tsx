"use client";

import Link from "next/link";
import { useState } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ArrowLeft, ArrowUpRight, Download, Github, Search } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import {
  filmGitHub, filmRepo, installCommand, matchingDirections, type FilmCatalog,
} from "@/lib/motion-film-kit";

function FilmFrames() {
  return (
    <svg className="film-frames" viewBox="0 0 360 180" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="film-light" x2="1" y2="1">
          <stop stopColor="var(--kh-amber)" />
          <stop offset="1" stopColor="var(--kh-blaze)" />
        </linearGradient>
      </defs>
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={12 + i * 15} y="24" width="164" height="132" rx="17"
          transform={"rotate(" + (i - 11) + " " + (94 + i * 15) + " 90)"}
          stroke="url(#film-light)" strokeWidth="2" opacity={(i + 1) / 12}
          fill={i === 11 ? "url(#film-light)" : "var(--kh-night)"} />
      ))}
      <path d="M243 58 Q243 51 250 55 L302 86 Q309 90 302 94 L250 125 Q243 129 243 122Z" fill="var(--kh-night)" />
    </svg>
  );
}

export function MotionFilmKit({ catalog }: { catalog: FilmCatalog }) {
  const [query, setQuery] = useState("");
  const directions = matchingDirections(catalog.directions, query);
  const total = catalog.directions.length;
  return (
    <article className="page-wrap film-kit">
      <VStack gap={6}>
        <nav className="film-nav" aria-label="Motion Film Kit links">
          <Link href="/skills"><ArrowLeft size={16} /> All skills</Link>
          <a href={filmGitHub}><Github size={16} /> {filmRepo}</a>
        </nav>
        <header className="film-hero">
          <h1>Motion Film Kit</h1>
          <p>Choose from {total} motion design directions for launch films, product demos and social videos. Or install them all and let Motion Film Studio pick a style for your brief.</p>
          <FilmFrames />
        </header>
        {catalog.stale && <p className="film-warning" role="status">
          GitHub’s direction list is unavailable. You’re viewing a saved copy. Check the
          {" "}<a href={filmGitHub + "/blob/main/INSTALL.md"}>installation guide</a> for changes.
        </p>}
        <section className="film-install" aria-labelledby="full-kit">
          <h2 id="full-kit">Install the entire kit</h2>
          <p>Includes all {total} directions and the shared studio. Run in your project folder with Node.js 22.20+ and select your agent when prompted.</p>
          <section className="film-command" aria-label="Full kit install command">
            <code>{installCommand()}</code>
            <CopyButton value={installCommand()} label="Copy full kit command" />
          </section>
          <nav className="film-nav" aria-label="Install options">
            <a href={filmGitHub + "/blob/main/INSTALL.md"}>Install and update guide <ArrowUpRight size={15} /></a>
            <a href={filmGitHub + "/archive/refs/heads/main.zip"}><Download size={15} /> Download ZIP</a>
          </nav>
        </section>
        <section aria-labelledby="directions">
          <header className="film-toolbar">
            <h2 id="directions">Individual directions <small aria-live="polite">{directions.length}{query && " / " + total}</small></h2>
            <TextInput type="search" label="Search directions" isLabelHidden size="lg" startIcon={Search}
              placeholder="Search name, technique or use case" value={query} onChange={setQuery} />
          </header>
          <p className="film-note">Each command installs the direction from GitHub and includes any required skills. Review the source before installing.</p>
          <ol aria-label="Motion directions">
            {directions.map(direction => (
              <li key={direction.name} id={direction.name} aria-labelledby={direction.name + "-title"}>
                <b aria-hidden="true">{String(direction.id).padStart(2, "0")}</b>
                <section>
                  <h3 id={direction.name + "-title"}>
                    <a href={filmGitHub + "/tree/main/skills/" + direction.name}>
                      {direction.title} <ArrowUpRight size={16} />
                    </a>
                  </h3>
                  <p>{direction.short}</p>
                  <details>
                    <summary>View command{direction.requires.includes("motion-film-studio") && " · Includes studio"}</summary>
                    <code>{installCommand(direction)}</code>
                  </details>
                </section>
                <CopyButton value={installCommand(direction)} label="Copy install command" />
              </li>
            ))}
          </ol>
          {!directions.length && <p className="film-empty">No matching directions.{" "}
            <button type="button" onClick={() => setQuery("")}>Clear search</button>
          </p>}
        </section>
        <p className="film-note">This list comes from the kit’s main branch on GitHub. KnackHound’s curated catalog uses pinned versions. To add new directions to an existing project, run the full kit command again.</p>
      </VStack>
    </article>
  );
}
