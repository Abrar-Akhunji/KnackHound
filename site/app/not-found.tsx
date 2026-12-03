import Link from "next/link";
import { ArrowRight, Compass, Cpu, Layers, Search, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/BrandLogo";
import { HeroAuraField } from "@/components/home/HeroAuraField";
import { PlaybookLink } from "@/components/navigation/PlaybookTransition";
import counts from "../../catalog/counts.json";

export default function NotFound() {
  return (
    <section className="kh-404" aria-labelledby="kh-404-title">
      <HeroAuraField />

      <div className="kh-404-stage">
        <div className="kh-404-emblem" aria-hidden="true">
          <span className="kh-404-ring" />
          <span className="kh-404-digit">4</span>
          <span className="kh-404-badge">
            <BrandMark className="kh-404-mark" />
          </span>
          <span className="kh-404-digit">4</span>
        </div>

        <p className="kh-404-status">
          <span className="kh-provider-status-dot" aria-hidden="true" />
          <span>HTTP 404 · UNMAPPED TRAIL · SCENT COLD</span>
        </p>

        <h1 id="kh-404-title" className="kh-404-title">
          This trail led off the map.
        </h1>

        <p className="kh-404-copy">
          KnackHound could not match that path in the curated index. Search the catalog below or jump back to an active trail.
        </p>

        <form action="/skills" method="get" className="kh-404-search" role="search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            name="q"
            placeholder="Search 192 skills by framework, workflow, or domain..."
            aria-label="Search skills"
            autoComplete="off"
          />
          <button type="submit" className="kh-404-go" data-cursor="Search">
            <span>Track</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </form>

        <nav className="kh-404-routes" aria-label="Recovery routes">
          <Link href="/" className="kh-404-card" data-cursor="Home">
            <Compass size={16} aria-hidden="true" />
            <span>
              <strong>Discover</strong>
              <small>Return to landing page</small>
            </span>
          </Link>
          <Link href="/skills" className="kh-404-card" data-cursor="Skills">
            <Layers size={16} aria-hidden="true" />
            <span>
              <strong>Skills catalog</strong>
              <small>Browse {counts.curated} curated skills</small>
            </span>
          </Link>
          <PlaybookLink href="/playbook" className="kh-404-card is-blaze" data-cursor="Playbook">
            <Sparkles size={16} aria-hidden="true" />
            <span>
              <strong>Motion Playbook</strong>
              <small>Explore 237 live animations</small>
            </span>
          </PlaybookLink>
          <Link href="/mcp" className="kh-404-card" data-cursor="MCP">
            <Cpu size={16} aria-hidden="true" />
            <span>
              <strong>Connect via MCP</strong>
              <small>Wire up your coding agent</small>
            </span>
          </Link>
        </nav>
      </div>
    </section>
  );
}
