import { SiteBackdrop } from "./motion/SiteBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Header } from "./navigation/Header";
import { PlaybookLink, PlaybookTransitionProvider } from "./navigation/PlaybookTransition";
import { generatedAt, stats } from "@/lib/registry";
import { formatDate } from "@/lib/catalog";
import { repositoryUrl } from "@/lib/brand";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <PlaybookTransitionProvider>
      <SiteBackdrop />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <footer className="site-footer kh-footer">
        <section className="kh-footer-call">
          <p className="kh-eyebrow">Off the leash</p>
          <h2>
            Give your agent a nose<span className="kh-dot" aria-hidden="true" />
          </h2>
          <div className="kh-footer-actions">
            <Link className="kh-button kh-button-blaze" href="/mcp">
              Connect your agent <ArrowUpRight size={18} />
            </Link>
            <a className="kh-button kh-button-ghost" href={repositoryUrl} target="_blank" rel="noreferrer">
              Star on GitHub <ArrowUpRight size={18} />
            </a>
          </div>
        </section>
        <div className="footer-top">
          <div>
            <BrandLogo />
            <p>
              Finds the right skill for every agent task, and says so when nothing fits.
              <br />
              Built and maintained by Abrar Akhunji.
            </p>
          </div>
          <nav aria-label="Footer">
            <Link href="/skills">Browse skills</Link>
            <Link href="/resources">Find resources</Link>
            <PlaybookLink>Motion Playbook</PlaybookLink>
            <Link href="/mcp">Connect with MCP</Link>
            <a href="/llms.txt">Agent guide</a>
            <a href={repositoryUrl} target="_blank" rel="noreferrer">
              Repository <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>
            {stats.skills} skills · {stats.resources} resources · {stats.domains} domains
          </span>
          <span>
            Catalog snapshot <time dateTime={generatedAt}>{formatDate(generatedAt)}</time>
          </span>
        </div>
      </footer>
    </PlaybookTransitionProvider>
  );
}
