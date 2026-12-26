const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createDownloads } = require('../downloads.js');

const WEBP = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBPVP8 '), Buffer.alloc(100, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(50, 2)]);
const job = (extra = {}) => ({ news_id: 7, chapter_id: 71, slug: '7-hero', title: 'Hero', chapter: 'Hero #1', order: 0,
  poster: 'https://x.test/cover', images: ['https://x.test/1', 'https://x.test/2', 'https://x.test/3'], ...extra });

function setup(t, fetchImage = async () => WEBP) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dreaming-dl-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const calls = [];
  const fetcher = async (url, signal) => { calls.push(url); return fetchImage(url, signal, calls); };
  return { root, calls, dl: createDownloads(root, fetcher, { retryDelay: 1 }) };
}

test('saves every page and lists the comic', async t => {
  const { dl, root } = setup(t);
  await dl.save(job());
  const [comic] = await dl.list();
  assert.equal(comic.title, 'Hero');
  assert.equal(comic.slug, '7-hero');
  assert.deepEqual(comic.chapters.map(c => [c.id, c.title, c.files]), [[71, 'Hero #1', ['001.webp', '002.webp', '003.webp']]]);
  assert.equal(comic.chapters[0].bytes, WEBP.length * 3);
  assert.deepEqual(fs.readFileSync(dl.file(7, 71, '002.webp')), WEBP);
  assert.ok(fs.existsSync(path.join(root, '7', comic.cover)));
});
test('names files by what they contain, not by their address', async t => {
  const { dl } = setup(t, async url => (url.endsWith('2') ? JPG : WEBP));
  await dl.save(job());
  assert.deepEqual((await dl.list())[0].chapters[0].files, ['001.webp', '002.jpg', '003.webp']);
});
test('still lists downloads after the app restarts', async t => {
  const { dl, root } = setup(t);
  await dl.save(job());
  assert.equal((await createDownloads(root, async () => WEBP).list())[0].chapters.length, 1);
});
test('keeps issues in reading order', async t => {
  const { dl } = setup(t);
  await dl.save(job({ chapter_id: 72, chapter: 'Hero #2', order: 1 }));
  await dl.save(job());
  assert.deepEqual((await dl.list())[0].chapters.map(c => c.title), ['Hero #1', 'Hero #2']);
});
test('reports progress up to the last page', async t => {
  const { dl } = setup(t);
  const seen = [];
  await dl.save(job(), { onProgress: (done, total) => seen.push([done, total]) });
  assert.deepEqual(seen.at(-1), [3, 3]);
});
test('tries a page again when it fails once', async t => {
  let failed = false;
  const { dl } = setup(t, async url => { if (url.endsWith('2') && !failed) { failed = true; throw new Error('blip'); } return WEBP; });
  await dl.save(job());
  assert.equal((await dl.list())[0].chapters[0].files.length, 3);
});
test('does not list an issue with a missing page, and only fetches what is missing next time', async t => {
  let broken = true;
  const { dl, calls } = setup(t, async url => { if (url.endsWith('3') && broken) throw new Error('down'); return WEBP; });
  await assert.rejects(dl.save(job()), /page 3/i);
  assert.deepEqual(await dl.list(), []);
  broken = false; calls.length = 0;
  await dl.save(job());
  assert.ok(!calls.includes('https://x.test/1'));
  assert.equal((await dl.list())[0].chapters[0].files.length, 3);
});
test('refuses a web page sent in place of an image', async t => {
  const { dl } = setup(t, async () => Buffer.from('<!doctype html>blocked'));
  await assert.rejects(dl.save(job()), /not an image/i);
});
test('a missing cover does not stop the download', async t => {
  const { dl } = setup(t, async url => { if (url.endsWith('cover')) throw new Error('404'); return WEBP; });
  await dl.save(job());
  assert.equal((await dl.list())[0].cover, null);
});
test('cancelling stops and leaves nothing behind', async t => {
  const stop = new AbortController();
  const { dl, root } = setup(t, async url => { if (url.endsWith('2')) stop.abort(); return WEBP; });
  await assert.rejects(dl.save(job(), { signal: stop.signal }), { name: 'AbortError' });
  assert.deepEqual(await dl.list(), []);
  assert.ok(!fs.existsSync(path.join(root, '7')));
});
test('cancelling a second issue keeps the first', async t => {
  const { dl } = setup(t);
  await dl.save(job());
  await assert.rejects(dl.save(job({ chapter_id: 72 }), { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.deepEqual((await dl.list())[0].chapters.map(c => c.id), [71]);
});
test('asking for the same issue twice at once downloads it once', async t => {
  const { dl, calls } = setup(t);
  await Promise.all([dl.save(job()), dl.save(job())]);
  assert.equal(calls.filter(u => u.endsWith('/1')).length, 1);
});
test('deletes one issue, then the comic with its last issue', async t => {
  const { dl, root } = setup(t);
  await dl.save(job());
  await dl.save(job({ chapter_id: 72, chapter: 'Hero #2', order: 1 }));
  await dl.remove(7, 71);
  assert.deepEqual((await dl.list())[0].chapters.map(c => c.id), [72]);
  await dl.remove(7, 72);
  assert.deepEqual(await dl.list(), []);
  assert.ok(!fs.existsSync(path.join(root, '7')));
});
test('deletes a whole comic and no other', async t => {
  const { dl } = setup(t);
  await dl.save(job());
  await dl.save(job({ news_id: 8, chapter_id: 81, title: 'Other' }));
  await dl.remove(7);
  assert.deepEqual((await dl.list()).map(c => c.title), ['Other']);
});
test('never touches paths outside its folder', async t => {
  const { dl, root } = setup(t);
  await dl.save(job());
  for (const bad of ['..', '../7', '', null, 0, -1, 1.5, '7/..']) {
    await assert.rejects(dl.remove(bad), /id/i);
    assert.equal(dl.file(bad, 71, '001.webp'), null);
  }
  await assert.rejects(dl.remove(7, '..'), /id/i);
  await assert.rejects(dl.save(job({ news_id: '../x' })), /id/i);
  await assert.rejects(dl.save(job({ images: ['file:///c:/windows/win.ini'] })), /address/i);
  for (const name of ['../../secret', '..\\x.webp', 'issue.json', '001.exe']) assert.equal(dl.file(7, 71, name), null);
  assert.ok(fs.existsSync(root));
});
test('skips a damaged record instead of failing the whole list', async t => {
  const { dl, root } = setup(t);
  await dl.save(job());
  fs.mkdirSync(path.join(root, '9', '91'), { recursive: true });
  fs.writeFileSync(path.join(root, '9', 'comic.json'), '{oops');
  assert.deepEqual((await createDownloads(root, async () => WEBP).list()).map(c => c.news_id), [7]);
});
