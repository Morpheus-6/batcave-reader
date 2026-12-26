# Desktop shortcut and app icon

<img src="assets/icon.png" width="128" alt="The Dreaming icon: a blue crescent moon and white stars over an open white comic book, on a black tile">

Double-click **The Dreaming** on your desktop to open the app. The same icon shows on the
shortcut, the taskbar and the window's title bar.

## The icon

- **What it shows:** a blue crescent moon with white stars, rising over an open comic book whose white pages
  are split into panels. Dreams above, comics below.
- **Behind it:** a rounded tile that fades from midnight blue to black.
- **Colours:** blue, white and black, the same as the app's theme.
- **Small sizes:** 16 to 32px use a simpler drawing (a larger moon and book, no stars or panels), so it still
  reads in a list view or the system tray. The app's header uses the same simple shapes.
- It's an original drawing, not artwork from any comic or publisher.

## Files

| File | What it is |
|------|------------|
| `assets/icon.ico` | The Windows icon: 16, 20, 24, 32, 40, 48, 64, 128 and 256px in one file |
| `assets/icon.png` | 256px PNG of the full design |
| `assets/icon.svg` | The full design as a vector (used for 40px and up) |
| `assets/icon-small.svg` | The simplified design (used for 16-32px) |
| `tools/build-icon.js` | Draws the icon and writes all four files above |
| `tools/create-shortcut.js` | Puts the shortcut on the desktop |

## Commands

```powershell
npm run shortcut
```

Creates, or replaces, `The Dreaming.lnk` on your desktop. Run it again after you move this
folder, since the shortcut points at this folder's full path.

```powershell
npm run icon
```

Redraws the icon files. Change the drawing in `tools/build-icon.js` (colours are in the `C` object
at the top), run this, then run `npm run shortcut` so the shortcut picks up the new icon.

## What the shortcut runs

| Field | Value |
|-------|-------|
| Target | `node_modules\electron\dist\electron.exe` in this folder |
| Arguments | this folder's path, so Electron opens the app in it |
| Start in | this folder |
| Icon | `assets\icon.ico` |

It starts Electron directly instead of going through `The Dreaming.bat`, so no console window
flashes up. Both start the same app.

## If you use the installer

The installer makes its own shortcut with the same name and icon, pointing at the installed app. On this PC it
replaces the one from `npm run shortcut`. Run that command again to go back to the version in this folder.

## Troubleshooting

- **The shortcut does nothing:** `node_modules` is missing. Run `npm install`, then
  `node node_modules\electron\install.js` (see the README).
- **The shortcut has an old or blank icon:** Windows caches icons. Run `ie4uinit.exe -show`, or sign
  out and back in.
- **Pinning to the taskbar:** right-click the desktop shortcut and choose *Pin to taskbar*. Pinning
  the running window instead may pin plain Electron.
