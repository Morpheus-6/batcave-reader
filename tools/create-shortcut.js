// Puts a "The Dreaming" shortcut, with the comic icon, on the Windows desktop.
// Run: npm run shortcut   (run it again after moving this folder)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const electron = path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe');
const icon = path.join(root, 'assets', 'icon.ico');

const fail = msg => { console.error(msg); process.exit(1); };
if (process.platform !== 'win32') fail('Desktop shortcuts are only made on Windows.');
if (!fs.existsSync(electron)) fail('Electron is not installed yet: run "npm install" first.');
if (!fs.existsSync(icon)) fail('assets/icon.ico is missing: run "npm run icon" first.');

// The shortcut starts Electron directly (no console window flashes up, unlike the .bat).
const quote = s => `'${s.replace(/'/g, "''")}'`;  // PowerShell single-quoted string
const script = `
$ProgressPreference = 'SilentlyContinue'
$desktop = [Environment]::GetFolderPath('Desktop')
$link = Join-Path $desktop 'The Dreaming.lnk'
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$s.TargetPath = ${quote(electron)}
$s.Arguments = ${quote(`"${root}"`)}
$s.WorkingDirectory = ${quote(root)}
$s.IconLocation = ${quote(`${icon},0`)}
$s.Description = 'Read comics in The Dreaming'
$s.Save()
Write-Output $link`;
const link = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
console.log(`Shortcut created: ${link}`);
