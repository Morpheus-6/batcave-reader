const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { dataFolder } = require('../data-folder.js');

function setup(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'dreaming-data-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const make = (name, file = 'Local Storage/history', text = name) => {
    const f = path.join(base, name, file);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  };
  return { base, make, read: (name, file = 'Local Storage/history') => fs.readFileSync(path.join(base, name, file), 'utf8') };
}

test('moves everything from the old folder', t => {
  const { base, make, read } = setup(t);
  make('old'); make('old', 'downloads/7/71/001.webp', 'page');
  assert.equal(dataFolder(base, 'new', 'old'), path.join(base, 'new'));
  assert.equal(read('new'), 'old');
  assert.equal(read('new', 'downloads/7/71/001.webp'), 'page');
  assert.ok(!fs.existsSync(path.join(base, 'old')));
});
test('uses the new folder on a PC that never had the old app', t => {
  const { base } = setup(t);
  assert.equal(dataFolder(base, 'new', 'old'), path.join(base, 'new'));
});
test('moves over an empty new folder', t => {
  const { base, make, read } = setup(t);
  make('old'); fs.mkdirSync(path.join(base, 'new'));
  dataFolder(base, 'new', 'old');
  assert.equal(read('new'), 'old');
});
test('never overwrites data already in the new folder', t => {
  const { base, make, read } = setup(t);
  make('old'); make('new');
  assert.equal(dataFolder(base, 'new', 'old'), path.join(base, 'new'));
  assert.equal(read('new'), 'new');
  assert.equal(read('old'), 'old');
});
test('keeps using the old folder when it cannot be moved yet', t => {
  const { base, make, read } = setup(t);
  make('old');
  const locked = () => { throw Object.assign(new Error('in use'), { code: 'EBUSY' }); };
  assert.equal(dataFolder(base, 'new', 'old', locked), path.join(base, 'old'));
  assert.equal(read('old'), 'old');
});
