"use client";

import { useState } from "react";
import Link from "next/link";
import { VStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { parseDraft, type Groups, type Kind } from "@/lib/community";

const empty = (kind: Kind) => ({ kind, title: "", url: "", description: "", tags: "", license: "", category: "" });

export function SubmissionForm({ groups, initialKind }: { groups: Groups; initialKind: Kind }) {
  const [draft, setDraft] = useState(empty(initialKind));
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const change = (key: keyof typeof draft) => (value: string) => setDraft(current => ({ ...current, [key]: value }));
  const skill = draft.kind === "skill";

  async function send() {
    setBusy(true);
    setError("");
    try {
      const entry = parseDraft({ ...draft, description: draft.description.replace(/\s+/g, " ") }, groups);
      const response = await fetch("/api/reviewed", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry),
      });
      if (!response.ok) throw Error((await response.json()).error);
      setSent(true);
      setDraft(empty(draft.kind));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your entry. Please retry.");
    } finally { setBusy(false); }
  }
  if (sent) return (
    <section className="kh-review-panel" role="status">
      <VStack gap={5}>
        <h2>Submission received</h2>
        <p>An admin reviews each new source before publication. Duplicate links are grouped with the original submission.</p>
        <button className="kh-submit" onClick={() => setSent(false)}>Submit another</button>
        <Link href="/reviewed">Browse reviewed entries →</Link>
      </VStack>
    </section>
  );
  return (
    <form className="kh-review-panel" onSubmit={event => { event.preventDefault(); if (!busy) void send(); }}>
      <fieldset disabled={busy}>
        <VStack gap={5}>
          <SegmentedControl label="What are you sharing?" value={draft.kind}
            onChange={kind => { setDraft({ ...draft, kind: kind as Kind, category: "" }); setError(""); }}>
            <SegmentedControlItem value="skill" label="Skill" />
            <SegmentedControlItem value="resource" label="Resource" />
          </SegmentedControl>
          <VStack gap={2}>
            <TextInput type="url" label={skill ? "GitHub source" : "Public link"} isRequired
              value={draft.url} onChange={change("url")} placeholder={skill ? "https://github.com/owner/repo" : "https://example.com/tool"} />
            <p>{skill ? "Link to SKILL.md or the folder containing it. Use a repository link if the file is at its root." :
              "Share the original tool, library, article or reference."}</p>
          </VStack>
          <TextInput label="Name" value={draft.title} onChange={change("title")} isRequired />
          <label className="kh-choose">Category
            <select value={draft.category} required onChange={event => change("category")(event.target.value)}>
              <option value="">Choose a category</option>
              {groups[draft.kind].map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </label>
          <TextArea label="What does it help someone do?" value={draft.description} onChange={change("description")}
            rows={3} maxLength={400} isRequired placeholder="Describe a practical use in one or two sentences." />
          <TextInput label="Search tags" value={draft.tags} onChange={change("tags")} isOptional placeholder="Design, motion, video" />
          <TextInput label="License" value={draft.license} onChange={change("license")} isOptional placeholder="MIT, Apache-2.0, commercial…" />
          <p>Approved details become public. Leave out personal information, access keys and private links.</p>
          {error && <p role="alert">{error}</p>}
          <button className="kh-submit" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit for review →"}</button>
        </VStack>
      </fieldset>
    </form>
  );
}
