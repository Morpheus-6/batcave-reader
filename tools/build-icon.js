// Draws the app icon and writes assets/icon.svg, assets/icon-small.svg, assets/icon.png and
// assets/icon.ico. Run it with Electron, which renders the SVG:  npm run icon
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets');
const SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256];  // what Windows asks for at 100-200% scaling
const C = { tile: '#0f2347', tileEnd: '#010307', moon: '#7cc0ff', moonEnd: '#1f6feb', page: '#ffffff', pageEnd: '#d3e5ff', panel: '#0b1a35', star: '#ffffff' };

// A four-pointed star, like a glint in a night sky.
const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z"/>`;

// A crescent: a disc with a second, offset disc taken out of it.
function crescent(cx, cy, r) {
  const x = cx + r * 0.46, y = cy - r * 0.3, r2 = r * 0.82;  // the disc taken out
  const d = Math.hypot(x - cx, y - cy), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r * r - a * a);
  const mx = cx + a * (x - cx) / d, my = cy + a * (y - cy) / d, ox = h * (y - cy) / d, oy = h * (x - cx) / d;
  const p = (n) => n.toFixed(1);
  return `M${p(mx + ox)} ${p(my - oy)}A${r} ${r} 0 1 0 ${p(mx - ox)} ${p(my + oy)}A${p(r2)} ${p(r2)} 0 1 1 ${p(mx + ox)} ${p(my - oy)}Z`;
}

// An open comic book: two pages, split into panels on the large icon.
const LEFT = 'M123 214C101 200 73 196 42 199V139C73 136 101 141 123 156Z';
const RIGHT = 'M133 214C155 200 183 196 214 199V139C183 136 155 141 133 156Z';
const PANELS = 'M36 170.5C74 167 101 172 129 187 M127 187C155 172 182 167 220 170.5 M84 128V170 M172 170V212';

function svg(small) {
  const tile = small ? { x: 0, r: 56 } : { x: 8, r: 54 };
  const w = 256 - tile.x * 2;
  const book = small ? 'translate(128 176) scale(1.16) translate(-128 -172)' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <radialGradient id="tile" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="${C.tile}"/><stop offset="1" stop-color="${C.tileEnd}"/></radialGradient>
    <linearGradient id="moon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.moon}"/><stop offset="1" stop-color="${C.moonEnd}"/></linearGradient>
    <linearGradient id="page" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.page}"/><stop offset="1" stop-color="${C.pageEnd}"/></linearGradient>
    <clipPath id="pages"><path d="${LEFT}${RIGHT}"/></clipPath>
  </defs>
  <rect x="${tile.x}" y="${tile.x}" width="${w}" height="${w}" rx="${tile.r}" fill="url(#tile)"/>
  <path d="${small ? crescent(122, 78, 60) : crescent(124, 80, 50)}" fill="url(#moon)"/>
  ${small ? '' : `<g fill="${C.star}">${star(178, 60, 17)}${star(62, 74, 10)}${star(204, 104, 8)}</g>`}
  <g transform="${book}">
    <path d="${LEFT}${RIGHT}" fill="url(#page)" stroke="url(#page)" stroke-width="6" stroke-linejoin="round"/>
    ${small ? '' : `<path d="${PANELS}" clip-path="url(#pages)" fill="none" stroke="${C.panel}" stroke-width="6"/>`}
  </g>
</svg>`;
}

// An .ico is a small directory followed by one PNG per size (supported since Windows Vista).
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(([size, png], i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o);      // width (0 means 256)
    head.writeUInt8(size >= 256 ? 0 : size, o + 1);  // height
    head.writeUInt16LE(1, o + 4);                    // colour planes
    head.writeUInt16LE(32, o + 6);                   // bits per pixel
    head.writeUInt32LE(png.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(([, png]) => png)]);
}

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const large = svg(false), small = svg(true);
  fs.writeFileSync(path.join(OUT, 'icon.svg'), large);
  fs.writeFileSync(path.join(OUT, 'icon-small.svg'), small);

  const win = new BrowserWindow({ show: false, width: 256, height: 256, frame: false, transparent: true, webPreferences: { offscreen: true } });
  const images = [];
  for (const size of SIZES) {
    // Small sizes use the simpler drawing so the shapes stay readable at 16-32px.
    const src = `data:image/svg+xml;base64,${Buffer.from(size <= 32 ? small : large).toString('base64')}`;
    const page = `<!doctype html><body style="margin:0;background:transparent"><img id="i" src="${src}" width="${size}" height="${size}" style="display:block">`;
    await win.loadURL(`data:text/html;base64,${Buffer.from(page).toString('base64')}`);
    await win.webContents.executeJavaScript('document.getElementById("i").decode().then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))');
    const img = await win.webContents.capturePage({ x: 0, y: 0, width: size, height: size });
    const { width, height } = img.getSize();
    if (width !== size || height !== size) throw new Error(`Rendered ${width}x${height}, expected ${size}x${size}`);
    images.push([size, img.toPNG()]);
  }
  fs.writeFileSync(path.join(OUT, 'icon.png'), images.find(([s]) => s === 256)[1]);
  fs.writeFileSync(path.join(OUT, 'icon.ico'), ico(images));
  console.log(`Wrote assets/icon.ico (${SIZES.join(', ')} px), icon.png, icon.svg, icon-small.svg`);
  app.quit();
}).catch(e => { console.error(e); app.exit(1); });
