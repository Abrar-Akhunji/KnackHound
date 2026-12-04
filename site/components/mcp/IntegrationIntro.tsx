import { ArrowDown, ArrowUpRight, FileText, Radar, PackageCheck } from "lucide-react";

export type IntegrationPhase = "idle" | "finding" | "expanding" | "handoff" | "done";

const steps = [
  { label: "Brief", icon: FileText },
  { label: "Match", icon: Radar },
  { label: "Kit", icon: PackageCheck },
];

export function IntegrationIntro() {
  return (
    <header className="kh-mcp-intro">
      <p className="kh-eyebrow">KnackHound MCP</p>
      <h1 id="mcp-title">From brief to task kit.</h1>
      <p>Get the skills, references, and checks your agent needs for the work in front of it.</p>
      <nav className="kh-mcp-jump" aria-label="On this page">
        <a href="#task-finder">Find a kit <ArrowDown size={15} aria-hidden="true" /></a>
        <a href="#connect-agent">Connect your agent <ArrowUpRight size={15} aria-hidden="true" /></a>
      </nav>
    </header>
  );
}

export function IntegrationRoute({ phase, needsReview = false }: { phase: IntegrationPhase; needsReview?: boolean }) {
  const active = phase === "finding" || needsReview ? 1 : phase === "idle" ? 0 : 2;
  return (
    <ol className="kh-mcp-route" data-phase={phase} aria-hidden="true">
      {steps.map(({ icon: Icon, label }, index) => (
        <li key={label} data-active={index === active ? "" : undefined} data-visited={index < active ? "" : undefined}>
          <i><Icon size={21} strokeWidth={1.65} /></i>
          <small>{label}</small>
        </li>
      ))}
    </ol>
  );
}
