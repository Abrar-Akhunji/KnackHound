import Link from "next/link";
import { ReviewQueue } from "@/components/community/ReviewQueue";

export const metadata = { title: "Submission review | KnackHound", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <article className="page-wrap kh-community">
      <nav><Link href="/reviewed">← Reviewed collection</Link><Link href="/stats">Statistics</Link><Link href="/submit">Submit a link →</Link></nav>
      <header><small>Administrator</small><h1>Submission review</h1></header>
      <ReviewQueue />
    </article>
  );
}
