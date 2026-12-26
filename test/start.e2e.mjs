// Starts the real app under different kinds of "no internet" and checks that the reader opens quickly.
// Uses throwaway profiles, so your own history and downloads are never touched. Run: npm run test:start
// To test a built app instead: npm run test:start -- "dist/win-unpacked/The Dreaming.exe"
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const built = process.argv[2] && path.resolve(process.argv[2]);
const exe = built || path.join(root, 'node_modules/electron/dist/electron.exe');
const LIMIT = 10;  // seconds until the reader must be on screen
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nowhere = to => `--host-resolver-rules=MAP * ${to} , EXCLUDE 127.0.0.1`;
const CASES = [
  ['addresses cannot be found', [nowhere('~NOTFOUND')]],
  ['connected, but nothing answers', [nowhere('192.0.2.1')]],  // an address reserved for tests: never replies
  ['proxy is down', ['--proxy-server=127.0.0.1:9']],
  ['internet works', []],
];

// A tiny client for the browser's debugging port: runs one expression in the page.
async function evaluate(port, expression) {
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  try {
    return await new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error('no reply')), 3000);
      ws.onerror = reject;
      ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
      ws.onmessage = m => resolve(JSON.parse(m.data).result?.result?.value);
    });
  } finally { ws.close(); }
}

async function check([name, args], port) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dreaming-start-'));
  // One comic already downloaded, to check that it shows up.
  const issue = path.join(profile, 'downloads', '7', '71');
  fs.mkdirSync(issue, { recursive: true });
  fs.copyFileSync(path.join(root, 'assets/icon.png'), path.join(issue, '001.png'));
  fs.writeFileSync(path.join(issue, 'issue.json'), JSON.stringify({ title: 'Hero #1', order: 0, files: ['001.png'], bytes: 1 }));
  fs.writeFileSync(path.join(profile, 'downloads', '7', 'comic.json'), JSON.stringify({ slug: '7-hero', title: 'Hero', cover: null }));

  const app = spawn(exe, [...(built ? [] : [root]), ...args, `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`], { stdio: 'ignore' });
  const until = async (expression, seconds) => {
    const start = Date.now();
    while (Date.now() - start < seconds * 1000) {
      if (await evaluate(port, expression).catch(() => false)) return (Date.now() - start) / 1000;
      await sleep(200);
    }
    return null;
  };
  const problems = [];
  try {
    const opened = await until(`!!document.querySelector('#nav-dl')`, LIMIT);
    if (opened === null) problems.push(`window still blank after ${LIMIT}s`);
    else {
      const home = args.length ? /Hero/ : /the site wants a quick security check|New comics/;
      if (await until(`${home}.test(document.querySelector('#feed')?.innerText || '')`, 8) === null) problems.push(args.length ? 'downloaded comic not on Home' : 'the site was not reached');
      await evaluate(port, `location.hash = '#/read/7/71'`);
      if (await until(`document.querySelector('.pages img')?.naturalWidth > 0`, 8) === null) problems.push('downloaded issue does not open');
      await evaluate(port, `window.old = true; setTimeout(() => location.reload(), 0)`);
      if (await until(`!window.old && !!document.querySelector('#nav-dl')`, LIMIT) === null) problems.push('blank after a reload');
    }
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}${opened === null ? '' : ` (opened in ${opened.toFixed(1)}s)`}${problems.length ? `: ${problems.join('; ')}` : ''}`);
  } finally {
    try { execFileSync('taskkill', ['/PID', String(app.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
    await sleep(800);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  return !problems.length;
}

const results = await Promise.all(CASES.map((c, i) => check(c, 9410 + i)));
process.exit(results.every(Boolean) ? 0 : 1);
