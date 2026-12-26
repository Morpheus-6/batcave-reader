// Downloaded issues on disk. Used by main.js; no Electron in here, so it can be tested on its own.
//   <root>/<comic id>/comic.json, cover.webp
//   <root>/<comic id>/<issue id>/issue.json, 001.webp, 002.webp, ...
// issue.json is written last, so an issue counts as downloaded only when every page is there.
const fs = require('fs/promises');
const path = require('path');

const AT_ONCE = 3;  // pages fetched at the same time
const TRIES = 3;

// The site serves WebP from addresses ending in .jpg, so go by the file's first bytes.
function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b.subarray(0, 4).toString('latin1') === '\x89PNG') return 'png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (b.subarray(0, 3).toString('latin1') === 'GIF') return 'gif';
  if (b.subarray(4, 12).toString('latin1') === 'ftypavif') return 'avif';
  return null;
}
const FILE = /^(\d{3,4}|cover)\.(jpg|png|webp|gif|avif)$/;

// fetchImage(url, signal) resolves to a Buffer with the image's bytes.
function createDownloads(root, fetchImage, { retryDelay = 800 } = {}) {
  const active = new Map();  // "comic/issue" -> promise, so one issue is never downloaded twice at once
  const isId = n => Number.isSafeInteger(n) && n > 0;
  const dir = (...ids) => {
    if (!ids.every(isId)) throw new Error('Bad comic or issue id');
    return path.join(root, ...ids.map(String));
  };
  const readJson = f => fs.readFile(f, 'utf8').then(JSON.parse).catch(() => null);
  const writeFile = async (f, data) => { await fs.writeFile(`${f}.part`, data); await fs.rename(`${f}.part`, f); };
  const subIds = async d => (await fs.readdir(d).catch(() => [])).map(Number).filter(isId);

  async function image(url, signal) {
    if (!/^https:\/\//.test(url)) throw new Error('Bad image address');
    for (let n = 1; ; n++) {
      signal?.throwIfAborted();
      try {
        const data = await fetchImage(url, signal);
        const type = imageType(data);
        if (!type) throw new Error('The site sent something that is not an image');
        return { data, type };
      } catch (e) {
        signal?.throwIfAborted();
        if (n >= TRIES) throw e;
        await new Promise(r => setTimeout(r, retryDelay * n));
      }
    }
  }

  // Removes a comic's folder once it holds no finished issue.
  async function tidy(comicDir) {
    for (const id of await subIds(comicDir)) if (await readJson(path.join(comicDir, String(id), 'issue.json'))) return;
    await fs.rm(comicDir, { recursive: true, force: true });
  }

  async function download(job, onProgress, signal) {
    const comicDir = dir(job.news_id), issueDir = dir(job.news_id, job.chapter_id);
    if (!Array.isArray(job.images) || !job.images.length) throw new Error('This issue has no pages');
    if (!job.images.every(u => /^https:\/\//.test(u))) throw new Error('Bad image address');
    signal?.throwIfAborted();
    await fs.mkdir(issueDir, { recursive: true });

    const total = job.images.length, files = new Array(total);
    for (const f of await fs.readdir(issueDir)) {  // pages kept from an attempt that failed
      const m = f.match(FILE);
      if (m && files.length >= +m[1]) files[m[1] - 1] = f;
    }
    let done = files.filter(Boolean).length, next = 0, failure = null;
    onProgress?.(done, total);
    const worker = async () => {
      while (next < total && !failure) {
        const i = next++;
        if (files[i]) continue;
        try {
          const { data, type } = await image(job.images[i], signal);
          const name = `${String(i + 1).padStart(3, '0')}.${type}`;
          await writeFile(path.join(issueDir, name), data);
          files[i] = name;
          onProgress?.(++done, total);
        } catch (e) {
          failure ||= e.name === 'AbortError' ? e : new Error(`Page ${i + 1}: ${e.message}`);
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    if (signal?.aborted || failure?.name === 'AbortError') {
      await fs.rm(issueDir, { recursive: true, force: true });
      await tidy(comicDir);
      signal.throwIfAborted();
    }
    if (failure) throw failure;

    const old = await readJson(path.join(comicDir, 'comic.json'));
    let cover = old?.cover || null;
    if (!cover && job.poster) {
      const c = await image(job.poster, signal).catch(() => null);
      if (c) { cover = `cover.${c.type}`; await writeFile(path.join(comicDir, cover), c.data); }
    }
    await writeFile(path.join(comicDir, 'comic.json'), JSON.stringify({ slug: job.slug, title: job.title, cover }));
    const sizes = await Promise.all(files.map(f => fs.stat(path.join(issueDir, f))));
    await writeFile(path.join(issueDir, 'issue.json'), JSON.stringify({
      title: job.chapter, order: job.order, files, bytes: sizes.reduce((n, s) => n + s.size, 0) }));
  }

  return {
    async save(job, { onProgress, signal } = {}) {
      dir(job.news_id, job.chapter_id);
      const key = `${job.news_id}/${job.chapter_id}`;
      if (!active.has(key)) active.set(key, download(job, onProgress, signal).finally(() => active.delete(key)));
      return active.get(key);
    },

    async list() {
      const comics = await Promise.all((await subIds(root)).map(async news_id => {
        const comic = await readJson(path.join(dir(news_id), 'comic.json'));
        if (!comic) return null;
        const chapters = (await Promise.all((await subIds(dir(news_id))).map(async id => {
          const issue = await readJson(path.join(dir(news_id, id), 'issue.json'));
          return issue && { id, ...issue };
        }))).filter(Boolean).sort((a, b) => a.order - b.order);
        return chapters.length ? { news_id, ...comic, chapters } : null;
      }));
      return comics.filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
    },

    async remove(news_id, chapter_id) {
      const comicDir = dir(news_id);
      if (chapter_id === undefined) return fs.rm(comicDir, { recursive: true, force: true });
      await fs.rm(dir(news_id, chapter_id), { recursive: true, force: true });
      await tidy(comicDir);
    },

    // Path of a saved image, or null for anything that isn't one. Leave chapter_id out for the cover.
    file(news_id, chapter_id, name) {
      const ids = chapter_id === undefined ? [news_id] : [news_id, chapter_id];
      return ids.every(isId) && FILE.test(name) ? path.join(dir(...ids), name) : null;
    },
  };
}

module.exports = { createDownloads };
