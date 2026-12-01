import catalog from "../../catalog/motion-playbook.json";

export const { groups: motionGroups, entries: motionEntries } = catalog;
const byId = new Map(motionEntries.map((entry) => [entry.id, entry]));
export const motionEntry = (id: string) => byId.get(id);
export const motionPath = (id: string) => `/playbook/${id}`;
