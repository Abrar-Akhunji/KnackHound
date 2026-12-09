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

function scopeOf(id) {
  const name = String(id).replace(/^curated:/, '').split('/').at(-1);
  return scopes.find(([pattern]) => pattern.test(name)) || null;
}

// True when the skill is scoped and the brief does not name its stack or field.
function outOfScope(id, briefText) {
  const scope = scopeOf(id);
  return Boolean(scope) && !scope[1].test(String(briefText || ''));
}

module.exports = { outOfScope, scopeOf };
