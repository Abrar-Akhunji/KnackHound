import type { CSSProperties } from "react";

export const domainNames: Record<string, string> = {
  orchestrator: "Orchestration",
  planning: "Planning",
  architecture: "Architecture",
  "engineering-ops": "Engineering",
  "ui-ux": "Design & UX",
  frontend: "Frontend",
  mobile: "Mobile",
  "backend-api": "Backend & API",
  "security-bug-bounty": "Security",
  automations: "Automation",
  "scraping-leads": "Search & outreach",
  "social-media": "Writing & social",
  media: "Media",
  "agent-tooling": "Agent tooling",
};
const colors = [
  "#ffffff",
  "#dedede",
  "#c4c4c4",
  "#aaaaaa",
  "#efefef",
  "#cecece",
  "#b8b8b8",
];
export function categoryStyle(id: string): CSSProperties {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return { "--category-color": colors[hash % colors.length] } as CSSProperties;
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
export function skillTitle(name: string) {
  return name
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
export const VIEW_KEY = "skills:views:v1";
export type ViewCounts = Record<string, number>;
export function readViewCounts(): ViewCounts {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "{}");
    if (!data || Array.isArray(data) || typeof data !== "object") return {};
    return Object.fromEntries(
      Object.entries(data).filter(
        ([, count]) =>
          typeof count === "number" && Number.isSafeInteger(count) && count > 0,
      ),
    );
  } catch {
    return {};
  }
}

export function recordSkillView(id: string): ViewCounts {
  const current = readViewCounts();
  const next = { ...current, [id]: (current[id] ?? 0) + 1 };
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify(next));
  } catch {
    /* Browsing still works when storage is unavailable. */
  }
  return next;
}

export function quoteShellArgument(value: string) {
  return "'" + value.split("'").join("'\"'\"'") + "'";
}

export function skillHref(skill: { id: string }) {
  return `/skills/${skill.id.split("/").map(encodeURIComponent).join("/")}`;
}
