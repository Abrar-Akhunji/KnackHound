import { SiteBackdrop } from "./motion/SiteBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import { ActionLink } from "./motion/ActionLink";
import { ArrowUpRight } from "lucide-react";
import { Header } from "./navigation/Header";
import { generatedAt, stats } from "@/lib/registry";
import { formatDate } from "@/lib/catalog";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteBackdrop />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <footer className="site-footer">
        <section className="footer-invitation">
          <h2>Browse the <em>skill library.</em></h2>
          <ActionLink href="/skills">Browse skills</ActionLink>
          <span className="footer-orbits" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </section>
        <div className="footer-top">
          <div>
            <BrandLogo />
            <p>
              Agent instructions and developer resources.
              <br />
              Collected and maintained by Abrar Akhunji.
            </p>
          </div>
          <nav aria-label="Footer">
            <Link href="/skills">Browse skills</Link>
            <Link href="/resources">Find resources</Link>
            <Link href="/playbook" prefetch={false}>Motion Playbook</Link>
            <Link href="/mcp">Connect with MCP</Link>
            <a href="/llms.txt">Agent guide</a>
            <a
              href="https://github.com/abrar225/KnackHound"
              target="_blank"
              rel="noreferrer"
            >
              Repository <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>
            {stats.skills} skills · {stats.resources} resources ·{" "}
            {stats.domains} domains
          </span>
          <span>
            Catalog snapshot{" "}
            <time dateTime={generatedAt}>{formatDate(generatedAt)}</time>
          </span>
        </div>
      </footer>
    </>
  );
}
