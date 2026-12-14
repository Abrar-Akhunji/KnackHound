"use client";

import { useState } from "react";
import { Stack } from "@astryxdesign/core/Stack";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";

// Website feedback for one kit (docs/FEEDBACK.md). A rating sends the rating, the card status and
// the IDs the card showed. The note is sent only when the person ticks the box. The brief typed
// into the task box is never sent from here.

type Sent = { recorded: boolean; reason?: string };
const ratings = [
  { result: "useful", label: "Useful" },
  { result: "mixed", label: "Mixed" },
  { result: "unhelpful", label: "Not useful" },
] as const;
const statuses = ["ready", "partial", "no_match"];
const privacy = "https://github.com/abrar225/KnackHound/blob/main/docs/FEEDBACK.md";

async function send(body: Record<string, unknown>, taskId = ""): Promise<Sent> {
  try {
    const response = await fetch("/api/feedback", {
      method: "POST", headers: { "content-type": "application/json", "x-knackhound-site": "1", "x-knackhound-task": taskId, "idempotency-key": crypto.randomUUID() }, body: JSON.stringify(body),
    });
    if (!response.ok) return { recorded: false, reason: await response.text() };
    return (await response.json()) as Sent;
  } catch {
    return { recorded: false, reason: "Could not reach KnackHound." };
  }
}

const sentText = (sent: Sent) => sent.recorded ? "Thanks, your feedback was recorded." :
  "Not recorded. " + (sent.reason || "");

export function KitFeedback({ status, offered, taskId }: { status: string; offered: string[]; taskId: string }) {
  const [issue, setIssue] = useState("");
  const [note, setNote] = useState("");
  const [shareNote, setShareNote] = useState(false);
  const [rated, setRated] = useState<Sent>();
  const [busy, setBusy] = useState(false);

  async function rate(result: string) {
    setBusy(true);
    setRated(await send({
      type: "outcome", issues: issue ? [issue] : [], result, ids: [], offered: [...new Set(offered)].slice(0, 12),
      ...(statuses.includes(status) ? { status } : {}),
      ...(shareNote && note.trim() ? { consent: true, brief: note.trim(), shareBrief: true } : {}),
    }, taskId));
    setBusy(false);
  }

  return (
    <section className="kh-mcp-feedback" aria-labelledby="kit-feedback-title">
      <Stack gap={3}>
        <h3 id="kit-feedback-title" className="font-mono text-xs uppercase tracking-wide text-bone-muted">Was this kit useful?</h3>
        {rated ? <p role="status">{sentText(rated)}</p> : <Stack gap={3}>
          <label>What went wrong? (optional)
            <select value={issue} onChange={e => setIssue(e.target.value)}>
              <option value="">Choose an issue</option><option value="missing_skill">Missing skill</option>
              <option value="wrong_task">Wrong task</option><option value="wrong_stack">Wrong technology</option>
              <option value="incomplete">Incomplete instructions</option><option value="broken_reference">Broken link</option>
              <option value="ranking">Poor ranking</option><option value="other">Other</option>
            </select>
          </label>
          <TextArea label="What were you looking for?" isOptional value={note} maxLength={2000} rows={2} onChange={setNote}
            placeholder="A skill for tax forms, a template for a lesson plan…" />
          <CheckboxInput label="Share this note with KnackHound" value={shareNote} onChange={setShareNote}
            description="Emails, links, numbers and handles are removed first. Without the tick, the note stays on this page." />
          <Stack direction="horizontal" gap={2} wrap="wrap">
            {ratings.map(({ result, label }) => <Button key={result} label={label} variant="secondary" isDisabled={busy}
              onClick={() => void rate(result)} />)}
          </Stack>
          <small className="text-bone-muted">
            A rating sends the rating, issue category, task ID, kit status and skill IDs. <a className="underline" href={privacy}>How feedback is used</a>
          </small>
        </Stack>}
      </Stack>
    </section>
  );
}

export function SuggestionForm() {
  const [kind, setKind] = useState("skill");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<Sent>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const result = await send({ type: "suggestion", kind, url: url.trim(), ...(note.trim() ? { note: note.trim() } : {}) });
    setSent(result);
    if (result.recorded) {
      setUrl("");
      setNote("");
    }
    setBusy(false);
  }

  return (
    <section className="kh-mcp-feedback" aria-labelledby="suggest-title">
      <Stack gap={3}>
        <h3 id="suggest-title" className="font-mono text-xs uppercase tracking-wide text-bone-muted">Suggest a skill or resource</h3>
        <SegmentedControl label="Kind" value={kind} onChange={setKind}>
          <SegmentedControlItem value="skill" label="Skill" />
          <SegmentedControlItem value="resource" label="Resource" />
        </SegmentedControl>
        <TextInput label="Link (HTTPS)" type="url" value={url} onChange={setUrl} placeholder="https://github.com/owner/repo" />
        <TextArea label="Why it helps" isOptional value={note} maxLength={300} rows={2} onChange={setNote} />
        <Button label="Send suggestion" variant="secondary" isDisabled={busy || !/^https:\/\/\S+\.\S+/.test(url.trim())}
          onClick={() => void submit()} />
        {sent && <p role="status">{sent.recorded ? "Thanks. A person reviews every suggestion before anything is added." : sentText(sent)}</p>}
        <small className="text-bone-muted">The link and note are stored for review. The link is not opened automatically.</small>
      </Stack>
    </section>
  );
}
