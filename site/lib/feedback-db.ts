// The website's feedback store on Hostinger MySQL (docs/FEEDBACK.md). It keeps the day, never the
// time, and no IP address, user agent or session. Gap counts are one row per day, status, domain and
// action with a number, so no row ever describes a single person's search.
//
// Connection, from environment variables (set in hPanel, never in code):
//   KNACKHOUND_DB_NAME, KNACKHOUND_DB_USER, KNACKHOUND_DB_PASSWORD,
//   KNACKHOUND_DB_HOST (default 127.0.0.1) and KNACKHOUND_DB_PORT (default 3306).

import type { Pool } from "mysql2/promise";

type Report = {
  result: string; ids?: string[]; picked?: string; offered?: string[]; rank?: number | null; status?: string;
  read?: boolean; brief?: string; source?: string; date: string; type?: string;
  kind?: string; url?: string; note?: string;
};
type Gap = { date: string; status: string; domain: string; action: string };

let pool: Pool | undefined;
let ready: Promise<void> | undefined;

async function connect(): Promise<Pool> {
  if (pool) return pool;
  const { createPool } = await import("mysql2/promise");
  const { KNACKHOUND_DB_NAME: database, KNACKHOUND_DB_USER: user, KNACKHOUND_DB_PASSWORD: password } = process.env;
  if (!database || !user || !password) throw new Error("The feedback database is not configured.");
  pool = createPool({
    host: process.env.KNACKHOUND_DB_HOST || "127.0.0.1", port: Number(process.env.KNACKHOUND_DB_PORT) || 3306,
    database, user, password, connectionLimit: 4, connectTimeout: 3000, charset: "utf8mb4", dateStrings: true,
  });
  return pool;
}

const schema = [
  `CREATE TABLE IF NOT EXISTS kh_reports (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, day DATE NOT NULL, source VARCHAR(8) NULL, result VARCHAR(10) NOT NULL,
    status VARCHAR(10) NULL, picked VARCHAR(150) NULL, rank_pos INT NULL, was_read TINYINT(1) NULL,
    ids TEXT NOT NULL, offered TEXT NULL, brief TEXT NULL, KEY kh_reports_day (day)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS kh_suggestions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, day DATE NOT NULL, kind VARCHAR(8) NOT NULL, url VARCHAR(300) NOT NULL,
    note VARCHAR(400) NULL, KEY kh_suggestions_day (day)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS kh_gaps (
    day DATE NOT NULL, status VARCHAR(10) NOT NULL, domain VARCHAR(40) NOT NULL, action VARCHAR(40) NOT NULL,
    n INT UNSIGNED NOT NULL DEFAULT 0, PRIMARY KEY (day, status, domain, action)
  ) DEFAULT CHARSET=utf8mb4`,
];

// Creates the tables on first use and, when KNACKHOUND_FEEDBACK_RETENTION_DAYS is set, deletes older rows
// once per process start.
function prepare(): Promise<void> {
  ready ||= (async () => {
    const db = await connect();
    for (const statement of schema) await db.query(statement);
    const days = Number(process.env.KNACKHOUND_FEEDBACK_RETENTION_DAYS);
    if (Number.isInteger(days) && days >= 1 && days <= 730) {
      for (const table of ["kh_reports", "kh_suggestions", "kh_gaps"]) {
        await db.query(`DELETE FROM ${table} WHERE day < DATE_SUB(CURDATE(), INTERVAL ? DAY)`, [days]);
      }
    }
  })().catch((error) => {
    ready = undefined; // try again on the next call
    throw error;
  });
  return ready;
}

const json = (value: unknown) => JSON.stringify(value ?? []);
const parse = (text: unknown): string[] => {
  try {
    const value = JSON.parse(String(text));
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
};

export const feedbackDatabase = {
  async saveReport(kind: string, record: Report) {
    await prepare();
    const db = await connect();
    if (kind === "suggestions") {
      await db.execute("INSERT INTO kh_suggestions (day, kind, url, note) VALUES (?, ?, ?, ?)",
        [record.date, record.kind ?? "", record.url ?? "", record.note ?? null]);
      return;
    }
    await db.execute(
      "INSERT INTO kh_reports (day, source, result, status, picked, rank_pos, was_read, ids, offered, brief) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [record.date, record.source ?? null, record.result, record.status ?? null, record.picked ?? null, record.rank ?? null,
        record.read === undefined ? null : record.read ? 1 : 0, json(record.ids), record.offered ? json(record.offered) : null,
        record.brief ?? null]);
  },

  async saveGap(count: Gap) {
    await prepare();
    const db = await connect();
    await db.execute(
      "INSERT INTO kh_gaps (day, status, domain, action, n) VALUES (?, ?, ?, ?, 1) ON DUPLICATE KEY UPDATE n = n + 1",
      [count.date, count.status, count.domain, count.action]);
  },

  // Rows for the stats page: at most 20,000 reports, 2,000 suggestions and every gap row in the window.
  async read(days: number) {
    await prepare();
    const db = await connect();
    const [reports] = await db.query(
      "SELECT day, source, result, status, picked, rank_pos, was_read, ids, offered, brief FROM kh_reports WHERE day >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ORDER BY id DESC LIMIT 20000", [days]);
    const [gaps] = await db.query(
      "SELECT day, status, domain, action, n FROM kh_gaps WHERE day >= DATE_SUB(CURDATE(), INTERVAL ? DAY)", [days]);
    const [suggestions] = await db.query(
      "SELECT day, kind, url, note FROM kh_suggestions WHERE day >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ORDER BY id DESC LIMIT 2000", [days]);
    const rows = (value: unknown) => value as Record<string, unknown>[];
    return {
      reports: rows(reports).map((row) => ({
        day: String(row.day), source: (row.source as string) || undefined, result: String(row.result),
        status: (row.status as string) || undefined, picked: (row.picked as string) || undefined,
        rank: row.rank_pos === null ? null : Number(row.rank_pos), read: row.was_read === null ? undefined : Boolean(row.was_read),
        ids: parse(row.ids), offered: row.offered ? parse(row.offered) : undefined, brief: (row.brief as string) || undefined,
      })),
      gaps: rows(gaps).map((row) => ({ day: String(row.day), status: String(row.status), domain: String(row.domain),
        action: String(row.action), n: Number(row.n) })),
      suggestions: rows(suggestions).map((row) => ({ day: String(row.day), kind: String(row.kind), url: String(row.url),
        note: (row.note as string) || undefined })),
    };
  },
};
