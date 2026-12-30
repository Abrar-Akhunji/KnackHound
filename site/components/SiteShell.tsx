import { SiteBackdrop } from "./motion/SiteBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import { FooterRainforest } from "./motion/FooterRainforest";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Cpu, Github, Network, Sparkles } from "lucide-react";
import { Header } from "./navigation/Header";
import { PlaybookLink, PlaybookTransitionProvider } from "./navigation/PlaybookTransition";
import { generatedAt, stats } from "@/lib/site-meta";
import release from "../../catalog/counts.json";
import { repositoryUrl } from "@/lib/brand";

const FOOTER_DOMAINS = [
  { id: "orchestrator", label: "Orchestration" },
  { id: "ui-ux", label: "Design & UX" },
  { id: "frontend", label: "Frontend" },
  { id: "architecture", label: "Architecture" },
  { id: "engineering-ops", label: "Engineering" },
  { id: "security-bug-bounty", label: "Security" },
  { id: "media", label: "Media & Motion" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <PlaybookTransitionProvider>
      <SiteBackdrop />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <FooterRainforest>
        <div className="kh-footer-inner">
          <section className="kh-footer-banner" aria-labelledby="kh-footer-call-title">
            <div className="kh-footer-banner-copy">
              <h2 id="kh-footer-call-title">
                Ready to route every skill?
                <span>Let’s hunt.</span>
              </h2>
              <div className="kh-footer-actions">
                <Link className="kh-footer-btn is-solid" href="/mcp" prefetch={false} data-cursor="Connect">
                  Connect agent
                </Link>
                <PlaybookLink className="kh-footer-btn is-outline" data-cursor="Daylight">
                  Motion Playbook
                </PlaybookLink>
              </div>
            </div>
          </section>

          <div className="kh-footer-grid">
            <div className="kh-footer-brand-col">
              <BrandLogo />
              <p>
                Route every task.
                <br />
                Verify every skill.
              </p>
            </div>

            <nav className="kh-footer-col" aria-label="Catalog">
              <h3>Catalog</h3>
              <ul>
                <li><Link href="/">Discover</Link></li>
                <li><Link href="/skills">Skills ({stats.skills})</Link></li>
                <li><Link href="/resources">Resources ({stats.resources})</Link></li>
                <li><Link href="/reviewed" prefetch={false}>Reviewed collection</Link></li>
                <li><Link href="/submit">Submit a link</Link></li>
                <li><Link href="/graph">Skill map</Link></li>
                <li><PlaybookLink>Motion Playbook</PlaybookLink></li>
                <li><Link href="/skills/motion-film-kit" prefetch={false}>Motion Film Kit</Link></li>
                <li><Link href="/mcp" prefetch={false}>Connect with MCP</Link></li>
              </ul>
            </nav>

            <nav className="kh-footer-col" aria-label="Domains">
              <h3>Domains</h3>
              <ul>
                {FOOTER_DOMAINS.map((item) => (
                  <li key={item.id}>
                    <Link href={`/skills?category=${item.id}`}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="kh-footer-col" aria-label="Project">
              <h3>Project</h3>
              <ul>
                <li><a href="/llms.txt">Agent guide (llms.txt)</a></li>
                <li>
                  <a href={`${repositoryUrl}/tree/main/bench`} target="_blank" rel="noreferrer">
                    Benchmarks <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a href={`${repositoryUrl}/blob/main/THIRD_PARTY_NOTICES.md`} target="_blank" rel="noreferrer">
                    Licenses &amp; notices <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </li>
                <li><Link href="/mcp" prefetch={false}>CLI exporter</Link></li>
                <li><Link href="/admin" prefetch={false}>Admin review</Link></li>
                <li>
                  <a href={repositoryUrl} target="_blank" rel="noreferrer">
                    GitHub repository <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </li>
                <li><Link href="/about" prefetch={false}>About</Link></li>
                <li><Link href="/contact" prefetch={false}>Contact</Link></li>
                <li><Link href="/terms" prefetch={false}>Terms and licenses</Link></li>
              </ul>
            </nav>
          </div>

          <div className="kh-footer-bottom">
            <div className="kh-footer-legal">
              <p>
                © {new Date(generatedAt).getUTCFullYear()} KnackHound · Built by Abrar Akhunji ·{" "}
                {stats.skills} skills · {stats.resources} resources · {stats.domains} domains ·{" "}
                <a href="/api/release">v{release.version} · {release.revision}</a>
              </p>
              <div className="kh-footer-icons" aria-label="Quick links">
                <a href={repositoryUrl} target="_blank" rel="noreferrer" aria-label="GitHub repository">
                  <Github size={15} />
                </a>
                <Link href="/mcp" prefetch={false} aria-label="MCP integration">
                  <Cpu size={15} />
                </Link>
                <a href="/llms.txt" aria-label="Agent guide llms.txt">
                  <BookOpen size={15} />
                </a>
                <Link href="/graph" aria-label="Skill map">
                  <Network size={15} />
                </Link>
                <PlaybookLink aria-label="Motion Playbook">
                  <Sparkles size={15} />
                </PlaybookLink>
              </div>
            </div>
            <div className="kh-footer-badges">
              <a href="https://smollaunch.com" target="_blank" rel="noopener">
                <img
                  src="https://smollaunch.com/badges/featured.svg"
                  alt="KnackHound — Featured on Smol Launch"
                  loading="lazy"
                  width={250}
                  height={60}
                />
              </a>
            </div>
          </div>
        </div>
      </FooterRainforest>
    </PlaybookTransitionProvider>
  );
}
