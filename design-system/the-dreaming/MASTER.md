# The Dreaming: design system (master)

The single source of truth for how the reader looks and behaves. `reader.js` implements it; change
this file first when the design changes.

## Context

- **Product**: a personal desktop comic reader (Electron, one window, ~1200x950 default).
- **Use**: long reading sessions, often in low light. The comic pages are the content; the UI
  should get out of their way.
- **Style**: Dark Mode (OLED), from the ui-ux-pro-max style database ("entertainment, low-light,
  eye-strain prevention"). The database had no comic or manga reader product profile, so the
  palette below is our own, not a database match: blue and black, chosen by the owner.
- **Constraints**: the UI is injected into a page on the site's origin, so no web fonts or other
  third-party requests. Plain CSS and JS, no build step.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#05080f` | Page ground: black with a trace of blue |
| `--surface` / `--surface-2` | `#0d1421` / `#152036` | Controls, hover fills, image placeholders |
| `--line` / `--line-2` | `#1c2940` / `#2f4164` | Dividers / button borders (buttons are identified by their label) |
| `--edge` | `#5a6f98` | Search field and dropdown borders, where the border marks the control (3.7:1 on `--surface`) |
| `--text` | `#eaf1fb` | Body text (17.6:1 on `--bg`) |
| `--dim` | `#9db0cc` | Secondary text (9.1:1 on `--bg`, 7.4:1 on `--surface-2`, so safe for small text) |
| `--acc` | `#4da3ff` | The one accent, blue: primary button, focus ring, progress, selected state (7.6:1 on `--bg`) |
| `--acc-ink` | `#03101f` | Text on accent (7.3:1) |
| `--danger` | `#ff8080` | Broken-chapter tag, failed states |
| `--r-s` / `--r` / `--r-l` | 6 / 10 / 14px | Radius scale; pills only for tags |
| `--ctl` | 40px | Height of every control |
| `--dur` / `--ease` | 160ms / `cubic-bezier(.2,.7,.2,1)` | Hover and colour transitions |

Type: the system UI font (Segoe UI Variable on Windows). Scale 13 / 14 / 15 / 16 / 22 / 28 / 32px,
body line-height 1.5. Spacing is on a 4/8px rhythm.

## Components

- **Header**: sticky. Logo, then the search field (with a `/` shortcut hint). In the reader it
  gains a second row with the reader controls, and slides away while you scroll down; it comes back
  when you scroll up, move the mouse to the top edge, or tab into it.
- **Buttons**: one family. Primary = accent fill, default = surface fill and border, ghost for
  quiet actions. Disabled is a `<span aria-disabled>`, never a focusable link.
- **Cover card** (home): 2:3 cover, title clamped to two lines, chapter and page. The remove
  button is a sibling of the card link, never nested inside it.
- **Home**: Continue reading (one row of 6, then "Show all"), Recommended, New comics (12 each). Section
  titles are 20px with one line under them saying where the picks come from. Continue reading shows
  at once; the other two fill in behind skeletons, and their errors stay in their own box.
- **Download button** (issue rows, reader toolbar, queue): one 40px control that shows its state. Arrow =
  download, ring with a cross = downloading or waiting (click cancels), red retry = failed, check in a circle =
  downloaded (not a button). The state is always in its name too, never colour or shape alone.
- **Downloaded** (header, every page): the button carries a count while downloads are left. The page shows the
  queue first, then covers. Pauses say why and what to do. Deleting always asks first.
- **Offline**: say so once, in place, and always offer the downloaded comics. Never a dead end.
- **Search notes**: when the app searched for something else, one line under the title says so. Never
  swap a query silently. "Show more" is a button with a "Showing 10 of 546" count, not endless scroll.
- **Row** (search): small cover, title, meta, two-line description. One link per row.
- **Chapter row** (comic page): a check mark and hidden "Read:" text for read issues (never colour
  alone), a "Reading" tag on the current issue, a "Broken" tag where the site marks one.
- **Reader**: pages in one vertical scroll with a 2:3 placeholder ratio until each image loads
  (`aspect-ratio: auto 2/3`), so the page doesn't jump. Three fits: Column (max 1000px), Wide (window
  width), Whole page (fits the window height). A 3px progress bar at the top and a page counter in
  the toolbar. A failed page shows a "Try again" block in its place.
- **States**: loading skeletons shaped like the view they replace, shown only after 180ms so fast
  loads don't flash. Empty and error states get an icon, a heading, one sentence and one action.

## Interaction rules

- Every control has hover and press feedback. Linked cards lift 2px and their cover zooms 1.03
  inside its frame. Text links draw an underline on hover.
- Focus: a 2px accent ring on `:focus-visible` everywhere. After each navigation, focus moves to the
  new view's `h1` (unless you are typing in search), so keyboard and screen reader users land at the
  top of the new content.
- `prefers-reduced-motion`: transitions and animations collapse to near-zero, and the lift and zoom
  are removed.
- Keyboard: `/` search, `Esc` leaves search, `←` `→` previous and next issue, `F` cycles the page fit.
- Reading position: the page you are on is saved per comic, and reopening that issue scrolls back
  to it.

## Never

- Emoji or text glyphs as icons (inline SVG only, 2px stroke, `aria-hidden`).
- Interactive elements nested inside links.
- Violet or extra accent colours. Content fading in on scroll.
- Third-party requests (fonts, scripts) from the injected page.
