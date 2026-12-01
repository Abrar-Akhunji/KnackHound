"use client";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Resource } from "@/lib/registry";
import { CatalogArtwork, SourceLogo, sourceMedia } from "./CatalogArtwork";
export function ResourceCard({ resource }: { resource: Resource }) {
  const url = new URL(resource.url);
  const host = url.hostname.replace(/^www\./, "");
  const repository = url.pathname.split("/").filter(Boolean).slice(0, 2);
  const source = host === "github.com" && repository.length === 2 ? repository.join("/") : host;
  return (
    <motion.article
      layout="position"
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="catalog-tile resource-tile"
    >
      <a
        href={resource.url}
        className="catalog-art-link"
        aria-label={resource.name}
        target="_blank"
        rel="noreferrer"
        data-cursor="Visit"
      >
        <CatalogArtwork
          kind="resources"
          id={resource.id}
          name={resource.name}
          label={resource.type.replace(/-/g, " ")}
        />
      </a>
      <div className="tile-content">
        <div className="tile-source">
          <SourceLogo
            src={sourceMedia("resources", resource.id)?.logo}
            name={source}
          />
          <a href={resource.url} className="tile-credit" title={source} target="_blank" rel="noreferrer">
            {source} <ArrowUpRight size={11} aria-hidden="true" />
          </a>
          <span className="tile-pricing">{resource.pricing}</span>
        </div>
        <span className="tile-domain">{resource.type.replace(/-/g, " ")}</span>
        <h3>
          <a
            href={resource.url}
            target="_blank"
            rel="noreferrer"
            data-cursor="Visit"
          >
            {resource.name}
            <ArrowUpRight size={18} />
          </a>
        </h3>
        <p className="tile-description">{resource.description}</p>
        <details className="tile-notes">
          <summary>Why it’s in the collection</summary>
          <p>{resource.why}</p>
          <p className="tile-license">License: {resource.license}</p>
        </details>
        <div className="tile-tags">
          {resource.tags.slice(0, 3).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </motion.article>
  );
}
