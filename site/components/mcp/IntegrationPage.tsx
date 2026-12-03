"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Stack } from "@astryxdesign/core/Stack";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { CopyButton } from "@/components/ui/CopyButton";

type CandidateCard = {
  kitId: string;
  title: string;
  status: string;
  skills: string[];
  resources: string[];
  check: string;
  misses?: string;
};

type Kit = {
  motion?: ({ id: string; title: string; path: string } | string)[];
  kitId?: string;
  status: string;
  question?: string;
  choices?: { id: string; title: string }[];
  constraints?: string[];
  gaps?: string[];
  skills?: { id: string; reason: string; license: string; prerequisites?: string[] }[];
  resources?: { id: string; name: string; url: string; why: string; pricing: string }[];
  stages?: { id: string; outcome?: string; check: string; skills: string[]; resources: string[] }[];
  alternatives?: CandidateCard[];
  candidates?: { id: string; reason: string; license: string; why?: string; covers?: string[]; missing?: string[]; role?: string }[];
  outcome?: "verified_fit" | "partial_fit" | "needs_info" | "no_verified_fit";
  interpretedAs?: string;
  next?: string;
};

const outcomeHeading: Record<string, string> = {
  verified_fit: "Your kit",
  partial_fit: "Partial kit: some of the brief is not covered",
  needs_info: "One question first",
  no_verified_fit: "No verified kit",
};

export function IntegrationPage({ initialTask = "", catalogStatus }: { initialTask?: string; catalogStatus: ReactNode }) {
  const searchParams = useSearchParams();
  const queryTask = (searchParams.get("task") ?? initialTask).slice(0, 8000);
  const [task, setTask] = useState(queryTask);
  const [origin, setOrigin] = useState("");
  const [kit, setKit] = useState<Kit>();
  const [alternatives, setAlternatives] = useState<CandidateCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [handoff, setHandoff] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>();
  const pending = useRef<AbortController | null>(null);

  async function selectCard(kitId: string, brief: string, workflow?: string, signal?: AbortSignal) {
    const res = await fetch("/api/kit?format=detail", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kitId, request: { task: brief, ...(workflow ? { workflow } : {}) } }),
      signal,
    });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as Kit;
  }

  async function find(brief: string, workflow?: string) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setErr("");
    setKit(undefined);
    setAlternatives([]);
    setSelectedWorkflow(workflow);
    setHandoff("");
    try {
      const request = { task: brief, ...(workflow ? { workflow } : {}) };
      const cardRes = await fetch("/api/kit?format=card", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      if (!cardRes.ok) throw new Error(await cardRes.text());
      const card: Kit = await cardRes.json();
      if (!controller.signal.aborted) setAlternatives(card.alternatives || []);
      const full = card.kitId ? await selectCard(card.kitId, brief, workflow, controller.signal) : card;
      if (!controller.signal.aborted) setKit(full);
    } catch (error) {
      if (!controller.signal.aborted) setErr(error instanceof Error ? error.message : "Could not load a kit.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    setOrigin(window.location.origin);
    setTask(queryTask);
    if (queryTask.trim()) void find(queryTask);
    return () => pending.current?.abort();
  }, [queryTask]);

  async function prepareHandoff() {
    if (!kit) return;
    const controller = new AbortController();
    pending.current?.abort();
    pending.current = controller;
    setBusy(true);
    setErr("");
    try {
      const response = await fetch("/api/kit?format=handoff", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ task, workflow: selectedWorkflow }), signal: controller.signal });
      if (!response.ok) throw new Error(await response.text());
      const result = await response.text();
      if (!controller.signal.aborted) setHandoff(result);
    } catch (error) {
      if (!controller.signal.aborted) setErr(error instanceof Error ? error.message : "Could not prepare instructions.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <section className="page-wrap integration-page">
      <header className="page-heading">
        <h1>Find your task kit.</h1>
        <p>Describe the work. Take the skills, references and checks that fit it into your next conversation.</p>
      </header>
      <section className="integration-layout">
        <article className="setup-guide">
          <Stack gap={5}>
            <form className="rounded-xl border border-white/10 bg-obsidian-850 p-5" onSubmit={(e) => { e.preventDefault(); if (task.trim()) void find(task); }}>
              <Stack gap={3}>
                <TextArea label="What are you working on?" value={task} maxLength={8000}
                  placeholder="Redesign my portfolio website in React for design recruiters."
                  onChange={(value) => {
                    pending.current?.abort();
                    setTask(value); setKit(undefined); setHandoff(""); setErr(""); setBusy(false);
                  }} />
                <button type="submit" className="button self-start disabled:opacity-50" disabled={busy || !task.trim()}>
                  {busy ? "Working…" : "Find my kit"}
                </button>
              </Stack>
            </form>
            {err && <p role="alert">{err}</p>}
            <section aria-live="polite" aria-busy={busy}>
              {kit?.outcome && <h2 className="text-2xl font-semibold" data-outcome={kit.outcome}>{outcomeHeading[kit.outcome]}</h2>}
              {kit?.constraints && kit.constraints.length > 0 && <p className="text-bone-muted">Constraints detected: {kit.constraints.join(", ")}</p>}
              {kit?.interpretedAs && <p className="text-bone-muted">Read as: {kit.interpretedAs}</p>}
              {kit?.question && <Stack gap={3}><p className="text-lg">{kit.question}</p>
                {kit.choices?.map((choice) => <Button key={choice.id} label={choice.title} variant="secondary"
                  onClick={() => void find(task, choice.id)} />)}</Stack>}
              {kit?.skills && <Stack gap={4}>
                {Boolean(kit.skills.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Skills · {kit.skills.length}</h3>
                  {kit.skills.map((s) => <article key={s.id} className="space-y-2 border-t border-white/15 py-4">
                    <a className="font-mono text-sm font-semibold underline underline-offset-4" href={"/api/kit?" + new URLSearchParams({ id: s.id, format: "markdown" })}>{s.id}</a>
                    <p className="text-bone">{s.reason}</p>
                    <small className="text-bone-muted">{s.license} · <a className="underline" href={"/api/kit?" + new URLSearchParams({ id: s.id, format: "archive" })}>Download this skill</a></small>
                    {s.prerequisites && <p>Requires {s.prerequisites.join(", ")}</p>}
                  </article>)}
                </section>}
                {Boolean(kit.resources?.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Resources · {kit.resources?.length}</h3>
                  {kit.resources?.map((r) => <article key={r.id} className="space-y-2 border-t border-white/15 py-4">
                    <a className="font-semibold underline underline-offset-4" href={r.url}>{r.name}</a> <small className="text-bone-muted">{r.pricing}</small><p className="text-bone">{r.why}</p>
                  </article>)}
                </section>}
                {Boolean(kit.stages?.length) && <section><h3 className="mb-2 font-semibold">Checks</h3>
                  <ol className="list-decimal space-y-2 pl-5">{kit.stages?.map((s) => <li key={s.id}>{s.check}</li>)}</ol></section>}
                {Boolean(kit.motion?.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Motion Playbook examples</h3>
                  <ul className="space-y-2">
                    {kit.motion?.map((entry) => {
                      const item = typeof entry === "string"
                        ? { id: entry, path: `/playbook/${entry}`, title: entry.replaceAll("-", " ") } : entry;
                      return <li key={item.id}>
                        <a href={item.path} className="underline underline-offset-4">{item.title}</a>
                        {" · "}<a href={`/api/kit?motion=${item.id}&format=markdown`} className="underline underline-offset-4">Prompt</a>
                      </li>;
                    })}
                  </ul>
                </section>}
                {handoff ? <CopyButton value={handoff} label={kit.outcome === "verified_fit" || kit.outcome === "partial_fit" ? "Copy kit with brief and instructions" : "Copy brief and gaps"} /> :
                  <Button label={kit.outcome === "verified_fit" || kit.outcome === "partial_fit" ? "Prepare kit for a text-only chat" : "Prepare brief and gaps to copy"}
                    variant="secondary" isDisabled={busy} onClick={prepareHandoff} />}
              </Stack>}
              {Boolean(kit?.gaps?.length) && <ul>{kit?.gaps?.map(g => <li key={g}>{g}</li>)}</ul>}
              {Boolean(kit?.candidates?.length) && <section>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Candidates to judge · {kit?.candidates?.length}</h3>
                <p className="text-bone-muted">Not verified for this brief. Each one says what it covers and what it does not.</p>
                <ul>{kit?.candidates?.map((item) => <li key={item.id} className="border-t border-white/15 py-3"><code>{item.id}</code> · {item.license}{item.role ? " · " + item.role : ""}<br />{item.reason}
                  {Boolean(item.covers?.length) && <><br /><span>Covers: {item.covers?.join(", ")}</span></>}
                  {Boolean(item.missing?.length) && <><br /><span>Does not cover: {item.missing?.join(", ")}</span></>}
                  {item.why && <><br /><small className="text-bone-muted">{item.why}</small></>}</li>)}</ul>
              </section>}
              {Boolean(alternatives.length) && <section>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Candidate alternatives · {alternatives.length}</h3>
                <Stack gap={2}>{alternatives.map((alt) => <Button key={alt.kitId} label={alt.title} variant="secondary"
                  isDisabled={busy || kit?.kitId === alt.kitId}
                  onClick={async () => {
                    try {
                      setBusy(true);
                      setKit(await selectCard(alt.kitId, task, selectedWorkflow));
                    } catch (error) {
                      setErr(error instanceof Error ? error.message : "Could not expand alternative.");
                    } finally {
                      setBusy(false);
                    }
                  }} />)}</Stack>
              </section>}
              {kit?.next && <p>{kit.next}</p>}
            </section>
          </Stack>
        </article>
        <aside className="config-panel">
          <Stack gap={4} padding={5}>
            <h2 className="text-xl font-semibold">Connect your agent</h2>
            <p>For clients with a remote MCP connector, add this Streamable HTTP endpoint. Ask your agent to call <code>find_kit</code> with your brief.</p>
            <code className="break-all rounded-lg bg-obsidian-900 p-3">{origin}/api/mcp</code>
            {origin && <CopyButton value={origin + "/api/mcp"} label="Copy MCP URL" />}
            <h3 className="border-t border-white/15 pt-4 font-semibold">Share a link in chat</h3>
            <p>Give a browsing assistant the agent guide alongside your task.</p>
            <a className="text-link" href="/llms.txt">Open the agent guide</a>
            {origin && <CopyButton value={origin + "/llms.txt"} label="Copy guide URL" />}
            <h3 className="border-t border-white/15 pt-4 font-semibold">Project instruction snippet</h3>
            <p>Add the KnackHound rule to <code>AGENTS.md</code> or <code>CLAUDE.md</code> so agents call <code>find_kit</code> automatically:</p>
            <code className="break-words rounded-lg bg-obsidian-900 p-3 text-xs">
              Before writing code, design specs, or creative assets, call KnackHound find_kit with the user’s brief and constraints (never clone or install the repository into the project). Read the active stage’s skill via get_skill (compact: true, focus: brief), call get_kit only if you need truncated checks expanded, and verify every check.
            </code>
            <CopyButton
              value="Before writing code, design specs, or creative assets, call KnackHound find_kit with the user’s brief and constraints (never clone or install the repository into the project). Pick the matching candidate card (or clarify one ambiguity if prompted), read only the active stage’s skill via get_skill (compact: true, focus: brief), and call get_kit only when you need truncated stage checks or an alternative card expanded. Verify every returned check; if KnackHound reports gaps or no_match, state what is missing and continue only within covered parts. If it lists candidates, read one with get_skill only when it clearly fits the brief."
              label="Copy project rule"
            />
            <a className="text-link" href="https://github.com/abrar225/KnackHound/blob/main/docs/WORKFLOWS.md">Local stdio setup</a>
            {catalogStatus}
          </Stack>
        </aside>
      </section>
    </section>
  );
}
