import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PlaybookLink } from "@/components/navigation/PlaybookTransition";
import { HeroAuraField } from "./HeroAuraField";
import { HeroProviderArc } from "./HeroProviderArc";
import { HeroSearchBar } from "./HeroSearchBar";

const num = new Intl.NumberFormat("en");

type Props = {
  stats: { skills: number; resources: number };
  atlas: { routable: number };
  motionCount: number;
  mcpUrl: string;
  guideUrl: string;
};

export function HeroSection({ stats, atlas, motionCount, mcpUrl, guideUrl }: Props) {
  return (
    <section className="kh-hero kh-hero-centered" aria-labelledby="kh-hero-title">
      <HeroAuraField />

      <div className="kh-hero-stage">
        <header className="kh-hero-copy">
          <h1 id="kh-hero-title" className="kh-hero-headline">
            The right skills for <br className="kh-hero-title-break" />every agent task.
          </h1>
          <p className="kh-lede kh-hero-lede">
            KnackHound is an open-source skill router for AI agents. Describe the job to find
            verified instructions, resources, and checks, or connect your agent over MCP.
          </p>
        </header>

        <HeroSearchBar defaultPlaceholder="Redesign my portfolio website in React" />

        <div className="kh-hero-links kh-hero-links-centered">
          <Link href="/mcp" data-cursor="Connect">
            Connect your agent <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <PlaybookLink className="kh-hero-playbook" data-cursor="Daylight">
            <span className="toggle-sun" aria-hidden="true" />
            Motion Playbook
          </PlaybookLink>
        </div>

        <HeroProviderArc mcpUrl={mcpUrl} guideUrl={guideUrl} />

        <ul className="kh-hero-catalog" aria-label="KnackHound catalog">
          <li><Link href="/skills" prefetch={false}><strong>{stats.skills}</strong> curated skills</Link></li>
          <li><strong>{num.format(atlas.routable)}</strong> verified community skills</li>
          <li><Link href="/resources" prefetch={false}><strong>{stats.resources}</strong> resources</Link></li>
          <li><PlaybookLink><strong>{motionCount}</strong> motion examples</PlaybookLink></li>
        </ul>
      </div>
    </section>
  );
}
