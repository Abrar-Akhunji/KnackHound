'use strict';

// Some curated skills are scoped to one stack or one field: a Quarkus verification loop, a
// SwiftUI pattern guide, a customs-classification playbook. Such a skill fits a brief only
// when the brief names that stack or field. Word overlap alone ("verify", "documentation",
// "performance") must not put it on a card for an unrelated brief.
//
// Each rule: [pattern over the skill's name, pattern the brief must match].
const scopes = [
  [/^quarkus-/, /\bquarkus\b/i],
  [/^springboot-/, /\bspring(?:[- ]?boot)?\b/i],
  [/^django-/, /\bdjango\b/i],
  [/^laravel-/, /\b(?:laravel|livewire|eloquent)\b/i],
  [/^rails-/, /\b(?:rails|ruby)\b/i],
  [/^perl-/, /\bperl\b/i],
  [/^kotlin-/, /\b(?:kotlin|ktor|kmp|android)\b/i],
  [/^(?:android-|compose-multiplatform)/, /\b(?:android|kotlin|jetpack|compose|kmp)\b/i],
  [/^swift(?:ui)?-/, /\b(?:swift|swiftui|ios|ipados|macos|xcode)\b/i],
  [/^liquid-glass-/, /\b(?:liquid glass|ios 26|swiftui|ios)\b/i],
  [/^foundation-models-/, /\b(?:foundation ?models|apple intelligence|on[- ]device (?:llm|model))\b/i],
  [/^godot-/, /\b(?:godot|gdscript)\b/i],
  [/^golang-/, /\b(?:go|golang|goroutines?)\b/i],
  [/^rust-/, /\b(?:rust|cargo|tokio)\b/i],
  [/^python-/, /\b(?:python|pytest|django|flask|fastapi|pandas)\b/i],
  [/^cpp-/, /(?:\bc\+\+|\bcpp\b|\bgoogletest\b|\bcmake\b)/i],
  [/^csharp-|^dotnet-/, /(?:\bc#|\.net\b|\bdotnet\b|\bcsharp\b|\basp\.net\b|\bxunit\b)/i],
  [/^fsharp-/, /(?:\bf#|\bfsharp\b)/i],
  [/^java-|^jpa-/, /\b(?:java|jvm|spring|quarkus|jpa|hibernate)\b/i],
  [/^nestjs-/, /\bnest(?:\.?js)?\b/i],
  [/^nuxt4?-/, /\bnuxt\b/i],
  [/^vue-/, /\b(?:vue|nuxt|pinia)\b/i],
  [/^vite-/, /\bvite\b/i],
  [/^fastapi-/, /\bfastapi\b/i],
  [/^bun-/, /\bbun\b/i],
  [/^pytorch-/, /\b(?:pytorch|torch)\b/i],
  [/^redis-/, /\bredis\b/i],
  [/^prisma-patterns$/, /\bprisma\b/i],
  [/^clickhouse-/, /\bclickhouse\b/i],
  [/^kubernetes-/, /\b(?:kubernetes|k8s|kubectl|helm|pods?|ingress)\b/i],
  [/^terraform-/, /\b(?:terraform|opentofu|tofu)\b/i],
  [/^windows-desktop-/, /\b(?:windows|wpf|winforms|win32|mfc|desktop app)\b/i],
  [/^healthcare-|^hipaa-/, /\b(?:health(?:care)?|clinical|patients?|medical|emr|ehr|hipaa|phi|cdss|hospital)\b/i],
  [/^defi-/, /\b(?:defi|amm|solidity|liquidity pools?|swaps?|evm)\b/i],
  [/^llm-trading-/, /\b(?:trading|wallet|exchange)\b/i],
  [/^homelab-/, /\b(?:homelab|home (?:lab|network)|pi-?hole|vlans?|wireguard|vpn|router)\b/i],
  [/^(?:network-|cisco-|netmiko-)/, /\b(?:network(?:ing)?|routers?|switch(?:es)?|bgp|vlans?|cisco|ios-xe|interfaces?|ssh automation)\b/i],
  [/^scientific-db-pubmed/, /\b(?:pubmed|ncbi|biomedical|mesh|medline)\b/i],
  [/^scientific-db-openalex/, /\b(?:openalex|literature|papers?|citations?|scholarly|academic|doi)\b/i],
  [/^scientific-db-uspto/, /\b(?:uspto|patents?|trademarks?)\b/i],
  [/^scientific-pkg-gget/, /\b(?:gget|genom\w*|genes?|sequences?|blast|bioinformatics)\b/i],
  [/^customs-/, /\b(?:customs|tariffs?|dut(?:y|ies)|hs codes?|hts|incoterms?|trade compliance|export controls?|import(?:ing)? (?:goods|duties|documentation|licen[cs]es?))\b/i],
  [/^(?:carrier-|logistics-|returns-reverse-)/, /\b(?:freight|carriers?|shipments?|shipping|logistics|truckload|ltl|returns?|reverse logistics|warehouse)\b/i],
  [/^energy-procurement/, /\b(?:energy|electricity|natural gas|utilit(?:y|ies)|power purchase)\b/i],
  [/^inventory-demand-/, /\b(?:inventory|demand (?:planning|forecast\w*)|stock|replenish\w*|retail)\b/i],
  [/^production-scheduling/, /\b(?:production|manufactur\w*|factory|shop floor|line balancing|oee)\b/i],
  [/^quality-nonconformance/, /\b(?:quality|non-?conformance|capa|iso 9001|fda|manufactur\w*|audit findings?)\b/i],
  [/^customer-billing-/, /\b(?:billing|subscriptions?|refunds?|invoices?|churn)\b.*\b(?:customer|support|ops|operations|dispute)\b|\b(?:customer|support)\b.*\b(?:billing|refunds?)\b/i],
  [/^investor-/, /\b(?:investors?|fundrais\w*|vc|venture|pitch|seed round|series [a-c])\b/i],
  [/^master-agreement-/, /\b(?:master (?:services )?agreement|msa|contract|agreement)\b/i],
  [/^esign-/, /\b(?:e-?sign\w*|signature|docusign|sign(?:ing)? fields?)\b/i],
  [/^visa-doc-/, /\b(?:visa|immigration|consulate|embassy)\b/i],
  [/^google-workspace-/, /\b(?:google (?:drive|docs|sheets|slides|workspace)|g ?suite|spreadsheets?|workbook|sheets)\b/i],
  [/^jira-/, /\bjira\b/i],
  [/^nutrient-/, /\b(?:pdfs?|docx|ocr|redact\w*|documents?|forms?)\b/i],
  [/^benchmark-methodology|^competitive-/, /\b(?:competitors?|competitive|landscape|market)\b/i],
  [/^marketing-campaign/, /\b(?:marketing|campaigns?|go-to-market|gtm|promotions?|ads?|audience|launch plan)\b/i],
  [/^brand-(?:discovery|voice)/, /\b(?:brand\w*|voice|tone|identity)\b/i],
  [/^lead-intelligence/, /\b(?:leads?|prospect\w*|outreach|sales pipeline|warm intros?)\b/i],
  [/^(?:content-engine|crosspost)/, /\b(?:content|social|posts?|threads?|linkedin|tiktok|youtube|instagram|newsletter|x\.com|twitter)\b/i],
  [/^recsys-/, /\b(?:recommend\w*|ranking|feeds?|recsys)\b/i],
];

// Some community publishers write for one vendor or one field: AWS's toolkit, Google
// Workspace's CLI, a designer's or a financial adviser's playbook. Their skills fit a brief only
// when the brief names that vendor or field. Each rule: [publisher repository, brief cue, and
// optionally a description test; with one, only skills whose own description names the vendor
// are scoped, so a vendor's general-purpose skills stay available].
const dotnetCue = /(?:\bc#|\.net\b|\bdotnet\b|\bcsharp\b|\basp\.net\b|\bnuget\b|\bmsbuild\b|\bblazor\b|\bmaui\b|\bwinforms\b|\bwpf\b|\bxunit\b|\bnunit\b|\bmstest\b|\bef core\b|\broslyn\b|\bf#)/i;
const publisherScopes = [
  ['aws/agent-toolkit-for-aws', /\b(?:aws|amazon|ec2|s3|lambda|dynamodb|cloudformation|cdk|eks|ecs|fargate|rds|aurora|glue|emr|sagemaker|bedrock|cloudfront|route ?53|iam|cloudwatch|elasticache|redshift|kinesis|sqs|sns)\b/i, null, { service: true }],
  ['googleworkspace/cli', /\b(?:google workspace|gws|gmail|google (?:drive|docs|sheets|slides|calendar|meet|forms|chat|tasks|contacts)|g ?suite)\b/i],
  ['dotnet/skills', dotnetCue, dotnetCue],
  ['owl-listener/designer-skills', /\b(?:design\w*|ui|ux|user experience|user interface|figma|wireframes?|mockups?|prototyp\w*|usability|user research|personas?|journey maps?|information architecture|accessibility|a11y|typography|colou?rs?|visual\w*|interaction|micro-?interactions?|style guide|brand\w*|service blueprint|heuristic\w*|card sort\w*|diary study|workshops?|critique)\b/i],
  ['joellewis/finance_skills', /\b(?:financ\w*|bank\w*|fintech|payments?|wealth|portfolios?|invest\w*|asset management|loans?|lending|credit|mortgages?|insurance|kyc|aml|anti-money|accounting|ledger|treasury|trading|securities|brokerage|advis[eo]rs?|fiduciary|retirement|401k|tax\w*|budget\w*|valuation|dcf|equity|bonds?|fixed income|derivatives?|underwriting|account opening|robo-?advis\w*)\b/i],
  ['refoundai/lenny-skills', /\b(?:products?|pm|prds?|roadmaps?|growth|startups?|founders?|customers?|user (?:research|interviews?|feedback|onboarding|retention)|okrs?|pricing|monetiz\w*|go-to-market|gtm|launch\w*|retention|activation|engagement|pmf|stakeholders?|hiring|interview\w*|careers?|managers?|management|leadership|executives?|strategy|strategic|positioning|competit\w*|metrics|north star|experiments?|a\/b tests?|marketplaces?|b2b|saas|sales|fundrais\w*|negotiat\w*|prioriti[sz]\w*|vision|storytelling|productivity|prototyp\w*)\b/i],
  ['kostja94/marketing-skills', /\b(?:marketing|marketers?|seo|search engines?|keywords?|canonical\w*|sitemaps?|robots\.txt|schema markup|structured data|backlinks?|serp|landing pages?|conversions?|cro|copy(?:writing)?|ads?|advertis\w*|campaigns?|brand\w*|social media|tiktok|youtube|instagram|linkedin|twitter|reddit|newsletters?|email (?:marketing|campaigns?|sequences?)|growth|launch\w*|product hunt|press releases?|influencers?|affiliates?|pricing pages?|waitlists?|signup pages?|lead gen\w*|funnels?|traffic|ga4|utm|content (?:strategy|marketing|calendar)|blog\w*|audience|go-to-market|gtm|positioning|competitors?|indie hackers?)\b/i],
  ['anthropics/claude-for-legal', /\b(?:legal|law|lawyers?|attorneys?|counsel|paralegals?|litigation|contracts?|agreements?|clauses?|ndas?|dpas?|msas?|terms (?:of service|and conditions)|privacy (?:policy|notice)|gdpr|ccpa|regulat\w*|compliance|statutes?|case (?:law|brief)|legal briefs?|court|jurisdiction\w*|privilege\w*|intellectual property|patents?|trademarks?|copyright\w*|employment (?:law|polic\w*)|hr polic\w*|leave (?:policy|register|requests?|of absence)|bar (?:exam|prep)|law school|demand letters?|subpoenas?|e-?discovery|chronolog\w*)\b/i],
  ['k-dense-ai/scientific-agent-skills', /\b(?:scien\w*|research\w*|lab|laborator\w*|experiments?|hypothes\w*|biolog\w*|bioinformatics|genom\w*|genes?|proteins?|molecul\w*|chemi\w*|cheminformatics|drugs?|clinical|pharma\w*|physics|astronom\w*|neuro\w*|cells?|rna|dna|sequenc\w*|microscop\w*|statistic\w*|papers?|literature|citations?|journals?|peer review|manuscripts?|grants?|phd|thesis|academic|scholarly|pubmed|arxiv|materials|quantum|ecolog\w*|climate|epidemiolog\w*|medical|biomedical|rdkit|scanpy|pymol|alphafold)\b/i],
  ['mengto/skills', /\b(?:design\w*|landing|hero|animat\w*|motion|scroll\w*|parallax|gsap|three\.?js|webgl|shaders?|3d|canvas|svg|videos?|demos?|showcase|portfolio|websites?|web ?pages?|ui|ux|visual\w*|gradients?|glass\w*|typography|fonts?|icons?|illustrat\w*|images?|screenshots?|mockups?|prototyp\w*|framer|figma|tailwind|css|interactions?|micro-?interactions?|cinematic|storytelling|brand\w*)\b/i],
];

// A service-catalog publisher (one skill per AWS service) also needs the brief to name the skill's
// own service: a word of its slug other than vendor words and generic verbs ("elasticache" in
// amazon-elasticache, "heroku" in heroku-to-aws). "AWS" alone does not pick ElastiCache.
const slugStopWords = new Set(['aws', 'amazon', 'to', 'in', 'for', 'with', 'and', 'the', 'of', 'on', 'a', 'an', 'from', 'via',
  'best', 'practices', 'patterns', 'guide', 'skill', 'skills', 'using', 'use', 'configuring', 'configure', 'creating', 'create',
  'building', 'build', 'enabling', 'enable', 'setting', 'set', 'up', 'managing', 'manage', 'getting', 'get', 'start', 'started',
  'starting', 'operate', 'operating', 'working', 'work', 'deploying', 'deploy', 'running', 'run', 'core', 'basics', 'advanced']);
const slugSynonyms = { tf: 'terraform', k8s: 'kubernetes', iac: 'terraform' };
function namesService(id, briefText) {
  const words = new Set(String(briefText || '').toLowerCase().match(/[a-z0-9]+/g) || []);
  const stems = [...words].map((word) => word.slice(0, 6));
  return String(id).split('/').at(-1).split('-').filter((word) => word.length >= 2 && !slugStopWords.has(word))
    .map((word) => slugSynonyms[word] || word)
    .some((word) => words.has(word) || (word.length >= 6 && stems.includes(word.slice(0, 6))));
}

function publisherScopeOf(id, description = '') {
  const match = String(id).match(/^federated\/([^/]+\/[^/]+)\//);
  if (!match) return null;
  const rule = publisherScopes.find(([repo]) => repo === match[1]);
  if (!rule || (rule[2] && !rule[2].test(String(description || '')))) return null;
  return rule;
}

// True when a federated skill comes from a vendor- or field-scoped publisher and the brief does
// not name that vendor or field.
function outOfPublisherScope(id, briefText, description) {
  const scope = publisherScopeOf(id, description);
  if (!scope) return false;
  return !scope[1].test(String(briefText || '')) || Boolean(scope[3]?.service && !namesService(id, briefText));
}

function scopeOf(id) {
  const name = String(id).replace(/^curated:/, '').split('/').at(-1);
  return scopes.find(([pattern]) => pattern.test(name)) || null;
}

// True when the skill is scoped and the brief does not name its stack or field.
function outOfScope(id, briefText) {
  const scope = scopeOf(id);
  return Boolean(scope) && !scope[1].test(String(briefText || ''));
}

module.exports = { outOfPublisherScope, outOfScope, publisherScopeOf, scopeOf };
