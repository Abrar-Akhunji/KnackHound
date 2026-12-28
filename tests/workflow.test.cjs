const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createRouter } = require('../lib/task-router');
const { skills } = require('../registry/skills.json');
const { resources } = require('../registry/resources.json');

const recommend = createRouter(skills, resources);
const { mayDeliver } = require('../lib/catalog-policy');

// Exercise the public workflow contract independently of any installed skill or its evals.
function scenario(id, actions, { workflows = actions, skills = [], resources = [], excludeSkills = [],
  projectState = 'new', task = id, ...facts } = {}) {
  return { id, input: { task, intent: { actions, projectState, deliverables: [id], ...facts } },
    status: 'ready', workflows, skills, resources, excludeSkills };
}

const evals = [
  { id: 'empty request', input: {}, status: 'needs_clarification', question: 'What do you want to do?' },
  { id: 'job title', input: { task: 'You are a technical editor.' }, status: 'needs_intent' },
  { id: 'open target', input: { intent: { actions: ['plan'], projectState: 'unknown',
    deliverables: ['newsletter'], unresolvedDecision: 'Who will receive it' } },
    status: 'needs_clarification', question: 'Who will receive it?' },
  scenario('artist portfolio', ['new-web-project'], { stack: ['Next.js'],
    skills: ['frontend/frontend-design', 'frontend/vercel-react-best-practices'], resources: ['nextjs', 'playwright'] }),
  scenario('portfolio sketch', ['new-web-project'], { constraints: ['design-only'], workflows: ['design'],
    skills: ['frontend/frontend-design'], excludeSkills: ['engineering-ops/incremental-implementation'] }),
  scenario('animated cards', ['design'], { stack: ['React'], topics: ['hover'], resources: ['motion'],
    excludeSkills: ['ui-ux/framer-motion-animator'] }),
  scenario('publish a gallery', ['new-web-project', 'deploy'], { workflows: ['new-web-project', 'release', 'deploy'],
    skills: ['engineering-ops/shipping-and-launch', 'engineering-ops/observability-and-instrumentation'] }),
  scenario('outline a project', ['plan', 'deploy'], { constraints: ['no-deployment'], workflows: ['plan'],
    skills: ['planning/spec-driven-development'], excludeSkills: ['engineering-ops/shipping-and-launch'] }),
  scenario('data service', ['api-data'], { stack: ['PostgreSQL', 'Prisma'], topics: ['rest'],
    skills: ['backend-api/supabase-postgres-best-practices', 'backend-api/prisma-client-api'], resources: ['openapi'] }),
  scenario('warehouse schema', ['api-data'], { stack: ['BigQuery'], resources: ['bigquery'],
    excludeSkills: ['backend-api/dbt-analytics-engineering'] }),
  scenario('map a monolith', ['architecture'], { skills: ['architecture/codebase-design'], resources: ['adr'] }),
  scenario('broken pagination', ['debug'], { projectState: 'existing', skills: ['engineering-ops/systematic-debugging'] }),
  scenario('roll out a patch', ['deploy'], { workflows: ['release', 'deploy'], skills: ['engineering-ops/shipping-and-launch'] }),
  scenario('audit a build', ['release'], { excludeSkills: ['engineering-ops/observability-and-instrumentation'] }),
  scenario('extend a form', ['feature'], { projectState: 'existing', stack: ['react'], resources: ['react'] }),
  scenario('six planning files', ['plan'], { topics: ['six documents'], resources: ['six-documents-notion'],
    excludeSkills: ['planning/vibe-planning-6docs'] }),
  { id: 'outside workflows', input: { intent: { actions: [], projectState: 'unknown',
    deliverables: ['catalogue shells'] } }, status: 'no_curated_match' },
  scenario('add posts to an existing portfolio', ['feature'], { projectState: 'existing',
    skills: ['engineering-ops/incremental-implementation'] }),
  scenario('portfolio instructions', ['documentation'], { skills: ['architecture/documentation-and-adrs'] }),
  scenario('explicit veto', ['new-web-project', 'deploy'], { task: 'Build a directory. Never publish.',
    workflows: ['new-web-project'], excludeSkills: ['engineering-ops/observability-and-instrumentation'] }),
  scenario('scope and implement', ['plan', 'new-web-project'], { skills: ['planning/planning-and-task-breakdown', 'frontend/frontend-design'] }),
  scenario('release the handbook', ['documentation', 'deploy'], { workflows: ['documentation', 'release', 'deploy'] }),
  scenario('unit coverage', ['testing'], { skills: ['engineering-ops/test-driven-development'], excludeSkills: ['automations/webapp-testing'] }),
  scenario('launch a photography collection', ['new-web-project'], { skills: ['automations/webapp-testing'], resources: ['mdn'] }),
];

for (const example of evals) {
  test('workflow routes ' + example.id, () => {
    const result = recommend(example.input);
    assert.equal(result.status, example.status);
    if (example.question) assert.equal(result.question, example.question);
    if (example.workflows) assert.deepEqual(result.workflows.map(({ id }) => id), example.workflows);
    const picked = new Set(result.stages?.flatMap((stage) => stage.skills.map(({ id }) => id)));
    for (const id of picked) assert.ok(mayDeliver(id), id);
    for (const id of example.skills || []) assert.ok(picked.has(id), id);
    for (const id of example.excludeSkills || []) assert.ok(!picked.has(id), id);
    const links = new Set(result.stages?.flatMap((stage) => stage.resources.map(({ id }) => id)));
    for (const id of example.resources || []) assert.ok(links.has(id), id);
  });
}

test('CLI produces the same answer as the shared router', () => {
  const task = 'Build a web app with a product list and a working filter.';
  const output = execFileSync(process.execPath, [
    path.resolve(__dirname, '../bin/knackhound.js'), 'recommend', task, '--workflow', 'new-web-project', '--stack', 'Next.js', '--json',
  ], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(output), recommend({ task, workflow: 'new-web-project', stack: 'Next.js' }));
});

test('recommendations disclose skills that need a compatible native layout', () => {
  const route = recommend({ task: 'Build a React Native app that tracks walking routes.', intent: { actions: ['mobile'], projectState: 'new', deliverables: ['Walking routes app'], stack: ['React Native'] } });
  const reactNative = route.stages.flatMap(({ skills }) => skills).find(({ id }) => id === 'mobile/react-native-skills');
  assert.ok(reactNative.nativeLayoutIssues.includes('name-folder-mismatch'));
});

test('raw task wording never picks a workflow', () => {
  assert.equal(recommend({ task: 'Deploy a portfolio site and design a blog.' }).status, 'needs_intent');
});

test('fallback returns a bounded relevant shortlist or an empty result', () => {
  const input = (deliverable) => ({ intent: { actions: [], projectState: 'existing', deliverables: [deliverable] } });
  const useful = recommend(input('Detect unused exports with Knip'));
  assert.ok(useful.resources.some(({ id }) => id === 'knip'));
  assert.ok(useful.skills.length <= 3 && useful.resources.length <= 3);
  assert.ok(useful.resources.every(({ reason, url }) => reason && url.startsWith('https://')));
  const empty = recommend(input('zzxyppq qqxxzvv'));
  assert.deepEqual(empty.skills, []);
  assert.deepEqual(empty.resources, []);
});

test('structured conflicts produce one clarification and unknown action IDs fail', () => {
  const pick = (actions, projectState, constraints) => recommend({ intent: { actions, projectState, constraints, deliverables: ['Change'] } });
  assert.throws(() => pick(['misspelled'], 'existing'), /Invalid actions/);
  assert.equal(pick(['new-web-project'], 'existing').status, 'needs_clarification');
  assert.equal(pick(['deploy'], 'existing', ['no-deployment']).status, 'no_applicable_stages');
  assert.equal(pick(['deploy', 'release'], 'existing').status, 'needs_clarification');
  assert.equal(pick(['feature', 'plan'], 'existing').status, 'needs_clarification');
  assert.equal(pick(['testing'], 'existing', ['no-implementation']).status, 'no_applicable_stages');
});
