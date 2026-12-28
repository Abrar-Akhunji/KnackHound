'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const tar = require('tar-fs');
const { pipeline } = require('node:stream');
const { createGzip } = require('node:zlib');
const { getFederatedSkill } = require('./federation');
const { getSkill } = require('./kit-delivery');
const { ensureCuratedFiles, readCuratedAssets, writeAsset } = require('./curated-assets');

// Tar one selected skill using only its recorded files and notices.
async function archive(id, root) {
  const external = getFederatedSkill(id);
  if (!external) await ensureCuratedFiles(root, id);
  const local = external ? undefined : readCuratedAssets(root, id, { publicSource: true });
  const entry = external ? await getSkill(id, undefined, root) : undefined;
  if (entry && !entry.instructions) throw new Error('Instructions are metadata-only.');
  const temp = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'knackhound-archive-'));
  try {
    const slug = id.split('/').at(-1);
    const dir = path.join(temp, slug);
    await fs.promises.mkdir(dir);
    async function add(name, data) {
      if (typeof name !== 'string' || !name.split('/').every(x => /^[\w.-]+$/.test(x) && !x.startsWith('.'))) throw new Error('Invalid archive member.');
      const dest = path.join(dir, name);
      await fs.promises.mkdir(path.dirname(dest), { recursive: true });
      await fs.promises.writeFile(dest, data, { flag: 'wx' });
    }
    if (local) {
      for (const asset of local.assets) writeAsset(dir, asset);
      if (local.generatedNotice) writeAsset(dir, local.generatedNotice);
    } else {
      await add('SKILL.md', entry.instructions);
      await add('SOURCE.json', JSON.stringify(entry.provenance, null, 2));
      for (const [index, notice] of (entry.notices || []).entries()) await add('NOTICES/' + index + '.txt', notice.content);
      for (const file of entry.supportingFiles || []) {
        const data = await getSkill(id, file, root);
        await add(file, data.content);
      }
    }
    const files = tar.pack(temp, {
      entries: [slug],
      sort: true,
      // Keep host ownership and timestamps out of public downloads.
      map: header => ({ ...header, uid: 0, gid: 0, mtime: new Date(0) }),
    });
    return pipeline(files, createGzip(), () => {
      fs.promises.rm(temp, { recursive: true, force: true }).catch(() => {});
    });
  } catch (e) {
    await fs.promises.rm(temp, { recursive: true, force: true });
    throw e;
  }
}
module.exports = { archive };
