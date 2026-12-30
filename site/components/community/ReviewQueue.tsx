"use client";

import { useState } from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/Stack";
import type { Queue, Submission, Status } from "@/lib/community";

const tabs = { pending: "Pending", approved: "Approved", archived: "Archive" };
const labels = { approve: "Approve and publish", reject: "Reject and archive", archive: "Unpublish and archive", restore: "Return to pending" };
type Action = keyof typeof labels;
type Preview = { sha: string; content: string; url: string };

export function ReviewQueue() {
  const [key, setKey] = useState("");
  const [queue, setQueue] = useState<Queue>();
  const [tab, setTab] = useState<Status>("pending");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [item, setItem] = useState<Submission>();
  const [preview, setPreview] = useState<Preview>();
  const [action, setAction] = useState<Action>();
  const [note, setNote] = useState("");

  function select(row?: Submission) {
    setItem(row); setPreview(undefined); setAction(undefined); setNote(""); setError(""); setNotice("");
  }
  function lock() { setKey(""); setQueue(undefined); select(); }
  async function request(query: string, data?: object) {
    const response = await fetch("/api/admin/submissions" + query, {
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      cache: "no-store", redirect: "error", method: data ? "POST" : "GET", signal: AbortSignal.timeout(25000),
      body: data ? JSON.stringify(data) : undefined,
    });
    if (response.status === 401) lock();
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    return result;
  }
  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await work(); }
    catch (err) { setError(err instanceof Error ? err.message : "Request failed."); }
    finally { setBusy(false); }
  }
  async function load(status: Status, index = 0) {
    const result = await request("?status=" + status + "&page=" + index);
    select(); setTab(status); setPage(index); setQueue(result);
  }
  async function decide() {
    if (!item || !action) return;
    const result = await request("", { id: item.id, version: item.version, action, reason: note, sha: preview?.sha });
    select();
    try {
      await load(tab, queue?.items.length === 1 ? Math.max(0, page - 1) : page);
    } catch {
      lock();
      throw Error("Decision saved. Reopen the queue to refresh the list.");
    }
    setNotice(item.title + " moved to " + tabs[result.status as Status] + ".");
  }
  if (!queue) return (
    <form className="kh-review-panel kh-login" onSubmit={event => { event.preventDefault(); void run(() => load("pending")); }}>
      <VStack gap={5}>
        <h2>Unlock the queue</h2>
        <p>Use the KnackHound statistics key. It stays in memory until you lock or leave this page.</p>
        <TextInput type="password" label="Administrator key" autoComplete="off" value={key} onChange={setKey} isRequired />
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy || !key} className="kh-submit">{busy ? "Checking…" : "Open queue →"}</button>
      </VStack>
    </form>
  );
  return (
    <section aria-label="Moderation">
      <nav className="kh-queue-tabs">
        {(Object.keys(tabs) as Status[]).map(t =>
          <button key={t} disabled={busy} aria-pressed={tab === t} onClick={() => void run(() => load(t))}>{tabs[t]} ({queue.counts[t]})</button>)}
        <button disabled={busy} onClick={() => void run(() => load(tab, page))}>Refresh</button>
        <button disabled={busy} onClick={lock}>Lock</button>
      </nav>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {item ? (
        <section className="kh-review-panel">
          <VStack gap={4}>
            <nav><button disabled={busy} onClick={() => select()}>← Back to list</button><small>{item.kind} / {item.category}</small></nav>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <p>License as submitted · {item.license} {item.tags && " · " + item.tags}</p>
            <a href={item.publishedUrl || item.url} target="_blank" rel="noopener noreferrer nofollow ugc">{item.publishedUrl || item.url} ↗</a>
            {item.reason && <p>Private note · {item.reason}</p>}
            {tab === "pending" && item.kind === "skill" && (
              <>
                <button disabled={busy} onClick={() => void run(async () => {
                  setPreview(undefined); setAction(undefined);
                  setPreview(await request("", { id: item.id, version: item.version, action: "inspect" }));
                })}>Review SKILL.md</button>
                {preview && <>
                  <a href={preview.url} target="_blank" rel="noreferrer">Review on GitHub · {preview.sha.slice(0, 10)} ↗</a>
                  <pre tabIndex={0} data-lenis-prevent>{preview.content}</pre>
                </>}
              </>
            )}
            {!action ? (
              <nav>
                {tab === "pending" && <button className="kh-submit" disabled={busy || (item.kind === "skill" && !preview)}
                  onClick={() => setAction("approve")}>Approve</button>}
                <button disabled={busy} onClick={() => setAction(tab === "pending" ? "reject" : tab === "approved" ? "archive" : "restore")}>
                  {tab === "pending" ? "Reject" : tab === "approved" ? "Archive" : "Restore"}
                </button>
              </nav>
            ) : (
              <VStack gap={3}>
                <p>{action === "approve" ? "Confirm that you checked the source, license and listing. Publication is immediate." :
                  action === "restore" ? "The entry will need another review before publication." : "This entry will only be visible to the admin."}</p>
                <TextInput label="Private review note" value={note} onChange={setNote}
                  isOptional={action === "approve" || action === "restore"} />
                <nav><button className="kh-submit" disabled={busy || ((action === "reject" || action === "archive") && note.trim().length < 3)}
                  onClick={() => void run(decide)}>{labels[action]}</button>
                  <button disabled={busy} onClick={() => setAction(undefined)}>Cancel</button></nav>
              </VStack>
            )}
          </VStack>
        </section>
      ) : (
        <>
          {!queue.items.length && <p className="kh-review-panel">No entries in this queue.</p>}
          <ul className="kh-entries">
            {queue.items.map(row => <li key={row.id}>
              <article>
                <small>{row.kind} / {row.category} · {row.submitted.slice(0, 10)}</small>
                <h2>{row.title}</h2><p>{new URL(row.url).hostname} · {row.description}</p>
              </article>
              <button disabled={busy} onClick={() => select(row)}>Review →</button>
            </li>)}
          </ul>
          <nav>
            {page > 0 && <button disabled={busy} onClick={() => void run(() => load(tab, page - 1))}>Previous</button>}
            {queue.counts[tab] > (page + 1) * 20 && <button disabled={busy} onClick={() => void run(() => load(tab, page + 1))}>Next</button>}
          </nav>
        </>
      )}
    </section>
  );
}
