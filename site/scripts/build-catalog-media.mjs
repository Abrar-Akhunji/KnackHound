#!/usr/bin/env node
/** Cache source identity media declared by the catalog's actual upstream sites.
 * No remote code is executed. Missing media stays absent for the UI fallback.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(scriptDir, '..');
const repoDir = path.resolve(siteDir, '..');
const outputDir = path.join(siteDir, 'public/catalog');
const manifestPath = path.join(siteDir, 'lib/media-manifest.json');
const reportPath = process.env.MEDIA_REPORT_PATH || '/private/tmp/skills-catalog-media-report.json';
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 8000;
const CONCURRENCY = 8;
const headers = { 'User-Agent': 'SkillsLibraryCatalogMedia/1.0 (+https://github.com/abrar225/KnackHound)', Accept: 'text/html,image/*;q=0.9,*/*;q=0.5' };
const [skillsFile, resourcesFile, verifiedSkills] = await Promise.all([
  ...['skills', 'resources'].map(name => fs.readFile(path.join(repoDir, `registry/${name}.json`), 'utf8').then(JSON.parse)),
  fs.readFile(path.join(siteDir, 'lib/verified-skill-sources.json'), 'utf8').then(JSON.parse),
]);
await fs.mkdir(outputDir, { recursive: true });
const report = { generatedAt: new Date().toISOString(), policy: { concurrency: CONCURRENCY, timeoutMs: TIMEOUT_MS, maximumImageBytes: MAX_BYTES }, sources: [], requests: [], counts: {} };
const manifest = { skills: {}, resources: {} };
const sourceTasks = new Map();
const downloadTasks = new Map();
let active = 0;
const queue = [];
function limited(work) {
  return new Promise((resolve, reject) => {
    queue.push({ work, resolve, reject });
    drain();
  });
}
function drain() {
  while (active < CONCURRENCY && queue.length) {
    const task = queue.shift(); active++;
    Promise.resolve().then(task.work).then(task.resolve, task.reject).finally(() => { active--; drain(); });
  }
}
function errorText(error) { return error instanceof Error ? error.message : String(error); }
async function request(url) {
  return limited(async () => {
    const started = Date.now();
    const record = { url, status: 0, bytes: 0 };
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers, redirect: 'follow' });
      record.status = response.status; record.resolvedUrl = response.url;
      if (!response.ok) { await response.body?.cancel(); throw new Error(`HTTP ${response.status}`); }
      if (Number(response.headers.get('content-length') || 0) > MAX_BYTES) { await response.body?.cancel(); throw new Error('Body exceeds 2 MiB limit'); }
      const chunks = [];
      for await (const chunk of response.body) {
        record.bytes += chunk.length;
        if (record.bytes > MAX_BYTES) { throw new Error('Body exceeds 2 MiB limit'); }
        chunks.push(chunk);
      }
      return { data: Buffer.concat(chunks), url: response.url, contentType: response.headers.get('content-type') || '' };
    } catch (error) { record.error = errorText(error); throw error; }
    finally { record.elapsedMs = Date.now() - started; report.requests.push(record); }
  });
}
function decode(value) {
  return value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).trim();
}
function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) result[match[1].toLowerCase()] = decode(match[2] ?? match[3] ?? match[4] ?? '');
  return result;
}
function absolute(value, base) {
  if (!value) return null;
  try { const url = new URL(value, base); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
function pageMetadata(html, pageUrl) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const attrs = attributes(tag); const key = attrs.property || attrs.name;
    if (key && attrs.content && !meta[key.toLowerCase()]) meta[key.toLowerCase()] = attrs.content;
  }
  const icons = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const attrs = attributes(tag);
    if (attrs.rel && /(?:^|\s)(?:icon|apple-touch-icon|shortcut)(?:\s|$)/i.test(attrs.rel) && attrs.href) {
      const iconUrl = absolute(attrs.href, pageUrl);
      if (iconUrl) icons.push({ url: iconUrl, rank: /apple-touch-icon/i.test(attrs.rel) ? 1000 : /svg/i.test(attrs.type || attrs.href) ? 700 : Number((attrs.sizes || '').split('x')[0]) || 16 });
    }
  }
  icons.sort((a, b) => b.rank - a.rank);
  return { banner: absolute(meta['og:image:secure_url'] || meta['og:image'] || meta['twitter:image'], pageUrl), icons: icons.map(icon => icon.url), siteName: meta['og:site_name'] || new URL(pageUrl).hostname.replace(/^www\./, '') };
}
function githubIdentity(value) {
  try {
    const url = new URL(value);
    if (url.hostname !== 'github.com') return null;
    const [owner, repo] = url.pathname.split('/').filter(Boolean);
    return owner && repo ? { owner, repo: repo.replace(/\.git$/, ''), page: `https://github.com/${owner}/${repo.replace(/\.git$/, '')}` } : null;
  } catch { return null; }
}
function imageExtension(data, contentType) {
  if (data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return '.png';
  if (data[0] === 255 && data[1] === 216) return '.jpg';
  if (/^GIF8[79]a/.test(data.subarray(0, 6).toString())) return '.gif';
  if (data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP') return '.webp';
  if (data.subarray(0, 4).equals(Buffer.from([0,0,1,0]))) return '.ico';
  if (data.subarray(4, 12).toString().includes('ftypavif') || data.subarray(4, 12).toString().includes('ftypavis')) return '.avif';
  const text = data.toString('utf8').trim();
  if (/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(text)) {
    if (/<(?:script|foreignObject|iframe|object|embed)\b|\bon\w+\s*=|javascript:|(?:href|xlink:href)\s*=\s*["'](?!#)[^"']+/i.test(text)) throw new Error('SVG contains active or external content');
    return '.svg';
  }
  throw new Error(`Unrecognized image bytes (${contentType})`);
}
async function download(url) {
  if (downloadTasks.has(url)) return downloadTasks.get(url);
  const task = (async () => {
    const { data, contentType } = await request(url);
    const extension = imageExtension(data, contentType);
    const name = createHash('sha256').update(data).digest('hex').slice(0, 24) + extension;
    await fs.writeFile(path.join(outputDir, name), data);
    return `/catalog/${name}`;
  })();
  downloadTasks.set(url, task);
  return task;
}
async function inspectSource(sourceUrl, github) {
  const key = github?.page || sourceUrl;
  if (sourceTasks.has(key)) return sourceTasks.get(key);
  const task = (async () => {
    const record = { sourceUrl: key, errors: [], mediaUrls: {} };
    const result = { sourceUrl, siteName: github ? `${github.owner}/${github.repo}` : new URL(sourceUrl).hostname.replace(/^www\./, '') };
    let metadata;
    try {
      const page = await request(github?.page || sourceUrl);
      metadata = pageMetadata(page.data.toString('utf8'), page.url);
      result.siteName = github ? `${github.owner}/${github.repo}` : metadata.siteName;
    } catch (error) { record.errors.push({ stage: 'page', error: errorText(error) }); }
    const logoUrls = github ? [`https://github.com/${github.owner}.png?size=128`] : [...new Set([...(metadata?.icons || []), new URL('/favicon.ico', sourceUrl).href])].slice(0, 3);
    const logo = (async () => {
      for (const logoUrl of logoUrls) {
        try { result.logo = await download(logoUrl); record.mediaUrls.logo = logoUrl; return; }
        catch (error) { record.errors.push({ stage: 'logo', url: logoUrl, error: errorText(error) }); }
      }
    })();
    const banner = (async () => {
      if (!metadata?.banner) return;
      try { result.banner = await download(metadata.banner); record.mediaUrls.banner = metadata.banner; }
      catch (error) { record.errors.push({ stage: 'banner', url: metadata.banner, error: errorText(error) }); }
    })();
    await Promise.allSettled([logo, banner]);
    record.result = result; report.sources.push(record);
    console.log(`${report.sources.length} sources: ${key} ${result.logo ? 'logo' : '-'} ${result.banner ? 'banner' : '-'}`);
    return result;
  })();
  sourceTasks.set(key, task);
  return task;
}
async function sourceForSkill(skill) {
  if (skill.upstream?.url) return skill.upstream.url;
  const verified = verifiedSkills[skill.id];
  if (verified) return `https://github.com/${verified.repo}`;
  if (skill.origin === 'source-page-extraction') {
    const source = JSON.parse(await fs.readFile(path.join(repoDir, skill.path, 'SOURCE.json'), 'utf8'));
    return source.url;
  }
}
await Promise.all([
  ...skillsFile.skills.map(async skill => {
    const sourceUrl = await sourceForSkill(skill);
    if (!sourceUrl) {
      manifest.skills[skill.id] = {};
      return;
    }
    const { logo, siteName } = await inspectSource(sourceUrl, githubIdentity(sourceUrl));
    manifest.skills[skill.id] = { sourceUrl, logo, siteName };
  }),
  ...resourcesFile.resources.map(async resource => {
    const result = await inspectSource(resource.url, githubIdentity(resource.url));
    manifest.resources[resource.id] = { ...result, sourceUrl: resource.url };
  }),
]);
for (const group of ['skills', 'resources']) {
  const entries = Object.values(manifest[group]);
  report.counts[group] = { entries: entries.length, logos: entries.filter(entry => entry.logo).length, banners: entries.filter(entry => entry.banner).length };
}
report.counts.uniqueSources = sourceTasks.size;
report.counts.uniqueMediaUrls = downloadTasks.size;
report.counts.cachedFiles = (await fs.readdir(outputDir)).length;
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ counts: report.counts, manifestPath, reportPath }, null, 2));
