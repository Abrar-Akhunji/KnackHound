export type Kind = "skill" | "resource";
export type Status = "pending" | "approved" | "archived";
export type Draft = {
  kind: Kind;
  title: string;
  url: string;
  description: string;
  category: string;
  tags: string;
  license: string;
};
export type Listing = Draft & { id: string; published: string };
export type Submission = Draft & {
  id: string; status: Status; version: number; submitted: string;
  reason: string; publishedUrl: string | null;
};
export type Queue = { items: Submission[]; counts: Record<Status, number> };
export type Results = { items: Listing[]; total: number };
export type Groups = Record<Kind, { id: string; name: string }[]>;

export class SubmissionError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export function field(value: unknown, name: string, limit: number, min = 0) {
  if (typeof value !== "string" || value.trim().length < min || value.length > limit ||
      /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value)) {
    throw new SubmissionError("Check " + name + " (" + min + "–" + limit + " characters, one line).");
  }
  return value.trim();
}

export function githubSkill(url: URL) {
  const [owner, repo, view, ref = "HEAD", ...parts] = url.pathname.slice(1).split("/");
  if (url.hostname !== "github.com" || url.port || url.search ||
      !/^[\w-]{1,39}$/.test(owner) || !repo || !/^[\w.-]{1,100}$/.test(repo) ||
      (view && !["tree", "blob"].includes(view)) || (view === "blob" && parts.at(-1) !== "SKILL.md") ||
      ![ref, ...parts].every(p => /^[\w.-]+$/.test(p) && p !== "." && p !== "..")) {
    throw new SubmissionError("Use a public github.com repository, skill folder or SKILL.md link.");
  }
  if (parts.at(-1) === "SKILL.md") parts.pop();
  const repository = owner + "/" + repo;
  return { repository, ref, file: [...parts, "SKILL.md"].join("/") };
}

export function parseDraft(input: Record<string, unknown>, groups: Groups): Draft {
  const kind = input.kind;
  if (kind !== "skill" && kind !== "resource") throw new SubmissionError("Choose a skill or resource.");
  const category = field(input.category, "category", 80, 1);
  if (!groups[kind].some(group => category === group.id)) throw new SubmissionError("Choose a valid category.");
  const raw = field(input.url, "source URL", 700, 10);
  let url: URL;
  try { url = new URL(raw); } catch { throw new SubmissionError("Enter a valid HTTPS link."); }
  // URLSearchParams decodes escaped parameter names before the privacy check.
  const sensitive = Array.from(url.searchParams.keys()).some(key =>
    /token|passw|signature|apikey|secret|credential|auth|session|^key$|^sig$/i.test(key.replace(/[^a-z0-9]/gi, "")));
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(url.hostname) ||
      /\.(?:internal|local|localhost|lan|test|invalid|onion|home)$/i.test(url.hostname) ||
      /[\\\s]/.test(raw) || sensitive || /(?:token|passw|signature|api.?key|secret|credential|auth)/i.test(url.search) ||
      url.href.length > 768) throw new SubmissionError("Use a public HTTPS link without credentials or private parameters.");
  url.hash = "";
  url.pathname = url.pathname.replace(/\/+$/, "");
  if (kind === "skill") githubSkill(url);
  return {
    kind, category, url: url.href, title: field(input.title, "name", 90, 2),
    description: field(input.description, "description", 400, 12),
    tags: field(input.tags ?? "", "tags", 160),
    license: field(input.license ?? "", "license", 80) || "Unspecified",
  };
}

export function transition(current: Status, action: unknown): Status {
  if (current === "pending" && action === "approve") return "approved";
  if (current === "pending" && action === "reject") return "archived";
  if (current === "approved" && action === "archive") return "archived";
  if (current === "archived" && action === "restore") return "pending";
  throw new SubmissionError("This decision is no longer available. Refresh the queue.", 409);
}
