import "./stats.css";
import type { Metadata } from "next";
import { StatsView } from "@/components/stats/StatsView";

// The maintainer's private view of the feedback data (docs/FEEDBACK.md). It is not in the sitemap,
// asks search engines not to index it, and shows nothing without the secret key.
export const metadata: Metadata = {
  title: "Feedback statistics | KnackHound",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <section className="page-wrap kh-stats" aria-labelledby="stats-title">
      <p className="stats-kicker">KnackHound / Private analytics</p>
      <h1 id="stats-title" className="text-2xl font-semibold">Feedback statistics</h1>
      <StatsView />
    </section>
  );
}
