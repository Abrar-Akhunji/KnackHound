'use strict';

// The single source of every catalog count shown in the CLI, the generated docs and badges.

const { skills } = require('../registry/skills.json');
const { resources, categories } = require('../registry/resources.json');
const { domains } = require('../registry/domains.json');
const { mayDeliver } = require('./catalog-policy');
const { readSnapshot, federatedRoutable } = require('./federation');

const unverifiedLicenses = new Set(['unverified', 'unknown', 'unlicensed']);

function catalogCounts() {
  const snapshot = readSnapshot();
  const entries = snapshot.entries || [];
  const unique = entries.filter((entry) => !entry.duplicateOf);
  const federatedDeliverable = entries.filter(federatedRoutable).length;
  const curatedDeliverable = skills.filter(mayDeliver).length;
  const status = (name) => unique.filter((entry) => entry.status === name).length;
  let motion = 0;
  try {
    motion = require('../catalog/motion-playbook.json').entries.length;
  } catch {
    motion = 0;
  }
  return {
    curated: { total: skills.length, deliverable: curatedDeliverable, unverifiedLicenses: skills.filter((s) => unverifiedLicenses.has(s.license)).length },
    federated: {
      indexed: unique.length,
      deliverable: federatedDeliverable,
      metadataOnly: status('metadata-only'),
      quarantined: status('quarantined'),
      verifiedAt: snapshot.verifiedAt || null,
    },
    // Skills an agent can be routed to and read in full: what the search index covers.
    deliverable: curatedDeliverable + federatedDeliverable,
    indexed: skills.length + unique.length,
    resources: resources.length,
    resourceCategories: categories.length,
    domains: domains.length,
    motion,
  };
}

module.exports = { catalogCounts };
