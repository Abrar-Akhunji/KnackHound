import "@astryxdesign/core/astryx.css";
import { Suspense } from "react";
import { pageMetadata } from "@/lib/seo";
import { Stack } from "@astryxdesign/core/Stack";
import { IntegrationPage } from "@/components/mcp/IntegrationPage";
import { IntegrationIntro, IntegrationRoute } from "@/components/mcp/IntegrationIntro";
import snapshot from "../../../catalog/federated/snapshot.json";
import "./integration.css";

export const metadata = pageMetadata("/mcp", "Find a task kit | KnackHound", "Select skills and resources for your brief and connect your agent to KnackHound.");

export default function Page() {
  return (
    <Suspense
      fallback={
        <section className="page-wrap integration-page kh-mcp" aria-labelledby="mcp-title">
          <section className="kh-mcp-masthead">
            <IntegrationIntro />
            <IntegrationRoute phase="idle" />
          </section>
          <p role="status" className="kh-mcp-progress">Loading the task finder…</p>
        </section>
      }
    >
      <IntegrationPage catalogStatus={<CatalogStatus />} />
    </Suspense>
  );
}

type Counts = {
  discovered: number;
  parsed?: number;
  deduplicated?: number;
  licenseEligible?: number;
  qualityPassed?: number;
  contentDeliverable?: number;
  valid: number;
  licensed: number;
  unique: number;
  reviewed: number;
  autoVerified?: number;
  approved: number;
  mirrored: number;
  routable: number;
  metadataOnly?: number;
  quarantined?: number;
};
type TierCounts = { count: number; unique: number; mirrored: number; routable: number };
type Snapshot = {
  verifiedAt: string;
  funnel?: { totals: Counts; tiers: Record<string, Counts>; licenseTiers?: Record<string, TierCounts> };
};

function CatalogStatus() {
  const { funnel, verifiedAt }: Snapshot = snapshot;
  if (!funnel) return null;
  const { totals, tiers, licenseTiers } = funnel;
  const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(verifiedAt));
  const labels: Record<string, string> = { "first-party": "Publisher repositories", directory: "Directories", community: "Community repositories" };
  return (
    <Stack as="section" gap={2} className="border-t border-white/15 pt-4">
      <h3 className="font-semibold">Skill Atlas</h3>
      <p>
        {totals.discovered} discovered · {totals.parsed ?? totals.reviewed} parsed · {totals.deduplicated ?? totals.unique} deduplicated ·{" "}
        {totals.licenseEligible ?? totals.licensed} license-eligible · {totals.qualityPassed ?? totals.valid} quality-passed ·{" "}
        {totals.contentDeliverable ?? totals.routable} content-deliverable
      </p>
      <p className="text-sm text-bone-muted">
        {totals.mirrored} text-only mirrors ({totals.metadataOnly ?? 0} metadata-only, {totals.quarantined ?? 0} quarantined) ·{" "}
        <time dateTime={verifiedAt}>{date}</time>
      </p>
      <details className="text-sm text-bone-muted">
        <summary className="cursor-pointer">Discovery by source type and license tier</summary>
        <ul className="mt-2 space-y-1">
          {Object.entries(tiers).map(([tier, counts]) => (
            <li key={tier}>{labels[tier] || tier} · {counts.discovered} discovered · {counts.parsed ?? 0} parsed · {counts.contentDeliverable ?? counts.routable} deliverable</li>
          ))}
          {licenseTiers && Object.entries(licenseTiers).map(([lt, counts]) => (
            <li key={lt}>License tier ({lt}) · {counts.count} entries · {counts.mirrored} mirrored · {counts.routable} deliverable</li>
          ))}
        </ul>
      </details>
      <a className="text-link" href="https://github.com/abrar225/KnackHound/blob/main/docs/SOURCES.md">Source policy and counts</a>
    </Stack>
  );
}
