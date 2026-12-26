// Where history and downloads are kept. The app used to have another name, so on the first start after an
// update its folder is moved. If that fails (an old copy is still running), the old folder is used for now.
const fs = require('fs');
const path = require('path');

function dataFolder(base, name, oldName, move = fs.renameSync) {
  const now = path.join(base, name), before = path.join(base, oldName);
  if (!fs.existsSync(before)) return now;
  if (fs.existsSync(now)) {
    if (fs.readdirSync(now).length) return now;  // already in use: never overwrite it
    fs.rmdirSync(now);
  }
  try { move(before, now); return now; } catch { return before; }
}

module.exports = { dataFolder };
