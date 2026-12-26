# The Dreaming

A small Windows app (Electron) for reading comics from a website in a clean, ad-free reader, online or downloaded.
The website's address is set in `site.js`.

## Install

Run `The-Dreaming-Setup-<version>.exe`, from the repo's Releases page or `dist`. It works on 64-bit Windows 10 and 11, needs no admin rights and nothing
else installed, and adds desktop and Start menu shortcuts. The installer isn't signed, so Windows may show
"Windows protected your PC": choose **More info**, then **Run anyway**.

Uninstall it from Windows Settings > Apps. That keeps reading history and downloads, which are in
`%APPDATA%\the-dreaming`; delete that folder to remove them too.

## Build the installer

```powershell
npm run dist
```

This writes the installer to `dist`. For a new release, raise `version` in `package.json` first. Running a newer
installer updates the app in place. The build settings are under `build` in `package.json`. Keep `nsis.guid`:
it is how a new installer recognises and updates an older copy, including those installed under the app's first name.

## Setup (to run or change the code)

Needs Node.js. In this folder:

```powershell
npm install
node node_modules\electron\install.js
```

The second command downloads the Electron binary (newer npm skips Electron's install script).

## Run

Double-click the **The Dreaming** shortcut on your desktop, `The Dreaming.bat`, or `npm start`.

To (re)create the desktop shortcut, run `npm run shortcut`. The icon and shortcut are described in
[DESKTOP-SHORTCUT.md](DESKTOP-SHORTCUT.md).

## Use

- **Search** with the box at the top (`/` jumps to it, `Esc` leaves it). Names don't have to be exact:
  "spiderman", "xmen" and "batmn" find Spider-Man, X-Men and Batman, and the page says what it searched
  for instead. **Show more** loads the next 10; the site lists about 100 per search at most.
- **Home** shows "Continue reading" as covers, with the issue and page you were on. Hover a cover
  and click × to remove it. Below it: **Recommended** (what readers of your latest comic also read, or
  "Series worth starting" if you're new) and **New comics** (the site's hot new releases).
- **Comic page**: cover, description, how many issues you've read, and all issues. Read issues get a
  check mark; the one you're on is tagged "Reading".
- **Reader**: all pages in one vertical scroll.
  - The toolbar slides away while you scroll down and comes back when you scroll up or move the
    mouse to the top.
  - `←` / `→` or Prev/Next buttons: previous / next issue. Dropdown: jump to any issue.
  - Page fit (toolbar buttons, or `F` to cycle): **Column**, **Wide** (window width), **Whole page**
    (each page fits the window height). The choice is remembered.
  - The page counter and the bar along the top show how far through the issue you are.
  - Reopening an issue picks up at the page you left.
  - A page that fails to load shows **Try again** in its place.
  - `Ctrl +` / `Ctrl −`: zoom, `Ctrl R`: reload
- **Downloads**, for reading without internet:
  - On a comic page, the arrow at the end of an issue downloads it, and **Download all** gets the rest. The
    reader's toolbar has the same arrow. While an issue downloads, its button shows progress; click it to cancel.
  - **Downloaded**, at the top right of every page, lists your downloaded comics, the queue and the space
    used. It works the same online and offline. Delete one issue or a whole comic there.
  - Downloaded issues always open from this PC. Downloads carry on after a restart, a lost connection or a
    security check.
  - With no internet the app still starts: Home shows what you can continue and what is downloaded.
- The app reopens where you left off.
- If the site asks for a security check, click **Open the check**, pass it, and the app brings you back.

## How it works

The site sits behind Cloudflare, so plain HTTP requests (and image downloads) get `403`. The app is a real Chromium window instead:

1. `main.js` opens the site's `robots.txt`, but answers that one address itself with an empty page. The
   reader gets the site's own origin and opens at once, whether the internet works, is off, or hangs.
2. It then injects `spelling.js` and `reader.js`, which turn that page into the reader UI.
3. `reader.js` fetches site pages same-origin and reads the JSON each page embeds (`window.__DATA__`):
   - Search: `POST /index.php?do=search` → parse `.readed` result blocks
   - More results: `GET /search/<query>/page/<n>/`
   - Home sections: `/` (`.sect--hot`, `.sect--worth-starting`) and the latest comic's "People also read"
   - Comic: `/<id>-<slug>.html` → `chapters` list
   - Chapter: `/reader/<comicId>/<chapterId>` → `images`, `pages`, `prev`, `next`
4. Any other site page loading (i.e. after a security check) sends the window back to the reader.
5. Requests that never answer give up after 25 seconds (sooner when there is a downloaded copy to show).
   `main.js` also removes the site's service worker before opening the reader, because it would show the
   site's "Signal lost" page instead.

Downloads are fetched by `main.js` (3 pages at a time, one issue at a time, with a pause between issues) and
saved in `%APPDATA%\the-dreaming\downloads\<comic id>\<issue id>\`. An issue counts as downloaded only once
every page is saved. The reader shows them through a private `comicfile://` address. The queue is in `localStorage`.

Reading history (`recent` with the page you were on, `read`, last `route`) and the page `fit` live in
the page's `localStorage`, saved in `%APPDATA%\the-dreaming`.
The app had another name at first: on the first start after updating, `data-folder.js` moves that folder here.

### Forgiving search

The site only matches whole words or their beginnings, so a typo finds nothing. When a search returns three
comics or fewer, `spelling.js` compares it with every title on the site (about 36,000, from `sitemap.xml`)
and works out the likely words. No matches: the app searches for those instead. A few: it offers "Did you mean".
The title list is downloaded the first time it's needed and refreshed after a day.

## Files

| File | Purpose |
|------|---------|
| `main.js` | Electron window, injects the reader, handles security checks, offline start and downloads |
| `site.js` | The address of the website the comics come from |
| `data-folder.js` | Moves history and downloads from the folder of the app's first name |
| `preload.js` | The few download commands the reader page may use |
| `downloads.js` | Saves, lists and deletes downloaded issues on disk |
| `reader.js` | The whole reader UI: views, routing, parsing, history |
| `spelling.js` | Fixes misspelled searches. No page code, so it can be tested on its own |
| `test/*.test.js` | Tests for `spelling.js`, `downloads.js` and `data-folder.js`: `npm test` |
| `test/start.e2e.mjs` | Starts the real app with working, missing and hanging internet: `npm run test:start` |
| `design-system/the-dreaming/MASTER.md` | Colours, type, components and interaction rules the UI follows |
| `assets/icon.*` | App icon (`.ico` for Windows, plus PNG and SVG sources) |
| `build/installer.nsh` | Puts updates of old copies in a folder with the current name |
| `tools/build-icon.js` | Draws the icon: `npm run icon` |
| `tools/create-shortcut.js` | Puts a shortcut on the desktop: `npm run shortcut` |
| `DESKTOP-SHORTCUT.md` | The icon, the shortcut and how to rebuild them |
| `The Dreaming.bat` | Double-click launcher |

If the site changes its layout, `pageData()`, `siteSearch()` and `posters()` in `reader.js` are the places to fix.
