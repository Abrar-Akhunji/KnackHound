"use client";

import { Activity, type ActivityData } from "./Activity";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

// Reads /api/stats with the maintainer's key. The key lives in component state only: it is never put
// in the address, local storage or a cookie, and it is cleared when the page closes.

type Entry = Record<string, number>;
type Stats = ActivityData & {
  window: { days: number };
  reports: {
    total: number; useful: number; usefulRate: number | null; confidence: string; bySource: Entry; byResult: Entry;
    byStatus: Record<string, { reports: number; useful: number; usefulRate: number }>; byDay: Entry;
    withRank: number; firstItemPickedRate: number | null; pickedRank: Entry;
  };
  topPicked: { id: string; picked: number; useful: number; usefulRate: number; confidence: string }[];
  neverPicked: { id: string; offered: number }[];
  gaps: { total: number; noMatch: number; partial: number; byDomain: Entry; byDomainAction: { key: string; n: number }[] };
  suggestions: { day: string; kind: string; url: string; note?: string }[];
  sharedBriefs: { day: string; result: string; status: string | null; brief: string }[];
  insights: string[];
};

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <p className="text-sm">Nothing yet.</p>;
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="text-sm" style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead><tr>{head.map((cell) => <th key={cell} scope="col" style={{ textAlign: "left", padding: "4px 12px 4px 0" }}>{cell}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, i) => <td key={i} style={{ padding: "4px 12px 4px 0", verticalAlign: "top" }}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const pairs = (entry: Entry): ReactNode[][] => Object.entries(entry).map(([key, value]) => [key, String(value)]);

export function StatsView() {
  const [key, setKey] = useState("");
  const [days, setDays] = useState("30");
  const [stats, setStats] = useState<Stats>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const form = useRef<HTMLFormElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!live || !stats || busy) return;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") form.current?.requestSubmit();
      else setLive(false);
    }, 30000);
    return () => window.clearTimeout(timer);
  }, [live, stats, busy]);
  async function load(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stats?days=${encodeURIComponent(days)}`, {
        headers: { authorization: `Bearer ${key}` }, cache: "no-store", redirect: "error",
      });
      if (response.ok) {
        setStats((await response.json()) as Stats);
      } else {
        setStats(undefined);
        setMessage(response.status === 401 ? "That key is not correct." : response.status === 429
          ? "Too many wrong attempts. Wait a minute." : "Statistics are not available on this server.");
      }
    } catch {
      setStats(undefined);
      setMessage("Could not reach the server.");
    }
    setBusy(false);
  }

  return (
    <div style={{ display: "grid", gap: 24, marginTop: 16 }}>
      <form ref={form} onSubmit={load} style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <label className="text-sm" style={{ display: "grid", gap: 4 }}>
          Stats key
          <input disabled={busy} type="password" value={key} onChange={(event) => { setKey(event.target.value); setStats(undefined); }} autoComplete="off"
            required minLength={24} style={{ minWidth: 0 }} />
        </label>
        <label className="text-sm" style={{ display: "grid", gap: 4 }}>
          Days
          <select disabled={busy} value={days} onChange={(event) => { setDays(event.target.value); setStats(undefined); }}>
            {["1", "7", "30", "90", "365"].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <button type="submit" disabled={busy || key.length < 24}>{busy ? "Loading…" : "Show statistics"}</button>
        {stats && <label><input type="checkbox" checked={live} onChange={e => setLive(e.target.checked)} /> Refresh every 30s</label>}
      </form>
      {message ? <p role="alert">{message}</p> : null}

      {stats ? (
        <div style={{ display: "grid", gap: 28 }}>
          <Activity data={stats} />
          <div className="report-grid">
          <section aria-labelledby="s-insights"><h2 id="s-insights" className="text-lg font-semibold">What to do next</h2>
            {stats.insights.length ? <ul>{stats.insights.map((line) => <li key={line}>{line}</li>)}</ul> : <p className="text-sm">No flags yet.</p>}
          </section>
          <section aria-labelledby="s-reports"><h2 id="s-reports" className="text-lg font-semibold">Reports, last {stats.window.days} days</h2>
            <p className="text-sm">{stats.reports.total ? `${stats.reports.useful} of ${stats.reports.total} useful (${stats.reports.usefulRate}%). ${stats.reports.confidence === "low" ? "Small sample." : ""}` : "No ratings received yet."} {stats.reports.firstItemPickedRate == null ? "No ranked selections." : `First choice in ${stats.reports.firstItemPickedRate}% of ${stats.reports.withRank} ranked selections.`}</p>
            <h3 className="text-sm font-semibold">By source</h3><Table head={["Source", "Reports"]} rows={pairs(stats.reports.bySource)} />
            <h3 className="text-sm font-semibold">By rating</h3><Table head={["Rating", "Reports"]} rows={pairs(stats.reports.byResult)} />
            <h3 className="text-sm font-semibold">By card status</h3>
            <Table head={["Status", "Reports", "Useful"]} rows={Object.entries(stats.reports.byStatus).map(([status, v]) => [status, String(v.reports), `${v.usefulRate}%`])} />
          </section>
          <section aria-labelledby="s-gaps"><h2 id="s-gaps" className="text-lg font-semibold">Gap counters · includes historical data</h2>
            <p className="text-sm">{stats.gaps.total} in total: {stats.gaps.noMatch} with no match, {stats.gaps.partial} partial.</p>
            <Table head={["Domain / action", "Count"]} rows={stats.gaps.byDomainAction.slice(0, 25).map((row) => [row.key, String(row.n)])} />
          </section>
          <section aria-labelledby="s-picked"><h2 id="s-picked" className="text-lg font-semibold">Most picked skills</h2>
            <Table head={["Skill", "Picked", "Useful", "Confidence"]} rows={stats.topPicked.map((row) => [row.id, String(row.picked), `${row.usefulRate}%`, row.confidence])} />
          </section>
          <section aria-labelledby="s-never"><h2 id="s-never" className="text-lg font-semibold">Never chosen in reports with a pick</h2>
            <Table head={["Skill", "Times offered"]} rows={stats.neverPicked.map((row) => [row.id, String(row.offered)])} />
          </section>
          <section aria-labelledby="s-suggest"><h2 id="s-suggest" className="text-lg font-semibold">Suggestion queue</h2>
            <Table head={["Day", "Kind", "Link", "Note"]} rows={stats.suggestions.map((row) => [row.day, row.kind, row.url, row.note ?? ""])} />
          </section>
          <section aria-labelledby="s-briefs"><h2 id="s-briefs" className="text-lg font-semibold">Task text shared with consent</h2>
            <Table head={["Day", "Rating", "Status", "Text"]} rows={stats.sharedBriefs.map((row) => [row.day, row.result, row.status ?? "", row.brief])} />
          </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
