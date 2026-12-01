"use client";
import { useState } from "react";
import manifest from "@/lib/media-manifest.json";

type Media = {
  logo?: string;
  banner?: string;
  sourceUrl?: string;
  siteName?: string;
};
const media = manifest as {
  skills: Record<string, Media>;
  resources: Record<string, Media>;
};
export function sourceMedia(kind: "skills" | "resources", id: string) {
  return media[kind][id];
}
export function SourceLogo({
  src,
  name,
  className = "",
}: {
  src?: string;
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`source-logo ${className}`} title={name}>
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} logo`}
          width={44}
          height={44}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="brand-fallback"
          aria-label={`${name}; source logo unavailable`}
        >
          {name
            .replace(/[^a-z0-9]/gi, "")
            .slice(0, 2)
            .toUpperCase()}
        </span>
      )}
    </span>
  );
}
const sharedResourceBanners = new Map<string, number>();
for (const entry of Object.values(media.resources)) {
  if (entry.banner) {
    sharedResourceBanners.set(entry.banner, (sharedResourceBanners.get(entry.banner) ?? 0) + 1);
  }
}

export function CatalogArtwork({
  kind,
  id,
  name,
  label,
  feature = false,
}: {
  kind: "skills" | "resources";
  id: string;
  name: string;
  label: string;
  feature?: boolean;
}) {
  const asset = sourceMedia(kind, id);
  const [failed, setFailed] = useState(false);
  const banner = kind === "resources" && asset?.banner && sharedResourceBanners.get(asset.banner) === 1
    ? asset.banner
    : undefined;
  const hasSourceArtwork = !!banner && !failed;
  const seed = [...id].reduce((sum, char) => Math.imul(sum, 31) + char.charCodeAt(0) | 0, 0) >>> 0;
  return (
    <div
      className={`catalog-artwork catalog-cover${feature ? " catalog-cover-feature" : ""}`}
      data-tone={seed % 5}
      data-long-title={name.length > 32}
      data-motif={id === "orchestrator/gravitas" ? "checks" : seed % 4}
    >
      {hasSourceArtwork ? (
        <img
          className="catalog-banner"
          src={banner}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="cover-print" aria-hidden="true">
          <span className="cover-plate"><i /><i /><i /></span>
          <span className="cover-copy">
            <span className="cover-discipline">{label}</span>
            <span className="cover-name">{name}</span>
          </span>
        </div>
      )}
      {!feature && <span className="artwork-open" aria-hidden="true">↗</span>}
    </div>
  );
}
