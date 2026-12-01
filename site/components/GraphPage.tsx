"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { skillHref } from "@/lib/catalog";
import { GraphSection } from "./neural-graph/GraphSection";
import type { Skill, Domain } from "@/lib/registry";
export function GraphPage({
  skills,
  domains,
}: {
  skills: Skill[];
  domains: Domain[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  return (
    <div className="page-wrap graph-page">
      <GraphSection
        skills={skills}
        domains={domains}
        query={query}
        onQueryChange={setQuery}
        onSelectSkill={(skill) => {
          router.push(skillHref(skill));
        }}
        onDomainFocus={(id) =>
          router.push(`/skills${id === "all" ? "" : `?category=${id}`}`)
        }
      />
    </div>
  );
}
