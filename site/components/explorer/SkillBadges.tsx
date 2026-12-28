import type { Quality } from "@/lib/registry";

const componentLabels: Record<string, string> = {
  license: "License evidence",
  structure: "Structure and quality checks",
  trust: "Trust scan",
  recency: "Upstream recency",
  popularity: "Repository stars",
  usage: "Reported outcomes",
};

/** License, delivery tier and composite quality, with the quality breakdown always visible. */
export function SkillBadges({ license, quality }: { license: string; quality: Quality }) {
  const verified = quality.deliverable && !["unverified", "unknown", "unlicensed"].includes(license);
  return (
    <section className="skill-badges" aria-label="License and catalog signals">
      <ul className="skill-badge-row">
        <li className={verified ? "skill-badge is-good" : "skill-badge is-warn"}>
          <span>License</span> {verified ? license : "Unverified"}
        </li>
        <li className={quality.deliverable ? "skill-badge is-good" : "skill-badge is-warn"}>
          <span>Tier</span> {quality.tier}
        </li>
        <li className="skill-badge">
          <span>Catalog signals</span> {quality.score}/100
        </li>
      </ul>
      <details className="skill-quality-breakdown">
        <summary>What the catalog score measures</summary>
        <dl>
          {Object.entries(quality.components).map(([name, value]) => (
            <div key={name}>
              <dt>{componentLabels[name] ?? name}</dt>
              <dd>
                <meter min={0} max={1} value={value} aria-label={componentLabels[name] ?? name} /> {Math.round(value * 100)}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          These are trust and provenance signals: license evidence, structure, a static scan, upstream activity and
          stars. They are not evidence that the skill works for your task, and a signal that is not available counts
          as 50. The score only orders search results; it never makes a skill deliverable.
        </p>
      </details>
    </section>
  );
}
