// Injected by main.js into its empty start page, on the site's own domain. Plain JS, no build step.
// Look and behaviour follow design-system/the-dreaming/MASTER.md.
(() => {
  // A security-check page can sit at this URL too: leave it alone so the user can pass it.
  if (document.contentType !== 'text/plain' || window.__reader) return;
  window.__reader = true;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };
  const slugOf = url => (String(url).match(/^(?:https?:\/\/[^/]+)?\/(\d+-.+)\.html/) || [])[1];
  const readHash = url => { const m = String(url || '').match(/reader\/(\d+\/\d+)/); return m && `#/read/${m[1]}`; };

  // ---- icons: inline SVG, 2px stroke, always decorative (the control carries the name) ----
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    prev: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    book: '<path d="M2.5 5.5h6A3.5 3.5 0 0 1 12 9v10.5A2.5 2.5 0 0 0 9.5 17h-7z"/><path d="M21.5 5.5h-6A3.5 3.5 0 0 0 12 9v10.5a2.5 2.5 0 0 1 2.5-2.5h7z"/>',
    retry: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    column: '<path d="M3.5 4v16M20.5 4v16"/><rect x="8" y="4" width="8" height="16" rx="1"/>',
    wide: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 12h10M7 12l2.5-2.5M7 12l2.5 2.5M17 12l-2.5-2.5M17 12l-2.5 2.5"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    saved: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16 9.6"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
    offline: '<path d="M3 3l18 18M5 12.5a10 10 0 0 1 3.5-2.2M19 12.5a10 10 0 0 0-6-2.9M8.5 16a5 5 0 0 1 6 -.6M12 19.5v.01"/>',
    page: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M12 7v10M12 7 9.5 9.5M12 7l2.5 2.5M12 17l-2.5-2.5M12 17l2.5-2.5"/>',
  };
  // The app's mark: a crescent moon over an open book, the same shapes as assets/icon-small.svg.
  const LOGO = `<svg class="mark" viewBox="28 12 200 212" aria-hidden="true" focusable="false"><path fill="var(--acc)" d="M123.9 18.0A60 60 0 1 0 177.7 100.4A49.2 49.2 0 1 1 123.9 18.0Z"/><path fill="var(--text)" transform="translate(128 176) scale(1.16) translate(-128 -172)" d="M123 214C101 200 73 196 42 199V139C73 136 101 141 123 156ZM133 214C155 200 183 196 214 199V139C183 136 155 141 133 156Z"/></svg>`;
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n]}</svg>`;

  // Page fit modes: [id, accessible name, tooltip].
  const FITS = [
    ['column', 'Column', 'Pages in a centred column'],
    ['wide', 'Wide', 'Pages fill the window width'],
    ['page', 'Whole page', 'Each page fits the window height'],
  ];
  const fit = () => FITS.some(f => f[0] === store.get('fit')) ? store.get('fit') : 'column';

  document.title = 'The Dreaming';
  document.documentElement.lang = 'en';
  document.head.innerHTML = `<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><style>
    :root { color-scheme: dark;
      --bg:#05080f; --surface:#0d1421; --surface-2:#152036; --line:#1c2940; --line-2:#2f4164; --edge:#5a6f98;
      --text:#eaf1fb; --dim:#9db0cc; --acc:#4da3ff; --acc-hi:#7abaff; --acc-ink:#03101f; --danger:#ff8080;
      --r-s:6px; --r:10px; --r-l:14px; --ctl:40px; --header-h:64px;
      --dur:160ms; --ease:cubic-bezier(.2,.7,.2,1);
      --font:"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif; }
    * { box-sizing:border-box; }
    html { scroll-padding-top:calc(var(--header-h) + 12px); }
    html:has(body.reading) { scroll-padding-top:0; }
    body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 var(--font); -webkit-font-smoothing:antialiased; }
    a { color:inherit; text-decoration:none; }
    img { display:block; }
    button, input, select { font:inherit; color:inherit; }
    :focus-visible { outline:2px solid var(--acc); outline-offset:2px; }
    h1:focus, main:focus { outline:none; }
    .sr { position:absolute; width:1px; height:1px; margin:-1px; padding:0; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; border:0; }
    .i { width:18px; height:18px; flex:none; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    kbd { display:inline-block; min-width:22px; font:12px/1 var(--font); text-align:center; color:var(--dim); background:var(--surface); border:1px solid var(--line-2); border-bottom-width:2px; border-radius:5px; padding:3px 6px; }

    .skip { position:fixed; left:16px; top:12px; z-index:40; transform:translateY(-200%); }
    .skip:focus-visible { transform:none; }

    /* header */
    header { position:sticky; top:0; z-index:10; background:rgb(5 8 15 / .9); backdrop-filter:blur(12px) saturate(1.2); border-bottom:1px solid var(--line); transition:transform 220ms var(--ease); }
    header.hidden:not(:focus-within) { transform:translateY(-100%); }
    .top, .rbar { max-width:1120px; margin:0 auto; padding:0 24px; }
    .top { display:flex; align-items:center; gap:20px; height:var(--header-h); }
    .logo { display:flex; align-items:center; gap:10px; height:var(--ctl); padding:0 10px 0 6px; margin-left:-6px; border-radius:var(--r); font-weight:700; letter-spacing:-.01em; white-space:nowrap; transition:background var(--dur) var(--ease); }
    .mark { width:28px; height:30px; flex:none; }
    .logo:hover { background:var(--surface); }
    .search { position:relative; flex:1; max-width:520px; display:flex; align-items:center; }
    .search > .i { position:absolute; left:13px; color:var(--dim); pointer-events:none; }
    .search input { width:100%; height:var(--ctl); padding:0 44px 0 42px; background:var(--surface); border:1px solid var(--edge); border-radius:var(--r); transition:border-color var(--dur) var(--ease), background var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
    .search input::placeholder { color:var(--dim); }
    .search input:hover { border-color:#7a90b8; }
    .search input:focus { outline:none; background:var(--surface-2); border-color:var(--acc); box-shadow:0 0 0 3px rgb(77 163 255 / .28); }
    .search kbd { position:absolute; right:11px; pointer-events:none; }
    .search input:focus ~ kbd, .search input:not(:placeholder-shown) ~ kbd { display:none; }
    #sub:empty { display:none; }
    #nav-dl { position:relative; margin-left:auto; }
    #nav-dl[aria-current] { border-color:var(--acc); color:var(--acc); }
    #nav-count { min-width:20px; padding:1px 6px; border-radius:999px; background:var(--acc); color:var(--acc-ink); font-size:12px; line-height:18px; text-align:center; }
    #nav-count:empty { display:none; }

    /* buttons and links: one family */
    .btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; max-width:100%; height:var(--ctl); padding:0 16px; border-radius:var(--r); border:1px solid var(--line-2); background:var(--surface); font-weight:600; white-space:nowrap; cursor:pointer; user-select:none; transition:background var(--dur) var(--ease), border-color var(--dur) var(--ease), color var(--dur) var(--ease), transform 90ms var(--ease); }
    .btn > span { overflow:hidden; text-overflow:ellipsis; }
    .btn:hover { background:var(--surface-2); border-color:#45608f; }
    .btn:active { transform:translateY(1px); }
    .btn.primary { background:var(--acc); border-color:var(--acc); color:var(--acc-ink); }
    .btn.primary:hover { background:var(--acc-hi); border-color:var(--acc-hi); }
    .btn[aria-disabled="true"] { opacity:.38; cursor:default; pointer-events:none; }
    .link { display:inline-flex; align-items:center; min-height:32px; color:var(--dim); font-size:13px; background:linear-gradient(currentColor, currentColor) 0 calc(100% - 7px) / 0 1px no-repeat; transition:color var(--dur) var(--ease), background-size 220ms var(--ease); }
    .link:hover { color:var(--text); background-size:100% 1px; }
    .actions { display:flex; flex-wrap:wrap; gap:12px; }

    main { max-width:1120px; margin:0 auto; padding:36px 24px 72px; }
    h1 { margin:0; font-size:28px; line-height:1.2; letter-spacing:-.015em; text-wrap:balance; }
    h2 { margin:44px 0 12px; font-size:13px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
    .head { display:flex; align-items:baseline; justify-content:space-between; gap:16px; margin-bottom:24px; }
    .count-label { color:var(--dim); font-size:14px; white-space:nowrap; }

    /* covers, cards, rows */
    .cover { position:relative; aspect-ratio:2 / 3; overflow:hidden; border-radius:var(--r); background:var(--surface); }
    .cover::after { content:""; position:absolute; inset:0; border-radius:inherit; box-shadow:inset 0 0 0 1px rgb(255 255 255 / .07); pointer-events:none; }
    .cover img { width:100%; height:100%; object-fit:cover; transition:transform 320ms var(--ease); }
    .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(160px, 1fr)); gap:32px 20px; }
    .card { position:relative; transition:transform 200ms var(--ease); }
    .card:has(.card-main:hover) { transform:translateY(-2px); }
    .card-main { display:block; border-radius:var(--r); }
    .card-main:hover .cover img, .row:hover .cover img { transform:scale(1.03); }
    .card-title { margin-top:12px; font-weight:600; line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
    .card-meta { margin-top:3px; color:var(--dim); font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .remove { position:absolute; top:8px; right:8px; width:34px; height:34px; display:grid; place-items:center; border-radius:50%; border:1px solid rgb(255 255 255 / .14); background:rgb(3 7 15 / .8); cursor:pointer; opacity:0; transition:opacity var(--dur) var(--ease), background var(--dur) var(--ease); }
    .remove .i { width:16px; height:16px; }
    .card:hover .remove, .remove:focus-visible { opacity:1; }
    .remove:hover { background:#000; }
    @media (hover:none) { .remove { opacity:1; } }
    .rows { display:flex; flex-direction:column; gap:4px; margin:0 -12px; }
    .row { display:flex; gap:18px; padding:12px; border-radius:var(--r-l); transition:background var(--dur) var(--ease); }
    .row:hover { background:var(--surface); }
    .row .cover { width:76px; flex:none; border-radius:var(--r-s); }
    .row-body { min-width:0; padding-top:2px; }
    .row-title { font-size:16px; font-weight:600; line-height:1.35; }
    .row-meta { margin-top:2px; color:var(--dim); font-size:13px; }
    .row-desc { margin-top:8px; max-width:75ch; color:var(--dim); font-size:14px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

    .sec { margin-top:52px; }
    .sec:first-child { margin-top:0; }
    .sec .head { margin-bottom:18px; }
    .sec h2 { margin:0; font-size:20px; line-height:1.3; letter-spacing:-.01em; text-transform:none; color:var(--text); }
    .sub { margin:4px 0 0; color:var(--dim); font-size:14px; }
    .more { display:flex; flex-direction:column; align-items:center; gap:12px; margin-top:28px; color:var(--dim); font-size:14px; text-align:center; }
    .more .btn { color:var(--text); }
    .more .btn[hidden] { display:none; }
    .inline-link { color:var(--acc); text-decoration:underline; text-underline-offset:3px; }
    .notice { padding:24px; border:1px solid var(--line); border-radius:var(--r-l); color:var(--dim); }
    .notice p { margin:0 0 14px; }

    /* comic page */
    .comic { display:grid; grid-template-columns:240px 1fr; gap:36px; align-items:start; }
    .comic .cover { border-radius:var(--r-l); }
    .comic h1 { font-size:32px; }
    .comic-meta { display:flex; align-items:center; gap:12px; margin:10px 0 20px; color:var(--dim); font-size:14px; }
    .meter { width:120px; height:4px; border-radius:2px; background:var(--line-2); overflow:hidden; }
    .meter i { display:block; height:100%; background:var(--acc); }
    .desc { max-width:68ch; margin:0 0 28px; color:#c3d0e4; }
    .chapters { border-top:1px solid var(--line); }
    .chapter { display:flex; align-items:center; gap:12px; min-height:52px; padding:8px 12px; border-bottom:1px solid var(--line); transition:background var(--dur) var(--ease); }
    .chapter:hover { background:var(--surface); }
    .tick { position:relative; width:18px; flex:none; color:var(--dim); }
    .chapter-title { flex:1; min-width:0; }
    .chapter.read .chapter-title { color:var(--dim); }
    .chapter-meta { color:var(--dim); font-size:13px; white-space:nowrap; font-variant-numeric:tabular-nums; }
    .tag { flex:none; padding:1px 8px; border:1px solid currentColor; border-radius:999px; font-size:12px; font-weight:600; }
    .tag.now { color:var(--acc); }
    .tag.warn { color:var(--danger); }

    .chapter-row { display:flex; align-items:center; border-bottom:1px solid var(--line); }
    .chapter-row .chapter { flex:1; min-width:0; border-bottom:0; }
    .dl { flex:none; width:var(--ctl); height:var(--ctl); display:inline-grid; place-items:center; padding:0; border:0; border-radius:var(--r); background:transparent; color:var(--dim); cursor:pointer; transition:background var(--dur) var(--ease), color var(--dur) var(--ease); }
    .dl:hover { background:var(--surface-2); color:var(--text); }
    .dl.busy { color:var(--acc); }
    .dl.failed { color:var(--danger); }
    .dl.done { color:var(--acc); cursor:default; }
    .dl.done:hover { background:transparent; }
    .ring circle { stroke-width:2.5; }
    .ring path { stroke-width:1.75; color:var(--dim); stroke:currentColor; }
    .queue { list-style:none; margin:0; padding:0; border-top:1px solid var(--line); }
    .queue li { display:flex; align-items:center; gap:8px; min-height:56px; padding:8px 0; border-bottom:1px solid var(--line); }
    .queue li > div { flex:1; min-width:0; display:flex; flex-wrap:wrap; align-items:center; gap:2px 14px; }
    .q-title { flex:1 1 260px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .q-state { color:var(--dim); font-size:13px; font-variant-numeric:tabular-nums; }
    .q-state.bad { color:var(--danger); }
    #queue .notice { margin-bottom:16px; }
    #queue:empty, #shelf:empty { display:none; }
    .state h2 { margin:0; font-size:22px; }

    /* reader */
    body.reading main { max-width:none; padding:0 0 72px; }
    .rbar { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding-bottom:12px; }
    .back { display:inline-flex; align-items:center; gap:8px; min-width:0; max-width:300px; height:var(--ctl); margin:0 auto 0 -8px; padding:0 12px 0 8px; border-radius:var(--r); color:var(--dim); transition:color var(--dur) var(--ease), background var(--dur) var(--ease); }
    .back span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .back:hover { color:var(--text); background:var(--surface); }
    select { height:var(--ctl); min-width:140px; max-width:300px; padding:0 36px 0 12px; border:1px solid var(--edge); border-radius:var(--r); appearance:none; cursor:pointer; text-overflow:ellipsis;
      background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%239db0cc' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center / 18px; transition:border-color var(--dur) var(--ease); }
    select:hover { border-color:#7a90b8; }
    .page-count { min-width:68px; color:var(--dim); font-size:13px; text-align:center; font-variant-numeric:tabular-nums; white-space:nowrap; }
    .seg { display:inline-flex; gap:2px; padding:3px; border:1px solid var(--line-2); border-radius:var(--r); background:var(--surface); }
    .seg button { width:34px; height:32px; display:grid; place-items:center; border:0; border-radius:7px; background:transparent; color:var(--dim); cursor:pointer; transition:background var(--dur) var(--ease), color var(--dur) var(--ease); }
    .seg button:hover { background:var(--surface-2); color:var(--text); }
    .seg button[aria-pressed="true"] { background:var(--acc); color:var(--acc-ink); }
    .pages { display:flex; flex-direction:column; align-items:center; }
    .pages img { width:100%; max-width:1000px; height:auto; aspect-ratio:auto 2 / 3; background:var(--surface); }
    body[data-fit="wide"] .pages img { max-width:none; }
    body[data-fit="page"] .pages { gap:12px; padding-top:12px; }
    body[data-fit="page"] .pages img { width:auto; max-width:100%; height:100vh; object-fit:contain; }
    .pages img.failed { display:none; }
    .page-fail { width:100%; max-width:1000px; aspect-ratio:3 / 2; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; background:var(--surface); border:1px dashed var(--line-2); color:var(--dim); }
    .end { max-width:640px; margin:56px auto 0; padding:0 24px; text-align:center; }
    .end p { margin:0 0 16px; color:var(--dim); }
    .end .actions { justify-content:center; }
    .hints, .end .hints { margin-top:28px; color:var(--dim); font-size:13px; }
    .hints kbd { margin:0 2px; }
    #progress { position:fixed; inset:0 0 auto; z-index:20; height:3px; pointer-events:none; display:none; }
    body.reading #progress { display:block; }
    #progress i { display:block; height:100%; background:var(--acc); transform:scaleX(0); transform-origin:0 50%; }

    /* states */
    .state { max-width:460px; margin:12vh auto 0; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; }
    .badge { width:56px; height:56px; display:grid; place-items:center; margin-bottom:4px; border-radius:16px; border:1px solid var(--line); background:var(--surface); color:var(--acc); }
    .badge.danger { color:var(--danger); }
    .badge .i { width:26px; height:26px; }
    .state h1 { font-size:22px; }
    .state p { margin:0; color:var(--dim); }
    .state .actions { justify-content:center; margin-top:8px; }
    .state code { font:12px/1.5 ui-monospace, Consolas, monospace; padding:2px 6px; border-radius:4px; background:var(--surface); word-break:break-word; }
    .skel { animation:appear 200ms 180ms both; }
    .sk { border-radius:var(--r-s); background:var(--surface); animation:pulse 1.4s ease-in-out infinite; }
    .sk.line { height:14px; margin-top:10px; }
    @keyframes appear { from { opacity:0; } }
    @keyframes pulse { 50% { opacity:.5; } }
    #toast { position:fixed; left:50%; bottom:24px; z-index:30; padding:10px 16px; border:1px solid var(--line-2); border-radius:var(--r); background:var(--surface-2); box-shadow:0 10px 30px rgb(0 0 0 / .45); font-size:14px; opacity:0; pointer-events:none; transform:translate(-50%, 12px); transition:opacity 200ms var(--ease), transform 200ms var(--ease); }
    #toast.show { opacity:1; transform:translate(-50%, 0); }

    @media (max-width:720px) {
      .top, .rbar { padding-left:16px; padding-right:16px; }
      .top { gap:12px; }
      .logo .word, #nav-dl .word { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); }
      main { padding:24px 16px 56px; }
      .grid { grid-template-columns:repeat(auto-fill, minmax(132px, 1fr)); gap:24px 14px; }
      .comic { grid-template-columns:1fr; gap:24px; }
      .comic .cover { width:160px; }
      .back { flex-basis:100%; max-width:none; margin-right:0; }
      .rbar select { flex:1; min-width:0; max-width:none; }
      .chapter-meta { display:none; }
    }
    @media (prefers-reduced-motion:reduce) {
      *, *::before, *::after { transition-duration:1ms !important; animation-duration:1ms !important; animation-iteration-count:1 !important; }
      .card:has(.card-main:hover), .card-main:hover .cover img, .row:hover .cover img, .btn:active { transform:none; }
    }
  </style>`;
  document.body.innerHTML = `
    <button class="btn skip" type="button">Skip to content</button>
    <header id="top">
      <div class="top">
        <a class="logo" href="#/">${LOGO}<span class="word">The Dreaming</span></a>
        <form id="search" class="search" role="search">${icon('search')}
          <input name="q" type="search" placeholder="Search comics" aria-label="Search comics" autocomplete="off" spellcheck="false">
          <kbd aria-hidden="true">/</kbd></form>
        <a class="btn" id="nav-dl" href="#/downloads" title="Downloaded comics">${icon('download')}<span class="word">Downloaded</span><b id="nav-count"></b></a>
      </div>
      <div id="sub"></div>
    </header>
    <div id="progress" aria-hidden="true"><i></i></div>
    <main id="app" tabindex="-1"></main>
    <div id="toast" role="status" aria-live="polite"></div>`;
  document.body.dataset.fit = fit();
  const app = $('#app'), sub = $('#sub'), header = $('#top'), bar = $('#progress i'), toastEl = $('#toast');
  const searchInput = $('#search').q;

  class Challenge extends Error {}
  // A connection that never answers must not leave a page loading forever, so requests give up in the end.
  async function get(url, { wait = 25, ...opts } = {}) {
    const r = await fetch(url, { signal: AbortSignal.timeout(wait * 1000), ...opts });
    if (r.headers.get('cf-mitigated') || r.url.includes('/_c?') || r.status === 403) throw new Challenge();
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
    return r.text();
  }
  const parse = html => new DOMParser().parseFromString(html, 'text/html');

  // Pages embed `window.__DATA__ = {...}` followed by more script, so find the matching brace.
  function pageData(html) {
    const start = html.indexOf('{', html.indexOf('window.__DATA__ ='));
    let depth = 0, inStr = false, escaped = false;
    for (let i = start; start > 0 && i < html.length; i++) {
      const c = html[i];
      if (inStr) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') inStr = false; }
      else if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1));
    }
    throw new Error('Page layout changed: no chapter data found');
  }

  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  // ---- loading skeletons: shaped like the view they stand in for, shown after 180ms ----
  const skRow = '<div class="row"><div class="sk cover"></div><div class="row-body" style="flex:1"><div class="sk" style="width:38%;height:18px"></div><div class="sk line" style="width:22%"></div><div class="sk line" style="width:75%"></div></div></div>';
  const skelRows = () => `<div class="skel" aria-hidden="true"><div class="sk" style="width:280px;height:32px;margin-bottom:24px"></div><div class="rows">${skRow.repeat(6)}</div></div>`;
  const skelComic = () => `<div class="skel" aria-hidden="true"><div class="comic"><div class="sk cover"></div><div>
      <div class="sk" style="width:55%;height:36px"></div><div class="sk line" style="width:30%"></div>
      <div class="sk line" style="width:90%;margin-top:24px"></div><div class="sk line" style="width:85%"></div><div class="sk line" style="width:60%"></div>
      <div class="sk" style="width:180px;height:40px;margin-top:28px"></div></div></div>
      <div style="margin-top:56px">${'<div class="sk" style="height:36px;margin-top:12px"></div>'.repeat(6)}</div></div>`;
  const skelReader = () => `<div class="skel pages" aria-hidden="true"><div class="sk" style="width:100%;max-width:1000px;aspect-ratio:2/3;border-radius:0"></div></div>`;

  function errorView(e) {
    if (e instanceof Challenge) return `<div class="state">
        <div class="badge">${icon('shield')}</div>
        <h1 tabindex="-1">The site wants a quick security check</h1>
        <p>Pass the check on the site and the app brings you straight back here.</p>
        <div class="actions"><button class="btn primary" type="button" id="verify">Open the check</button></div></div>`;
    if (isOffline(e)) return `<div class="state" data-offline>
        <div class="badge">${icon('offline')}</div>
        <h1 tabindex="-1">Can't reach the site</h1>
        <p>${navigator.onLine ? 'The site isn’t answering.' : 'You’re offline.'} Downloaded comics still work.</p>
        <div class="actions"><a class="btn primary" href="#/downloads">${icon('download')}Downloaded comics</a><button class="btn" type="button" id="retry">${icon('retry')}Try again</button></div></div>`;
    return `<div class="state">
        <div class="badge danger">${icon('alert')}</div>
        <h1 tabindex="-1">Couldn't load this page</h1>
        <p><code>${esc(e.message)}</code></p>
        <div class="actions"><button class="btn primary" type="button" id="retry">${icon('retry')}Try again</button><a class="btn" href="#/">Home</a></div></div>`;
  }

  // ---- views: each returns { html, title?, bar?, mount?, prev?, next? } ----
  const comicsLabel = n => `${n} ${n === 1 ? 'comic' : 'comics'}`;

  // ---- downloads: main.js stores them on disk; this keeps the queue and shows both ----
  const disk = window.downloads || null;
  let library = [];  // downloaded comics, each with its finished issues in reading order
  async function loadLibrary() { if (disk) library = await disk.list().catch(() => library); }
  const localComic = n => library.find(c => c.news_id == n);
  const localIssue = (n, id) => localComic(n)?.chapters.find(c => c.id == id);
  const fileUrl = (...parts) => `comicfile://d/${parts.join('/')}`;
  const coverFor = (n, remote) => { const c = localComic(n); return c?.cover ? fileUrl(n, c.cover) : remote || ''; };
  const bytesOf = c => c.chapters.reduce((sum, x) => sum + x.bytes, 0);
  const size = b => b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`;
  const issuesLabel = n => `${n} ${n === 1 ? 'issue' : 'issues'}`;
  const isOffline = e => !navigator.onLine || e?.message === 'Failed to fetch' || e?.name === 'TimeoutError';

  // Queue items: { n: comic id, id: issue id, slug, title, chapter, state: wait | busy | failed, done, total, error }.
  // Saved, so downloads carry on after a restart or a security check.
  let queue = store.get('queue', []).map(q => q.state === 'busy' ? { ...q, state: 'wait' } : q);
  let paused = '';  // why nothing is moving: '' | 'offline' | 'check'
  const known = new Map();  // issue id -> what the queue needs to know, for the buttons on screen
  const saveQueue = () => store.set('queue', queue);
  const queued = id => queue.find(q => q.id == id);
  const pending = () => queue.filter(q => q.state !== 'failed');

  function enqueue(items) {
    for (const it of items) {
      if (localIssue(it.n, it.id)) continue;
      const q = queued(it.id);
      if (!q) queue.push({ ...it, state: 'wait', done: 0, total: 0 });
      else if (q.state === 'failed') Object.assign(q, { state: 'wait', error: '' });
    }
    paused = '';
    saveQueue(); showDownloads(); pump();
  }
  function cancelDownloads(match) {
    const gone = queue.filter(match);
    queue = queue.filter(q => !gone.includes(q));
    gone.forEach(q => { if (q.state === 'busy') disk.cancel(q.id); });
    if (!queue.length) paused = '';
    saveQueue(); showDownloads();
  }

  let pumping = false;
  async function pump() {  // one issue at a time, in the order they were asked for
    if (pumping || !disk) return;
    pumping = true;
    let finished = 0, item;
    while (!paused && (item = queue.find(q => q.state === 'wait'))) {
      const it = item;
      Object.assign(it, { state: 'busy', done: 0, total: 0 }); showDownloads();
      try {
        const data = pageData(await get(`/reader/${it.n}/${it.id}`));
        if (!queue.includes(it)) continue;  // cancelled meanwhile
        const abs = u => new URL(u, location.origin).href;
        const r = await disk.save({ news_id: +it.n, chapter_id: +it.id, slug: it.slug, title: it.title, chapter: it.chapter,
          order: [...data.chapters].reverse().findIndex(c => c.id == it.id),  // the site lists newest first
          poster: data.post_poster ? abs(data.post_poster) : '', images: data.images.slice(0, data.pages || data.images.length).map(abs) });
        if (!queue.includes(it)) { if (r.ok) await disk.remove(+it.n, +it.id); continue; }
        if (!r.ok) throw new Error(r.error);
        await loadLibrary();
        queue = queue.filter(q => q !== it);
        finished++;
        saveQueue(); showDownloads();
        if (queue.some(q => q.state === 'wait')) await new Promise(r => setTimeout(r, 1500));  // go easy on the site
      } catch (e) {
        if (!queue.includes(it)) continue;
        if (e instanceof Challenge) { it.state = 'wait'; paused = 'check'; toast('Downloads paused: the site wants a security check'); }
        else if (isOffline(e)) { it.state = 'wait'; paused = 'offline'; toast('Downloads paused until you’re back online'); }
        else Object.assign(it, { state: 'failed', error: e.message });
      } finally { saveQueue(); showDownloads(); }
    }
    pumping = false;
    if (finished && !paused) {
      const failed = queue.filter(q => q.state === 'failed').length;
      toast(failed ? `${issuesLabel(finished)} downloaded, ${failed} failed` : `${issuesLabel(finished)} downloaded`);
    }
  }
  disk?.onProgress(p => { const q = queued(p.id); if (q && q.state === 'busy') { q.done = p.done; q.total = p.total; showDownloads(); } });

  const percent = q => q.total ? Math.round(q.done / q.total * 100) : 0;
  const ring = pct => `<svg class="i ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".25"/><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 12 12)"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/></svg>`;
  // One issue's download control. Its state is in the name as well as the icon.
  function dlButton(id) {
    if (!disk) return '';
    const it = known.get(String(id)), q = queued(id), name = esc(it.chapter);
    if (localIssue(it.n, id)) return `<span class="dl done" data-dl="${id}" title="Downloaded">${icon('saved')}<span class="sr">Downloaded</span></span>`;
    const make = (cls, label, inner) => `<button class="dl ${cls}" type="button" data-dl="${id}" aria-label="${label}" title="${label}">${inner}</button>`;
    if (!q) return make('', `Download ${name}`, icon('download'));
    if (q.state === 'failed') return make('failed', `Download of ${name} failed. Try again`, icon('retry'));
    return q.state === 'busy' ? make('busy', `Downloading ${name}, ${percent(q)}%. Cancel`, ring(Math.max(4, percent(q)))) : make('busy', `${name} is waiting to download. Cancel`, ring(0));
  }
  function dlClick(id) {
    const q = queued(id);
    if (q && q.state !== 'failed') cancelDownloads(x => x.id == id); else enqueue([known.get(String(id))]);
  }
  // "Download all" on a comic page: all = its issue ids.
  function dlAll(n, ids) {
    if (!disk || !ids.length) return '';
    const waiting = pending().filter(q => q.n == n).length, left = ids.filter(id => !localIssue(n, id)).length;
    const attrs = `data-dlall="${n}" data-ids="${ids.join(',')}"`;
    if (waiting) return `<button class="btn" type="button" ${attrs} data-cancel>${icon('close')}Cancel downloads (${waiting} left)</button>`;
    if (!left) return `<a class="btn" ${attrs} href="#/downloads/${n}">${icon('saved')}All issues downloaded</a>`;
    return `<button class="btn" type="button" ${attrs}>${icon('download')}Download ${left === ids.length ? 'all' : `the other ${left}`}</button>`;
  }
  function dlAllClick(btn) {
    const n = btn.dataset.dlall;
    if ('cancel' in btn.dataset) return cancelDownloads(q => q.n == n);
    const items = btn.dataset.ids.split(',').map(id => known.get(id)).filter(it => !localIssue(n, it.id));
    const estimate = items.reduce((sum, it) => sum + (it.pages || 25), 0) * 400e3;  // a page is about 400 KB
    if (items.length > 10 && !confirm(`Download ${items.length} issues? That's about ${size(estimate)}.\n\nYou can keep reading while they download.`)) return;
    enqueue(items);
  }

  function queueHtml() {
    if (!queue.length) return '';
    const why = paused === 'offline' ? '<p>Paused: the site can’t be reached. Downloads carry on by themselves once you’re back online.</p><button class="btn" type="button" data-resume>Try now</button>'
      : paused === 'check' ? '<p>Paused: the site wants a quick security check.</p><button class="btn primary" type="button" id="verify">Open the check</button>' : '';
    return `<section class="sec"><div class="head"><h2>Downloading</h2><button class="btn" type="button" data-cancelall>Cancel all</button></div>
      ${why ? `<div class="notice">${why}</div>` : ''}
      <ul class="queue">${queue.slice(0, 30).map(q => `<li><div><span class="q-title">${esc(q.chapter.startsWith(q.title) ? q.chapter : `${q.title}: ${q.chapter}`)}</span>
        <span class="q-state${q.state === 'failed' ? ' bad' : ''}">${q.state === 'failed' ? `Failed: ${esc(q.error)}` : q.state === 'busy' ? (q.total ? `${q.done} of ${q.total} pages` : 'Starting') : 'Waiting'}</span>
        ${q.state === 'busy' ? `<span class="meter" aria-hidden="true"><i style="width:${percent(q)}%"></i></span>` : ''}</div>${dlButton(q.id)}
        ${q.state === 'failed' ? `<button class="dl" type="button" data-forget="${q.id}" aria-label="Remove ${esc(q.chapter)} from the list" title="Remove">${icon('close')}</button>` : ''}</li>`).join('')}</ul>
      ${queue.length > 30 ? `<p class="sub">and ${queue.length - 30} more</p>` : ''}</section>`;
  }

  // Brings every download control on screen up to date, keeping keyboard focus where it was.
  function swap(el, html) {
    if (el.outerHTML === html) return;
    const focused = el === document.activeElement, box = document.createElement('div');
    box.innerHTML = html;
    const fresh = box.firstElementChild;
    if (!fresh) return el.remove();
    el.replaceWith(fresh);
    if (focused) { if (!fresh.matches('a, button')) fresh.tabIndex = -1; fresh.focus(); }
  }
  let shownCount = -1;
  function showDownloads() {
    queue.forEach(q => { if (!known.has(String(q.id))) known.set(String(q.id), q); });
    const count = pending().length;
    $('#nav-count').textContent = count || '';
    $('#nav-dl').setAttribute('aria-label', count ? `Downloaded, ${count} still downloading` : 'Downloaded');
    const list = $('#queue', app);
    if (list) {
      const key = document.activeElement?.closest('#queue [data-dl]')?.dataset.dl;
      list.innerHTML = queueHtml();
      if (key) $(`[data-dl="${key}"]`, list)?.focus();
      const done = library.reduce((sum, c) => sum + c.chapters.length, 0);
      if (shownCount >= 0 && done !== shownCount) { $('#shelf', app).innerHTML = shelfHtml(); $('#shelf-note', app).textContent = shelfNote(); }
      shownCount = done;
    }
    $$('[data-dl]').forEach(el => { if (!el.closest('#queue')) swap(el, dlButton(el.dataset.dl)); });
    $$('[data-dlall]').forEach(el => swap(el, dlAll(el.dataset.dlall, el.dataset.ids.split(','))));
  }

  // ---- downloaded comics: the same pages online and offline, read from disk ----
  const shelfCard = c => `<article class="card"><a class="card-main" href="#/downloads/${c.news_id}">
      <div class="cover"><img src="${esc(coverFor(c.news_id))}" loading="lazy" alt=""></div>
      <div class="card-title">${esc(c.title)}</div><div class="card-meta">${issuesLabel(c.chapters.length)} · ${size(bytesOf(c))}</div></a>
      <button class="remove" type="button" data-delete="${c.news_id}" aria-label="Delete the downloads of ${esc(c.title)}" title="Delete downloads">${icon('trash')}</button></article>`;
  function shelfHtml() {
    if (!library.length) return queue.length ? '' : `<div class="state"><div class="badge">${icon('download')}</div>
        <h2>Nothing downloaded yet</h2><p>Open a comic and press Download on an issue, or Download all. It then opens from here, even without internet.</p>
        <div class="actions"><a class="btn primary" href="#/">Find a comic</a></div></div>`;
    return `<section class="sec"><div class="grid">${library.map(shelfCard).join('')}</div></section>`;
  }
  const shelfNote = () => library.length ? `${comicsLabel(library.length)}, ${size(library.reduce((sum, c) => sum + bytesOf(c), 0))} on this PC. They open with or without internet.` : '';
  function downloadsView() {
    shownCount = library.reduce((sum, c) => sum + c.chapters.length, 0);
    return { title: 'Downloaded', html: `<section class="sec"><h1 tabindex="-1">Downloaded</h1><p class="sub" id="shelf-note">${shelfNote()}</p></section>
      <div id="queue" class="sec">${queueHtml()}</div><div id="shelf" class="sec">${shelfHtml()}</div>` };
  }

  function downloadedComic(n, note = '') {
    const c = localComic(n);
    if (!c) { location.replace('#/downloads'); return { html: '' }; }
    const read = store.get('read', {}), last = store.get('recent', []).find(r => r.news_id == n && localIssue(n, r.chapter_id));
    const go = last ? { id: last.chapter_id, text: `Continue ${issueName(last)}` } : { id: c.chapters[0].id, text: 'Start reading' };
    return { title: c.title, html: `<div class="comic">
        <div class="cover"><img src="${esc(coverFor(n))}" alt=""></div>
        <div>
          <h1 tabindex="-1">${esc(c.title)}</h1>
          <div class="comic-meta"><span>${issuesLabel(c.chapters.length)} downloaded · ${size(bytesOf(c))}</span></div>
          ${note ? `<p class="desc">${esc(note)}</p>` : ''}
          <div class="actions"><a class="btn primary" href="#/read/${n}/${go.id}"><span>${esc(go.text)}</span>${icon('next')}</a>
            ${note || !c.slug ? '' : `<a class="btn" href="#/comic/${esc(c.slug)}">${icon('list')}All issues</a>`}
            <button class="btn" type="button" data-delete="${n}">${icon('trash')}Delete downloads</button></div>
        </div>
      </div>
      <h2>Downloaded issues</h2>
      <div class="chapters">${c.chapters.map(x => `<div class="chapter-row">
        <a class="chapter${read[x.id] ? ' read' : ''}" href="#/read/${n}/${x.id}">
          <span class="tick">${read[x.id] ? `${icon('check')}<span class="sr">Read: </span>` : ''}</span>
          <span class="chapter-title">${esc(x.title)}</span>
          ${last?.chapter_id == x.id ? '<span class="tag now">Reading</span>' : ''}
          <span class="chapter-meta">${x.files.length} pages · ${size(x.bytes)}</span></a>
        <button class="dl" type="button" data-delete="${n}" data-issue="${x.id}" aria-label="Delete the download of ${esc(x.title)}" title="Delete download">${icon('trash')}</button></div>`).join('')}
      </div>` };
  }
  async function deleteDownload(btn) {
    const n = +btn.dataset.delete, id = btn.dataset.issue && +btn.dataset.issue, c = localComic(n);
    if (!c) return;
    const what = id ? localIssue(n, id).title : `all ${issuesLabel(c.chapters.length)} of ${c.title}`;
    if (!confirm(`Delete the download of ${what}?\n\nYou can download it again later.`)) return;
    if (!id) cancelDownloads(q => q.n == n);
    try { await disk.remove(n, id || undefined); toast('Download deleted'); }
    catch { toast('Couldn’t delete it. Close anything using the files and try again.'); }
    await loadLibrary();
    route();
  }

  // The same shape the site's reader page gives, built from the issues on disk.
  function localData(n, id) {
    const c = localComic(n), i = c.chapters.findIndex(x => x.id == id), link = x => x ? `/reader/${n}/${x.id}` : '';
    return { local: true, images: c.chapters[i].files, chapters: [...c.chapters].reverse(), prev: link(c.chapters[i - 1]), next: link(c.chapters[i + 1]),
      post_link: `/${c.slug}.html`, post_title: c.title, post_poster: '' };
  }

  // Issue titles repeat the comic's name ("Absolute Batman (2024-) #1"); on its card, "#1" is enough.
  const issueName = r => (r.title && r.chapter.startsWith(r.title) && r.chapter.slice(r.title.length).trim()) || r.chapter;
  const SHOWN = 6;  // one row of "Continue reading"; the rest sit behind "Show all"
  function continueSection(recent) {
    return `<section class="sec"><div class="head"><h1 tabindex="-1">Continue reading</h1><span class="count-label">${comicsLabel(recent.length)}</span></div>
      <div class="grid">${recent.map((r, i) => `
        <article class="card"${i >= SHOWN ? ' hidden' : ''}>
          <a class="card-main" href="#/read/${r.news_id}/${r.chapter_id}">
            <div class="cover"><img src="${esc(coverFor(r.news_id, r.poster))}" referrerpolicy="no-referrer" loading="lazy" alt=""></div>
            <div class="card-title">${esc(r.title)}</div>
            <div class="card-meta">${esc(issueName(r))}${r.page > 0 ? ` · page ${r.page + 1}` : ''}</div>
          </a>
          ${r.slug ? `<a class="link" href="#/comic/${esc(r.slug)}">All issues</a>` : ''}
          <button class="remove" type="button" data-remove="${esc(r.news_id)}" aria-label="Remove ${esc(r.title)} from Continue reading" title="Remove">${icon('close')}</button>
        </article>`).join('')}</div>
      ${recent.length > SHOWN ? `<div class="more"><button class="btn" type="button" data-showall>Show all ${recent.length}</button></div>` : ''}</section>`;
  }

  // Cover cards as the site lays them out on its homepage and comic pages.
  function posters(root, selector) {
    const seen = new Set();
    return $$(`${selector} a.poster`, root).map(a => {
      const img = $('img', a), slug = slugOf(a.getAttribute('href'));
      return { slug, title: $('.poster__title', a)?.textContent.trim() || img?.alt || '',
        cover: img?.dataset.src || img?.getAttribute('src') || '',
        meta: $$('.poster__subtitle li', a).map(li => li.textContent.trim()).filter(Boolean).join(' · ') };
    }).filter(p => p.slug && p.title && !seen.has(p.slug) && seen.add(p.slug));
  }
  const posterCard = p => `<article class="card"><a class="card-main" href="#/comic/${esc(p.slug)}">
      <div class="cover"><img src="${esc(p.cover)}" referrerpolicy="no-referrer" loading="lazy" alt=""></div>
      <div class="card-title">${esc(p.title)}</div><div class="card-meta">${esc(p.meta)}</div></a></article>`;
  const feedSection = (title, note, list) => list.length ? `<section class="sec"><div class="head"><div><h2>${esc(title)}</h2><p class="sub">${esc(note)}</p></div></div>
      <div class="grid">${list.map(posterCard).join('')}</div></section>` : '';

  // Recommendations are what readers of your latest comic also read; new comics come from the homepage.
  const FEED_AGE = 30 * 60 * 1000;
  let feedCache = null;
  async function feed() {
    const recent = store.get('recent', []), last = recent.find(r => r.slug);
    if (feedCache && feedCache.slug === last?.slug && Date.now() - feedCache.time < FEED_AGE) return feedCache;
    const [homeHtml, lastHtml] = await Promise.all([get('/'), last ? get(`/${last.slug}.html`).catch(() => '') : '']);
    const doc = parse(homeHtml);
    const related = posters(parse(lastHtml), '.page__sect.sect--hot');
    const personal = related.length >= 4;
    return feedCache = { slug: last?.slug, time: Date.now(), personal, because: last?.title,
      recommended: personal ? related : posters(doc, '.sect--worth-starting'),
      fresh: posters(doc, '.sect--hot:not(.sect--worth-starting)') };
  }
  function feedHtml(f) {
    const started = new Set(store.get('recent', []).map(r => r.slug));
    const html = feedSection('Recommended', f.personal ? `Because you read ${f.because}` : 'Series worth starting', f.recommended.filter(p => !started.has(p.slug)).slice(0, 12))
      + feedSection('New comics', 'Hot new releases', f.fresh.slice(0, 12));
    return html || `<div class="notice"><p>No recommendations came through: the site's homepage may have changed.</p><button class="btn" type="button" id="retry">${icon('retry')}Try again</button></div>`;
  }
  const feedError = e => e instanceof Challenge
    ? `<div class="notice"><p>To show recommendations and new comics, the site wants a quick security check.</p><button class="btn primary" type="button" id="verify">Open the check</button></div>`
    : `<div class="notice"${isOffline(e) ? ' data-offline' : ''}><p>${isOffline(e) ? `${navigator.onLine ? 'The site isn’t answering' : 'You’re offline'}, so recommendations and new comics can’t load. Downloaded comics still work.` : 'Couldn’t load recommendations and new comics.'}</p><button class="btn" type="button" id="retry">${icon('retry')}Try again</button></div>`
      + (isOffline(e) ? shelfSection() : '');
  const shelfSection = () => library.length ? `<section class="sec"><div class="head"><h2>Downloaded</h2></div><div class="grid">${library.map(shelfCard).join('')}</div></section>` : '';
  const feedSlow = () => `<div class="notice" role="status"><p style="margin:0">Still waiting for the site to answer. Your downloaded comics are ready.</p></div>${shelfSection()}`;
  const skelFeed = () => ['Recommended', 'New comics'].map(t => `<section class="sec"><div class="head"><h2>${t}</h2></div>
      <div class="grid skel" aria-hidden="true">${'<div><div class="sk cover"></div><div class="sk line" style="width:80%"></div><div class="sk line" style="width:50%"></div></div>'.repeat(SHOWN)}</div></section>`).join('');

  function home() {
    // Offline, only what's on this PC can be continued.
    const recent = store.get('recent', []).filter(r => navigator.onLine || localIssue(r.news_id, r.chapter_id));
    const top = recent.length ? continueSection(recent) : !navigator.onLine ? '<section class="sec"><h1 tabindex="-1">You’re offline</h1></section>' : `<section class="sec"><h1 tabindex="-1">Find something to read</h1>
        <p class="sub">Search for a comic, or pick one below. Issues you open show up here, so you can pick up where you left off.</p></section>`;
    const mount = () => {
      let left = false;
      const box = $('#feed');
      const show = html => { if (!left) { box.innerHTML = html; box.removeAttribute('aria-busy'); } };
      // On a slow or dead connection, offer the downloaded comics while the site is still being tried.
      const slow = setTimeout(() => { if (library.length) show(feedSlow()); }, 3000);
      feed().then(f => show(feedHtml(f)), e => show(feedError(e))).finally(() => clearTimeout(slow));
      return () => { left = true; clearTimeout(slow); };
    };
    return { focusSearch: !recent.length && navigator.onLine, mount, html: `${top}<div id="feed" class="sec" aria-busy="true">${skelFeed()}</div>` };
  }

  // One page of the site's own search. It lists 10 comics a page and 10 pages at most.
  async function siteSearch(q, page = 1) {
    const body = new URLSearchParams({ do: 'search', subaction: 'search', story: q });
    const doc = parse(page === 1 ? await get('/index.php?do=search', { method: 'POST', body })
      : await get(`/search/${encodeURIComponent(q.replace(/[\\/]+/g, ' '))}/page/${page}/`));
    const items = $$('.readed', doc).map(el => {
      const a = $('.readed__title a', el), img = $('img', el);
      return a && { slug: slugOf(a.getAttribute('href')), title: a.textContent.trim(), cover: img?.dataset.src || '',
        meta: $$('.readed__meta-item', el).map(x => x.textContent.trim()).join(' · '), desc: $('.readed__info li', el)?.textContent.trim() };
    }).filter(x => x?.slug);
    // The site sometimes puts comics that only mention the words above ones named after them.
    const words = q.toLowerCase().match(/[a-z0-9]+/g) || [];
    const named = r => { const t = r.title.toLowerCase().match(/[a-z0-9]+/g) || []; return words.every(w => t.some(x => x.startsWith(w))); };
    items.sort((a, b) => named(b) - named(a));
    const found = doc.body.textContent.match(/found\s+(\d+)\s+answers/i);
    const pages = Math.max(1, ...$$('.pagination a, .pagination span', doc).map(x => +x.textContent || 0));
    return { items, pages, total: Math.max(items.length, found ? +found[1] : 0) };
  }
  const resultRow = r => `<a class="row" href="#/comic/${esc(r.slug)}">
        <div class="cover"><img src="${esc(r.cover)}" referrerpolicy="no-referrer" loading="lazy" alt=""></div>
        <div class="row-body"><div class="row-title">${esc(r.title)}</div>
          ${r.meta ? `<div class="row-meta">${esc(r.meta)}</div>` : ''}${r.desc ? `<div class="row-desc">${esc(r.desc)}</div>` : ''}</div></a>`;

  // Every comic title on the site, from its sitemap: only needed to fix spelling, and kept for a day.
  let titleIndex = null;
  function comicIndex() {
    return titleIndex ||= (async () => {
      const cache = await caches.open('comic-titles'), key = '/comic-titles.json';
      const saved = await cache.match(key).then(r => r?.json()).catch(() => null);
      if (saved && Date.now() - saved.time < 24 * 3600 * 1000) return Spelling.buildIndex(saved.slugs);
      const maps = [...(await get('/sitemap.xml')).matchAll(/<loc>([^<]*\/news_pages\d*\.xml)<\/loc>/g)].map(m => new URL(m[1]).pathname);
      const slugs = (await Promise.all(maps.map(m => get(m, { wait: 90 })))).flatMap(Spelling.slugsFromSitemap);
      if (!slugs.length) throw new Error('No comics in the sitemap');
      await cache.put(key, new Response(JSON.stringify({ time: Date.now(), slugs }))).catch(() => {});
      return Spelling.buildIndex(slugs);
    })().catch(e => { titleIndex = null; throw e; });
  }

  async function search(q) {
    searchInput.value = q;
    let used = q, res = await siteSearch(q), better = [];
    // Few or no matches usually means a misspelling, or a name spaced differently from the title.
    if (res.total <= 3) better = await comicIndex().then(ix => Spelling.corrections(ix, q)).catch(() => []);
    if (!res.items.length) for (const s of better) {
      const r = await siteSearch(s);
      if (r.items.length) { res = r; used = s; break; }
    }
    if (!res.items.length) return { title: q, html: `<div class="state">
        <div class="badge">${icon('search')}</div>
        <h1 tabindex="-1">Nothing found for “${esc(q)}”</h1>
        <p>Nothing on the site has a similar name either. Try one main word from the title.</p></div>` };

    const seen = new Set(res.items.map(r => r.slug));
    const status = () => seen.size >= res.total ? '' : page < res.pages ? `Showing ${seen.size} of ${res.total}`
      : `Showing ${seen.size} of ${res.total}. The site lists no more than this, so add a word to narrow it down.`;
    let page = 1;
    const mount = () => {
      let left = false;
      const btn = $('#more', app), label = $('#more-status', app), rows = $('.rows', app);
      btn.addEventListener('click', async () => {
        if (btn.getAttribute('aria-busy')) return;
        btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Loading…';
        try {
          const next = await siteSearch(used, page + 1);
          if (left) return;
          page++;
          const added = next.items.filter(r => !seen.has(r.slug) && seen.add(r.slug));
          const from = rows.children.length;
          rows.insertAdjacentHTML('beforeend', added.map(resultRow).join(''));
          label.textContent = status();
          btn.hidden = page >= res.pages;
          if (btn.hidden) rows.children[from]?.focus({ preventScroll: true });
        } catch (e) {
          if (left) return;
          if (e instanceof Challenge) { app.innerHTML = errorView(e); return; }
          toast("Couldn't load more. Try again.");
        } finally { btn.removeAttribute('aria-busy'); btn.textContent = 'Show more'; }
      });
      return () => { left = true; };
    };
    const note = used !== q ? `<p class="sub">Nothing is called “${esc(q)}”, so these are the matches for “${esc(used)}”.</p>`
      : better.length ? `<p class="sub">Did you mean <a class="inline-link" href="#/search/${encodeURIComponent(better[0])}">${esc(better[0])}</a>?</p>` : '';
    return { title: q, mount, html: `<div class="head"><div><h1 tabindex="-1">Results for “${esc(used)}”</h1>${note}</div><span class="count-label">${comicsLabel(res.total)}</span></div>
      <div class="rows">${res.items.map(resultRow).join('')}</div>
      <div class="more"><span id="more-status" role="status">${status()}</span><button class="btn" type="button" id="more"${res.pages > 1 ? '' : ' hidden'}>Show more</button></div>` };
  }

  async function comic(slug) {
    const saved = library.find(c => c.slug === slug);
    let html;
    try { html = await get(`/${slug}.html`, { wait: saved ? 8 : 25 }); }
    catch (e) {
      if (!saved || !(isOffline(e) || e instanceof Challenge)) throw e;
      return downloadedComic(saved.news_id, 'The site can’t be reached right now, so this shows the issues on this PC.');
    }
    const doc = parse(html), data = pageData(html);
    const title = $('h1', doc)?.textContent.trim() || data.title;
    const chapters = [...(data.chapters || [])].sort((a, b) => a.posi - b.posi);
    const read = store.get('read', {});
    const last = store.get('recent', []).find(r => r.news_id == data.news_id);
    const first = chapters[0];
    const readCount = chapters.filter(c => read[c.id]).length;
    const desc = $('.page__text', doc)?.textContent.trim();
    for (const c of chapters) known.set(String(c.id), { n: data.news_id, id: c.id, slug, title, chapter: c.title, pages: c.pages });
    const actions = [
      last && `<a class="btn primary" href="#/read/${data.news_id}/${last.chapter_id}"><span>Continue ${esc(last.chapter)}</span>${icon('next')}</a>`,
      first && (!last || last.chapter_id != first.id) && `<a class="btn${last ? '' : ' primary'}" href="#/read/${data.news_id}/${first.id}">${last ? 'First issue' : `<span>Start reading</span>${icon('next')}`}</a>`,
      dlAll(data.news_id, chapters.filter(c => !c.broken).map(c => c.id)),
    ].filter(Boolean).join('');
    const pct = chapters.length ? Math.round(readCount / chapters.length * 100) : 0;
    return { title, html: `<div class="comic">
        <div class="cover"><img src="${esc($('meta[property="og:image"]', doc)?.content)}" alt=""></div>
        <div>
          <h1 tabindex="-1">${esc(title)}</h1>
          <div class="comic-meta"><span>${chapters.length} issues · ${readCount} read</span>${readCount ? `<span class="meter" aria-hidden="true"><i style="width:${pct}%"></i></span>` : ''}</div>
          ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
          <div class="actions">${actions}</div>
        </div>
      </div>
      <h2>Issues</h2>
      <div class="chapters">${chapters.map(c => `<div class="chapter-row">
        <a class="chapter${read[c.id] ? ' read' : ''}" href="#/read/${data.news_id}/${c.id}">
          <span class="tick">${read[c.id] ? `${icon('check')}<span class="sr">Read: </span>` : ''}</span>
          <span class="chapter-title">${esc(c.title)}</span>
          ${last && last.chapter_id == c.id ? '<span class="tag now">Reading</span>' : ''}
          ${c.broken ? '<span class="tag warn">Broken</span>' : ''}
          <span class="chapter-meta">${esc(c.pages)} pages · ${esc(c.date)}</span></a>${dlButton(c.id)}</div>`).join('')}
      </div>` };
  }

  let curPage = 0, pageObserver = null;
  async function reader(newsId, chapterId) {
    // A downloaded issue opens from disk. The site is still asked for the full issue list, but only briefly.
    const mine = localIssue(newsId, chapterId);
    let data;
    if (mine && !navigator.onLine) data = localData(newsId, chapterId);
    else try { data = pageData(await get(`/reader/${newsId}/${chapterId}`, { wait: mine ? 5 : 25 })); }
    catch (e) { if (!mine) throw e; data = localData(newsId, chapterId); }
    const images = mine ? mine.files.map(f => fileUrl(newsId, chapterId, f)) : data.images.slice(0, data.pages || data.images.length);
    const current = data.chapters.find(c => c.id == chapterId);
    const prev = readHash(data.prev), next = readHash(data.next);
    const nextChapter = next && data.chapters.find(c => c.id == next.split('/').pop());
    const slug = slugOf(data.post_link);
    known.set(String(chapterId), { n: +newsId, id: +chapterId, slug, title: data.post_title, chapter: current?.title || '' });
    // Reopening the issue you were last on picks up at the page you left.
    const saved = store.get('recent', []).find(r => r.news_id == newsId);
    const resume = saved && saved.chapter_id == chapterId && saved.page > 0 && saved.page < images.length ? saved.page : 0;

    const navBtn = (hash, label, name) => {
      const inner = name === 'prev' ? `${icon('prev')}${label}` : `${label}${icon('next')}`;
      return hash ? `<a class="btn" href="${hash}">${inner}</a>` : `<span class="btn" aria-disabled="true">${inner}</span>`;
    };
    const options = [...data.chapters].reverse().map(c =>
      `<option value="#/read/${newsId}/${c.id}" ${c.id == chapterId ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
    const barHtml = `<div class="rbar">
        <a class="back" href="#/comic/${esc(slug)}" title="${esc(data.post_title)}">${icon('back')}<span>${esc(data.post_title)}</span></a>
        <select class="jump" aria-label="Jump to issue">${options}</select>
        ${navBtn(prev, 'Prev', 'prev')}${navBtn(next, 'Next', 'next')}
        <span class="page-count">Page <span id="page-no">${resume + 1}</span> / ${images.length}</span>
        <div class="seg" role="group" aria-label="Page fit">${FITS.map(([id, name, tip]) =>
          `<button type="button" data-setfit="${id}" aria-pressed="${fit() === id}" aria-label="${name}" title="${tip} (F)">${icon(id)}</button>`).join('')}</div>
        ${dlButton(chapterId)}
      </div>`;
    const end = next
      ? `<p>End of ${esc(current?.title || 'this issue')}</p>
         <div class="actions"><a class="btn primary" href="${next}"><span>Next: ${esc(nextChapter?.title || 'next issue')}</span>${icon('next')}</a></div>`
      : `<p>${data.local ? `That's the last issue of ${esc(data.post_title)} on this PC.` : `You're all caught up on ${esc(data.post_title)}.`}</p>
         <div class="actions"><a class="btn" href="#/comic/${esc(slug)}">${icon('list')}All issues</a></div>`;

    // Runs only if the user is still on this view once it has loaded.
    const mount = () => {
      const read = store.get('read', {}); read[chapterId] = 1; store.set('read', read);
      const entry = { news_id: +newsId, chapter_id: +chapterId, slug, title: data.post_title, poster: data.post_poster || saved?.poster || '', chapter: current?.title || '', page: resume };
      store.set('recent', [entry, ...store.get('recent', []).filter(r => r.news_id != newsId)].slice(0, 40));

      const pageNo = $('#page-no');
      let saveTimer;
      const save = () => {
        const recent = store.get('recent', []), r = recent.find(x => x.news_id == newsId);
        if (r && r.chapter_id == chapterId && r.page !== curPage) { r.page = curPage; store.set('recent', recent); }
      };
      curPage = resume;
      // The page crossing the middle of the window is the one being read.
      pageObserver = new IntersectionObserver(entries => {
        for (const en of entries) if (en.isIntersecting) curPage = +en.target.dataset.i;
        pageNo.textContent = curPage + 1;
        clearTimeout(saveTimer); saveTimer = setTimeout(save, 400);
      }, { rootMargin: '-50% 0px -50% 0px' });
      $$('.pages img', app).forEach(img => pageObserver.observe(img));
      if (resume) { $$('.pages img', app)[resume].scrollIntoView({ block: 'start' }); toast(`Picked up at page ${resume + 1}`); }
      updateProgress();
      return () => { pageObserver.disconnect(); pageObserver = null; clearTimeout(saveTimer); save(); };
    };

    return {
      title: current?.title || data.post_title, reading: true, prev, next, mount, bar: barHtml,
      html: `<h1 class="sr" tabindex="-1">${esc(data.post_title)}: ${esc(current?.title)}</h1>
        <div class="pages">${images.map((src, i) =>
          `<img src="${esc(src)}" loading="${Math.abs(i - resume) < 3 ? 'eager' : 'lazy'}" alt="Page ${i + 1}" data-i="${i}">`).join('')}</div>
        <div class="end">${end}
          <p class="hints"><kbd>←</kbd><kbd>→</kbd> previous / next issue &nbsp;·&nbsp; <kbd>F</kbd> page fit</p></div>`,
    };
  }

  function setFit(id) {
    const anchor = $$('.pages img', app)[curPage];  // keep the page being read in view
    store.set('fit', id);
    document.body.dataset.fit = id;
    $$('[data-setfit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.setfit === id));
    if (anchor) anchor.scrollIntoView({ block: 'start' });
    toast(`Page fit: ${FITS.find(f => f[0] === id)[1]}`);
  }

  function updateProgress() {
    const pages = $('.pages', app);
    if (!pages || !document.body.classList.contains('reading')) return;
    const r = pages.getBoundingClientRect(), total = r.height - innerHeight;
    bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1})`;
  }

  function removeRecent(btn) {
    const card = btn.closest('.card');
    const rest = store.get('recent', []).filter(r => r.news_id != btn.dataset.remove);
    store.set('recent', rest);
    const total = card.parentElement.children.length - 1;
    if (!total) return route();
    const hidden = $('.card[hidden]', card.parentElement), all = $('[data-showall]', app);
    if (hidden) hidden.hidden = false;
    if (all) { if ($('.card[hidden]', card.parentElement)) all.textContent = `Show all ${total}`; else all.parentElement.remove(); }
    const nextFocus = (card.nextElementSibling || card.previousElementSibling)?.querySelector('.card-main');
    card.remove();
    $('.count-label', app).textContent = comicsLabel(total);
    nextFocus?.focus();
    toast('Removed from Continue reading');
  }

  function retryPage(btn) {
    const box = btn.closest('.page-fail'), img = box.previousElementSibling;
    const fresh = img.cloneNode();  // a new element makes the browser request the image again
    fresh.classList.remove('failed');
    fresh.loading = 'eager';
    box.remove();
    img.replaceWith(fresh);
    pageObserver?.observe(fresh);
  }

  // ---- routing ----
  const routes = [
    [/^#\/search\/(.+)$/, q => search(decodeURIComponent(q)), skelRows],
    [/^#\/comic\/(.+)$/, comic, skelComic],
    [/^#\/read\/(\d+)\/(\d+)$/, reader, skelReader],
    [/^#\/downloads$/, downloadsView, () => ''],
    [/^#\/downloads\/(\d+)$/, n => downloadedComic(n), () => ''],
  ];
  let navId = 0, prevHash = null, nextHash = null, cleanup = null;
  async function route() {
    const hash = location.hash || '#/', id = ++navId;
    store.set('route', hash);
    cleanup?.(); cleanup = null;
    prevHash = nextHash = null;
    let view = home, args = [], skeleton = () => '';
    for (const [re, fn, sk] of routes) { const m = hash.match(re); if (m) { view = fn; args = m.slice(1); skeleton = sk; break; } }
    document.body.classList.toggle('reading', view === reader);
    sub.innerHTML = '';
    header.classList.remove('hidden');
    app.setAttribute('aria-busy', 'true');
    app.innerHTML = skeleton();
    scrollTo(0, 0);
    let out;
    try { out = await view(...args); }
    catch (e) { out = { html: errorView(e) }; }
    if (id !== navId) return;  // ignore results of pages the user already left
    document.body.classList.toggle('reading', !!out.reading);
    document.title = out.title ? `${out.title} · The Dreaming` : 'The Dreaming';
    prevHash = out.prev || null; nextHash = out.next || null;
    sub.innerHTML = out.bar || '';
    app.innerHTML = out.html;
    app.removeAttribute('aria-busy');
    cleanup = out.mount?.() || null;
    if (/^#\/downloads/.test(hash)) $('#nav-dl').setAttribute('aria-current', 'page'); else $('#nav-dl').removeAttribute('aria-current');
    showDownloads();
    // Land keyboard and screen reader users at the top of the new view, unless they're typing.
    if (out.focusSearch) searchInput.focus();
    else if (document.activeElement !== searchInput) $('h1', app)?.focus({ preventScroll: true });
  }

  $('#search').addEventListener('submit', e => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (q) location.hash = `#/search/${encodeURIComponent(q)}`;
  });
  $('.skip').addEventListener('click', () => app.focus());
  app.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#retry')) route();
    else if (t.closest('button[data-dl]')) dlClick(t.closest('[data-dl]').dataset.dl);
    else if (t.closest('button[data-dlall]')) dlAllClick(t.closest('[data-dlall]'));
    else if (t.closest('[data-delete]')) deleteDownload(t.closest('[data-delete]'));
    else if (t.closest('[data-forget]')) cancelDownloads(q => q.id == t.closest('[data-forget]').dataset.forget);
    else if (t.closest('[data-resume]')) { paused = ''; showDownloads(); pump(); }
    else if (t.closest('[data-cancelall]')) cancelDownloads(() => true);
    else if (t.closest('#verify')) location.href = '/';  // main.js brings the user back after the check
    else if (t.closest('[data-showall]')) {
      const grid = t.closest('.sec'), first = $('.card[hidden]', grid);
      $$('.card[hidden]', grid).forEach(c => { c.hidden = false; });
      t.closest('.more').remove();
      $('.card-main', first)?.focus();
    }
    else if (t.closest('[data-remove]')) removeRecent(t.closest('[data-remove]'));
    else if (t.closest('[data-reload]')) retryPage(t.closest('[data-reload]'));
  });
  // A page image that fails gets a retry block in its place (error events don't bubble, so capture).
  app.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.closest('.pages') || img.classList.contains('failed')) return;
    img.classList.add('failed');
    img.insertAdjacentHTML('afterend', `<div class="page-fail"><span>Page ${+img.dataset.i + 1} didn't load</span>
      <button class="btn" type="button" data-reload>${icon('retry')}Try again</button></div>`);
  }, true);
  sub.addEventListener('click', e => {
    const b = e.target.closest('[data-setfit]'), d = e.target.closest('button[data-dl]');
    if (b) setFit(b.dataset.setfit);
    if (d) dlClick(d.dataset.dl);
  });
  sub.addEventListener('change', e => { if (e.target.matches('select.jump')) location.hash = e.target.value; });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target.matches?.('input, select, textarea')) {
      if (e.key === 'Escape' && e.target === searchInput && !searchInput.value) searchInput.blur();
      return;
    }
    if (e.key === '/') { e.preventDefault(); searchInput.focus(); searchInput.select(); }
    else if (e.key === 'ArrowLeft' && prevHash) location.hash = prevHash;
    else if (e.key === 'ArrowRight' && nextHash) location.hash = nextHash;
    else if ((e.key === 'f' || e.key === 'F') && document.body.classList.contains('reading')) {
      const i = FITS.findIndex(f => f[0] === fit());
      setFit(FITS[(i + 1) % FITS.length][0]);
    }
  });
  // While reading, the header slides away as you scroll down and returns when you scroll up.
  let lastY = 0, ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      updateProgress();
      const y = scrollY;
      if (Math.abs(y - lastY) < 8) return;
      header.classList.toggle('hidden', document.body.classList.contains('reading') && y > lastY && y > 160);
      lastY = y;
    });
  }, { passive: true });
  addEventListener('mousemove', e => { if (e.clientY < 56) header.classList.remove('hidden'); }, { passive: true });
  addEventListener('hashchange', route);
  addEventListener('online', () => {
    if (paused === 'offline') paused = '';
    pump();
    if ($('[data-offline]', app)) route();
  });
  addEventListener('offline', () => toast('You’re offline. Downloaded comics still work.'));

  if (!location.hash && store.get('route')) history.replaceState(null, '', store.get('route'));
  // Drops title lists saved by older versions, and the site's own leftovers.
  caches.keys().then(ks => ks.filter(k => k !== 'comic-titles').forEach(k => caches.delete(k))).catch(() => {});
  loadLibrary().then(() => { route(); pump(); });
})();
