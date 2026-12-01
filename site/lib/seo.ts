import type { Metadata } from "next";
import { siteName } from "./brand";

function configuredOrigin() {
  const raw = process.env.KNACKHOUND_SITE_URL || process.env.KNACKHOUND_ORIGIN ||
    // Deployments configured before the rename still set the old names.
    process.env.SKILLKIT_SITE_URL || process.env.SKILLKIT_ORIGIN;
  if (!raw) return undefined;
  const url = new URL(raw);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Set KNACKHOUND_SITE_URL to a full site origin with no path, credentials, query or fragment.");
  }
  return url.origin;
}

export const siteOrigin = configuredOrigin();
export const absolute = (pathname: string) => siteOrigin ? new URL(pathname, siteOrigin).href : undefined;

export function pageMetadata(pathname: string, title: string, description: string): Metadata {
  const url = absolute(pathname);
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: { type: "website", siteName, title, description, ...(url ? { url } : {}) },
    twitter: { card: "summary", title, description },
  };
}
