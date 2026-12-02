"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Domain, Resource, Skill } from "@/lib/registry";
import { domainNames } from "@/lib/catalog";
import { SkillCard } from "@/components/explorer/SkillCard";
import { ResourceCard } from "@/components/explorer/ResourceCard";

type Props = {
  featuredSkills: Skill[];
  featuredResources: Resource[];
  domains: Domain[];
  stats: { skills: number; resources: number; domains: number; featured: number };
};

export function CatalogSpotlight({ featuredSkills, featuredResources, domains, stats }: Props) {
  const [tab, setTab] = useState<"skills" | "resources">("skills");

  return (
    <section className="kh-library kh-section" aria-labelledby="kh-library-title">
      <header className="kh-section-head kh-section-head-row" data-reveal>
        <div>
          <p className="kh-eyebrow">The pack</p>
          <h2 id="kh-library-title">
            {stats.skills} curated skills &amp; {stats.resources} resources across {stats.domains} domains.
          </h2>
        </div>
        <div className="kh-library-controls">
          <div className="kh-seg-tabs" role="tablist" aria-label="Catalog preview">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "skills"}
              onClick={() => setTab("skills")}
              data-cursor="Skills"
            >
              Featured Skills
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "resources"}
              onClick={() => setTab("resources")}
              data-cursor="Resources"
            >
              Developer Resources
            </button>
          </div>
          <Link
            className="kh-text-link"
            href={tab === "skills" ? "/skills" : "/resources"}
            data-cursor="Browse"
          >
            Browse all {tab === "skills" ? stats.skills : stats.resources} <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>

      <div className="kh-domain-cloud" data-reveal>
        {domains.map((domain) => (
          <Link key={domain.id} href={`/skills?category=${domain.id}`} data-cursor="Filter">
            {domainNames[domain.id]}
            <sup>{domain.skillCount}</sup>
          </Link>
        ))}
      </div>

      {tab === "skills" ? (
        <div className="kh-featured">
          {featuredSkills.map((skill) => (
            <div key={skill.id} data-reveal>
              <SkillCard skill={skill} />
            </div>
          ))}
        </div>
      ) : (
        <div className="kh-featured">
          {featuredResources.map((resource) => (
            <div key={resource.id} data-reveal>
              <ResourceCard resource={resource} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
