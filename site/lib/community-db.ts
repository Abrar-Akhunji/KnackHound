import { createHash, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { connect } from "./feedback-db";
import { field, githubSkill, SubmissionError, transition, type Draft, type Listing, type Queue, type Status, type Submission } from "./community";

let ready: Promise<void> | undefined;

async function database() {
  const db = await connect();
  ready ??= (async () => {
    await db.query("CREATE TABLE IF NOT EXISTS kh_submissions (" +
      "id CHAR(36) PRIMARY KEY, fingerprint CHAR(64) UNIQUE NOT NULL, kind VARCHAR(10) NOT NULL, " +
      "title VARCHAR(90) NOT NULL, url VARCHAR(768) NOT NULL, description VARCHAR(400) NOT NULL, " +
      "category VARCHAR(80) NOT NULL, tags VARCHAR(160) NOT NULL, license VARCHAR(80) NOT NULL, " +
      "status VARCHAR(10) NOT NULL DEFAULT 'pending', version INT UNSIGNED NOT NULL DEFAULT 1, " +
      "submitted DATETIME NOT NULL, changed DATETIME NOT NULL, published_url VARCHAR(1024), " +
      "reason VARCHAR(300) NOT NULL DEFAULT '', INDEX queue(status, changed, id), " +
      "INDEX catalog(status, kind, category), FULLTEXT searchable(title, description, tags, category)" +
      ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    await db.query("CREATE TABLE IF NOT EXISTS kh_reviews (" +
      "submission CHAR(36) NOT NULL, version INT UNSIGNED NOT NULL, decision VARCHAR(12) NOT NULL, " +
      "reason VARCHAR(300) NOT NULL, source VARCHAR(1024), decided DATETIME NOT NULL, " +
      "PRIMARY KEY(submission, version)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  })().catch(err => { ready = undefined; throw err; });
  await ready;
  return db;
}

export async function submit(draft: Draft) {
  const db = await database();
  const { kind, title, url, description, category, tags, license } = draft;
  const identity = kind === "skill" ? githubSkill(new URL(url)) : null;
  const key = identity ? identity.repository.toLowerCase() + "/" + identity.file : url;
  const fingerprint = createHash("sha256").update(kind + ":" + key).digest("hex");
  try {
    await db.execute("INSERT INTO kh_submissions (id, fingerprint, kind, title, url, description, category, tags, license, submitted, changed) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())",
      [randomUUID(), fingerprint, kind, title, url, description, category, tags, license]);
  } catch (err) {
    // Identical receipts keep the contents of the review queue private.
    if ((err as { code?: string }).code !== "ER_DUP_ENTRY") throw err;
  }
}

const fields = "id, kind, title, description, category, tags, license";
const privateFields = fields + ", url, submitted, status, version, reason, published_url AS publishedUrl";

export async function queue(status: Status, page: number): Promise<Queue> {
  const db = await database();
  const counts = { pending: 0, approved: 0, archived: 0 };
  const [totals] = await db.query<RowDataPacket[]>("SELECT status, COUNT(*) AS n FROM kh_submissions GROUP BY status");
  for (const row of totals) counts[row.status as Status] = Number(row.n);
  const [rows] = await db.query<RowDataPacket[]>("SELECT " + privateFields +
    " FROM kh_submissions WHERE status = ? ORDER BY changed DESC, id DESC LIMIT 20 OFFSET ?", [status, page * 20]);
  return { counts, items: rows as Submission[] };
}

// Resolve only GitHub URLs. Never fetch arbitrary resource links or run submitted code.
export async function inspectSkill(source: string) {
  const { repository, ref, file } = githubSkill(new URL(source));
  const get = async (url: string, accept: string) => {
    const response = await fetch(url, { headers: { Accept: accept }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(7000) });
    if (!response.ok || !response.body) throw new SubmissionError("GitHub could not verify the commit and SKILL.md. Check the source or retry later.", 422);
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let text = "";
    while (true) {
      const part = await reader.read();
      if (part.done) return text + decoder.decode();
      text += decoder.decode(part.value, { stream: true });
      if (text.length > 256000) {
        await reader.cancel();
        throw new SubmissionError("GitHub response exceeds the review limit.", 422);
      }
    }
  };
  const sha = (await get("https://api.github.com/repos/" + repository + "/commits/" + ref, "application/vnd.github.sha")).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new SubmissionError("Invalid revision.");
  const content = await get("https://raw.githubusercontent.com/" + repository + "/" + sha + "/" + file, "text/plain");
  if (!content.trim()) throw new SubmissionError("Empty SKILL.md.");
  return { sha, url: "https://github.com/" + repository + "/blob/" + sha + "/" + file, content };
}

export async function review(input: Record<string, unknown>) {
  const db = await database();
  const id = field(input.id, "submission ID", 36, 36);
  const [rows] = await db.execute<RowDataPacket[]>("SELECT " + privateFields + " FROM kh_submissions WHERE id = ?", [id]);
  const item = rows[0] as Submission | undefined;
  if (!item || item.version !== input.version) throw new SubmissionError("This entry has changed. Refresh the queue.", 409);
  const action = field(input.action, "action", 12, 1);
  if (action === "inspect" && item.kind === "skill" && item.status === "pending") return inspectSkill(item.url);
  const status = transition(item.status, action);
  const reason = field(input.reason ?? "", "private note", 300, status === "archived" ? 3 : 0);
  let published: string | null = null;
  if (status === "approved") {
    published = item.url;
    if (item.kind === "skill") {
      const pin = field(input.sha, "reviewed revision", 40, 40);
      const check = await inspectSkill(item.url);
      if (check.sha !== pin) throw new SubmissionError("The source changed. Review the new revision before approving.", 409);
      published = check.url;
    }
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute<import("mysql2/promise").ResultSetHeader>(
      "UPDATE kh_submissions SET status=?, reason=?, published_url=?, changed=UTC_TIMESTAMP(), version=version+1 " +
      "WHERE id=? AND status=? AND version=?", [status, reason, published, id, item.status, item.version]);
    if (!result.affectedRows) throw new SubmissionError("Another review was saved first. Refresh the queue.", 409);
    await conn.execute("INSERT INTO kh_reviews (submission,version,decision,reason,source,decided) VALUES (?,?,?,?,?,UTC_TIMESTAMP())",
      [id, item.version + 1, action, reason, published ?? item.publishedUrl ?? item.url]);
    await conn.commit();
    return { status };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally { conn.release(); }
}

export async function searchReviewed({ q = "", kind = "", category = "", page = 0, limit = 20 }:
  { q?: string; kind?: string; category?: string; page?: number; limit?: number }) {
  const db = await database();
  const filters = ["status='approved'", "published_url IS NOT NULL"];
  const params: string[] = [];
  if (kind) { filters.push("kind=?"); params.push(kind); }
  if (category) { filters.push("category=?"); params.push(category); }
  const words = q.trim().split(/\s+/).filter(Boolean).slice(0, 10);
  for (const word of words) {
    filters.push("LOCATE(?, CONCAT_WS(' ',title,description,tags,category,published_url)) > 0");
    params.push(word);
  }
  const where = " FROM kh_submissions WHERE " + filters.join(" AND ");
  const [count] = await db.query<RowDataPacket[]>("SELECT COUNT(*) AS n" + where, params);
  const rank = words.length ? "MATCH(title,description,tags,category) AGAINST (?) DESC, " : "";
  const [items] = await db.query<RowDataPacket[]>("SELECT " + fields + ", published_url AS url, changed AS published" +
    where + " ORDER BY " + rank + "changed DESC, id DESC LIMIT ? OFFSET ?",
    [...params, ...(words.length ? [q] : []), limit, page * limit]);
  return { items: items as Listing[], total: Number(count[0].n) };
}
