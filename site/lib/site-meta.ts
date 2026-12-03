import skillsFile from "../../registry/skills.json";
import domainsFile from "../../registry/domains.json";
import resourcesFile from "../../registry/resources.json";

export const generatedAt = skillsFile.generatedAt;

export const stats = {
  skills: skillsFile.skills.length,
  featured: skillsFile.featuredCount,
  resources: resourcesFile.resources.length,
  domains: domainsFile.domains.length,
  categories: resourcesFile.categories.length,
};
