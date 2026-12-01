"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, Terminal } from "lucide-react";
import { recordSkillView } from "@/lib/catalog";
import { CopyButton } from "@/components/ui/CopyButton";

const targets = [
  { id: "claude", label: "Claude", destination: ".claude/skills" },
  { id: "cursor", label: "Cursor", destination: ".cursor/skills" },
  {
    id: "antigravity",
    label: "Antigravity",
    destination: ".agents/skills",
  },
  { id: "agents", label: "Other agents", destination: ".agents/skills" },
] as const;

export function SkillExportActions({ id, slug }: { id: string; slug: string }) {
  const [target, setTarget] = useState<string>("claude");
  const [manualOpen, setManualOpen] = useState(false);
  const [instructions, setInstructions] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!manualOpen || instructions !== null) return;
    const controller = new AbortController();
    fetch(`/api/skill?id=${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "Could not load source Markdown. Try opening the original files.",
          );
        return response.json();
      })
      .then((detail) => {
        setInstructions(detail.instructions);
        setError(null);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setError(error.message);
      });
    return () => controller.abort();
  }, [id, manualOpen, instructions]);
  const selected = targets.find((entry) => entry.id === target) ?? targets[0];
  const command = `node bin/vibe-skills.js export --target ${selected.id} --ids ${id}`;
  return (
    <section
      className="detail-export"
      id="detail-export"
      aria-labelledby="detail-export-title"
    >
      <p className="detail-rail-label">
        <ArrowDownToLine size={15} /> Add to your workflow
      </p>
      <h2 id="detail-export-title">Take this skill with you.</h2>
      <label className="detail-target-label" htmlFor="skill-export-target">
        Your agent
      </label>
      <select
        id="skill-export-target"
        value={target}
        onChange={(event) => setTarget(event.target.value)}
      >
        {targets.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.label}
          </option>
        ))}
      </select>
      <p className="detail-export-command">
        <Terminal size={14} />
        <code>{command}</code>
      </p>
      <CopyButton
        value={command}
        label="Copy export command"
        className="detail-copy-command"
      />
      <p className="detail-export-note">
        Run from the library checkout. The CLI copies files into{" "}
        <code>
          {selected.destination}/{slug}
        </code>{" "}
        relative to your current directory. Add{" "}
        <code>--out /path/to/project</code> to choose another project.
      </p>
      <details
        className="detail-manual-copy"
        onToggle={(event) => setManualOpen(event.currentTarget.open)}
      >
        <summary>Prefer the instructions only?</summary>
        <p>Copy the full source Markdown, including its frontmatter.</p>
        {instructions !== null ? (
          <CopyButton value={instructions} label="Copy SKILL.md" />
        ) : (
          <p role="status">{error ?? "Loading source Markdown…"}</p>
        )}
      </details>
    </section>
  );
}

export function SkillVisitRecorder({ id }: { id: string }) {
  const recorded = useRef<string | null>(null);
  useEffect(() => {
    if (recorded.current !== id) {
      recorded.current = id;
      recordSkillView(id);
    }
  }, [id]);
  return null;
}
