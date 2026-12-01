import type { Resource, Skill } from './registry';

export type SearchHit<T> = { item: T; score: number };

function score(haystack: string, needle: string, fuzzy = false): number {
  if (!needle) return 0;
  if (haystack === needle) return 100;
  if (haystack.startsWith(needle)) return 80;
  if (haystack.includes(` ${needle}`)) return 70;
  if (haystack.includes(needle)) return 55;
  if (!fuzzy || needle.length > 4) return 0;
  let index = 0;
  for (const char of needle) {
    index = haystack.indexOf(char, index);
    if (index === -1) return 0;
    index += 1;
  }
  return 25;
}

function tokens(value: string): string[] {
  return value.toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean);
}

export function searchSkills(skills: Skill[], rawQuery: string): Skill[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return skills;
  const words = tokens(query);

  return skills
    .map((skill) => {
      const id = skill.id.toLowerCase();
      const name = skill.displayName.toLowerCase();
      const description = skill.description.toLowerCase();
      const caps = skill.capabilities.join(' ').toLowerCase();
      let total = Math.max(
        score(id, query, true),
        score(name, query, true) * 0.95,
        score(description, query) * 0.6,
        score(caps, query) * 0.5
      );
      for (const word of words) {
        const hit = Math.max(
          score(id, word, true),
          score(name, word, true),
          score(description, word) * 0.7,
          score(caps, word) * 0.5
        );
        if (hit === 0) return { item: skill, score: 0 };
        total += hit * 0.25;
      }
      return { item: skill, score: total };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))
    .map((hit) => hit.item);
}

export function searchResources(resources: Resource[], rawQuery: string): Resource[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return resources;
  const words = tokens(query);

  return resources
    .map((resource) => {
      const haystack = [resource.name, resource.description, resource.type, resource.tags.join(' ')]
        .join(' ')
        .toLowerCase();
      let total = score(haystack, query) + score(resource.name.toLowerCase(), query);
      for (const word of words) {
        if (!haystack.includes(word)) return { item: resource, score: 0 };
        total += 8;
      }
      return { item: resource, score: total };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .map((hit) => hit.item);
}

export function searchCatalog(skills: Skill[], resources: Resource[], query: string) {
  return {
    skills: searchSkills(skills, query).slice(0, 8),
    resources: searchResources(resources, query).slice(0, 5),
  };
}
