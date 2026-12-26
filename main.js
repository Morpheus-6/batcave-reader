// The reader runs at the site's robots.txt address, on the site's own domain, so fetching pages and loading
// images works like normal browsing. The app answers that one address itself with an empty page, so the
// reader opens at once whatever the connection is doing; everything after that goes to the real site.
const { app, BrowserWindow, ipcMain, net, protocol, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { createDownloads } = require('./downloads.js');
const { dataFolder } = require('./data-folder.js');
const { HOST, SITE, READER_PAGE: HOME, OLD_DATA_FOLDER } = require('./site.js');

// History and downloads live here. Must run before anything opens the folder.
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', dataFolder(app.getPath('appData'), 'the-dreaming', OLD_DATA_FOLDER));

const readerJs = ['spelling.js', 'reader.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');

// Downloaded images are shown from comicfile://d/<comic>/<issue>/<page> and comicfile://d/<comic>/cover.webp
protocol.registerSchemesAsPrivileged([{ scheme: 'comicfile', privileges: { standard: true, secure: true } }]);

let win = null;
// One window at a time: two would both work through the same download queue.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(start);
}

function start() {
  setUpDownloads();
  win = new BrowserWindow({
    width: 1200, height: 950, minWidth: 520, minHeight: 480,
    backgroundColor: '#05080f',  // matches --bg in reader.js, so there's no flash on load
    autoHideMenuBar: true, title: 'The Dreaming',
    icon: path.join(__dirname, 'assets', 'icon.ico'),  // taskbar and title bar; built by `npm run icon`
    webPreferences: { preload: path.join(__dirname, 'preload.js'), additionalArguments: [`--reader-page=${HOME}`] },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // Any other site page finishing means the user passed the security check: go back to the reader.
  win.webContents.on('did-finish-load', () => {
    const u = new URL(win.webContents.getURL());
    if (u.hostname === HOST && u.pathname !== '/robots.txt' && !u.pathname.startsWith('/_c') && !u.pathname.startsWith('/cdn-cgi')) openReader();
  });
  const ABORTED = -3;  // a newer navigation replaced this one
  win.webContents.on('did-fail-load', (_e, code, _text, _url, isMainFrame) => {
    if (isMainFrame && code !== ABORTED && !opening) openReader();
  });
  // Ctrl+R would ask the network for the reader's page: open our own again instead.
  win.webContents.on('did-start-navigation', e => {
    if (e.isMainFrame && !e.isSameDocument && !opening && e.url.split('#')[0] === HOME) setImmediate(openReader);
  });
  openReader();
}

let opening = false;
async function openReader() {
  if (opening) return;
  opening = true;
  const { protocol: https } = session.defaultSession;
  try {
    // The site's own pages install a service worker that would answer for our page, with "Signal lost" when
    // there is no internet. The reader doesn't need it.
    await Promise.race([
      session.defaultSession.clearStorageData({ origin: SITE, storages: ['serviceworkers'] }),
      new Promise(r => setTimeout(r, 2000)),
    ]).catch(() => {});
    https.handle('https', req => req.url.split('#')[0] === HOME
      ? new Response('The Dreaming', { headers: { 'content-type': 'text/plain' } }) : Response.error());
    try { await win.loadURL(HOME); } finally { https.unhandle('https'); }
    // Only now, so the reader's first requests reach the real site.
    await win.webContents.executeJavaScript(readerJs);
  } catch (e) { if (!win.isDestroyed()) console.error('Could not open the reader:', e.message); } finally { opening = false; }
}

function setUpDownloads() {
  const fetchImage = async (url, signal) => {
    const timeout = AbortSignal.timeout(60_000);
    const r = await session.defaultSession.fetch(url, { headers: { Referer: `${SITE}/` }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  };
  const downloads = createDownloads(path.join(app.getPath('userData'), 'downloads'), fetchImage);
  const running = new Map();  // issue id -> AbortController

  protocol.handle('comicfile', req => {
    const parts = new URL(req.url).pathname.split('/').slice(1);
    const file = parts.length === 3 ? downloads.file(+parts[0], +parts[1], parts[2]) : downloads.file(+parts[0], undefined, parts[1]);
    return file ? net.fetch(pathToFileURL(file).href) : new Response('Not found', { status: 404 });
  });

  // Only the reader page may use these.
  const handle = (name, fn) => ipcMain.handle(`downloads:${name}`, (e, ...args) => {
    if (e.senderFrame?.url.split('#')[0] !== HOME) throw new Error('Not allowed');
    return fn(e, ...args);
  });
  handle('list', () => downloads.list());
  handle('remove', (_e, newsId, chapterId) => downloads.remove(newsId, chapterId));
  handle('cancel', (_e, chapterId) => running.get(chapterId)?.abort());
  handle('save', async (e, job) => {
    const stop = running.get(job.chapter_id) || new AbortController();
    running.set(job.chapter_id, stop);
    const onProgress = (done, total) => { if (!e.sender.isDestroyed()) e.sender.send('downloads:progress', { id: job.chapter_id, done, total }); };
    try { await downloads.save(job, { onProgress, signal: stop.signal }); return { ok: true }; }
    catch (err) { return { ok: false, cancelled: stop.signal.aborted, error: err.message }; }
    finally { if (running.get(job.chapter_id) === stop) running.delete(job.chapter_id); }
  });
}

app.on('window-all-closed', () => app.quit());
