export const filmRepo = "abrar225/motion-film-kit";
export const filmGitHub = "https://github.com/" + filmRepo;
export const filmPath = "/skills/motion-film-kit";

export type Direction = {
  id: number;
  name: string;
  title: string;
  short: string;
  terms: string[];
  requires: string[];
};

export type FilmCatalog = { directions: Direction[]; stale: boolean };

function validText(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length <= limit && value.trim().length > 0 &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value);
}

// Only these tokens from GitHub may become shell arguments or path segments.
function validName(value: unknown): value is string {
  return validText(value, 80) && /^(film|motion)-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function parseDirections(data: unknown): Direction[] {
  if (!Array.isArray(data) || !data.length || data.length > 256) throw Error("Invalid direction list");
  const names = new Set<string>();
  const ids = new Set<number>();
  return data.map((entry) => {
    const { id, name, title, short, terms, requires } = entry ?? {};
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id) ||
        !validName(name) || names.has(name) || !validText(title, 100) || !validText(short, 320) ||
        !Array.isArray(terms) || terms.length > 64 || !terms.every(term => validText(term, 100)) ||
        !Array.isArray(requires) || requires.length > 12 || !requires.every(validName) ||
        requires.includes(name) || new Set(requires).size !== requires.length) {
      throw Error("Invalid motion direction");
    }
    names.add(name);
    ids.add(id);
    return { id, name, title, short, terms, requires };
  });
}

export function installCommand(direction?: Direction) {
  const names = direction ? [direction.name, ...direction.requires] : [];
  if (!names.every(validName)) throw Error("Invalid skill name");
  return "npx skills add " + filmRepo + " --project --copy --skill " + (direction ? names.join(" ") : "'*'");
}

export function matchingDirections(directions: Direction[], query: string) {
  const words = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  return directions.filter(({ name, title, short, terms }) => {
    const index = [name, title, short, ...terms].join(" ").toLowerCase();
    return words.every(word => index.includes(word));
  });
}

// Cache only complete, validated responses. Concurrent visitors share a refresh.
export function catalogReader(fallback: unknown, load: () => Promise<unknown>, now = Date.now) {
  let catalog: FilmCatalog = { directions: parseDirections(fallback), stale: true };
  let expires = 0;
  let pending: Promise<FilmCatalog> | undefined;
  async function refresh() {
    try {
      catalog = { directions: parseDirections(await load()), stale: false };
      expires = now() + 5 * 60_000;
    } catch {
      catalog = { ...catalog, stale: true };
      expires = now() + 30_000;
    }
    return catalog;
  }
  return async () => {
    if (now() < expires) return catalog;
    pending ??= refresh().finally(() => { pending = undefined; });
    return pending;
  };
}
