import { domains, resourceCategories } from "./registry";
import type { Groups } from "./community";

export const groups: Groups = {
  skill: domains.map(({ id, name }) => ({ id, name })),
  resource: resourceCategories.map(({ id, name }) => ({ id, name })),
};
