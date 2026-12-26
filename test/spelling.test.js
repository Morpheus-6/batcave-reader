const test = require('node:test');
const assert = require('node:assert/strict');
const { slugsFromSitemap, buildIndex, corrections } = require('../spelling.js');

const SLUGS = [
  '1-batman-2011', '2-batman-year-one', '3-absolute-batman-2024', '4-batman-and-robin', '5-batmen-of-the-world',
  '6-the-amazing-spider-man-1963', '7-ultimate-spider-man-2024', '8-spider-man-blue', '9-spider-gwen',
  '10-x-men-2024', '11-uncanny-x-men-1963', '12-the-walking-dead-2003', '13-the-walking-dead-deluxe', '14-walking-tall',
  '15-red-robin', '16-wolverine-2020', '17-wolverine-origins', '18-invincible-2003', '19-spider-mans-tangled-web',
  '20-spider-man-kravens-last-hunt-1987', '21-superman-red-son', '22-deadpool-2024', '23-dead-eyes',
];
const index = buildIndex(SLUGS);
const best = q => corrections(index, q)[0];

test('reads comic slugs out of a sitemap and skips other pages', () => {
  const xml = '<url><loc>https://comics.example/10-x-men-2024.html</loc></url><url><loc>https://comics.example/new-comics.html</loc></url>';
  assert.deepEqual(slugsFromSitemap(xml), ['10-x-men-2024']);
});
test('keeps comics whose address contains a slash', () => {
  const xml = '<url><loc>https://comics.example/567-batman-/-superman-worlds-finest.html</loc></url>';
  assert.deepEqual(slugsFromSitemap(xml), ['567-batman-/-superman-worlds-finest']);
});
test('splits a name typed as one word', () => {
  assert.equal(best('spiderman'), 'spider man');
  assert.equal(best('xmen'), 'x men');
});
test('fixes a missing letter, preferring the commoner title word', () => assert.equal(best('batmn'), 'batman'));
test('fixes swapped letters', () => assert.equal(best('wolvreine'), 'wolverine'));
test('fixes a typo in a name typed as one word', () => assert.equal(best('spidermn'), 'spider man'));
test('completes a half-typed name written as one word', () => assert.equal(best('spiderm'), 'spider man'));
test('uses the other words to choose the right fix', () => assert.equal(best('walking ded'), 'walking dead'));
test('joins a name typed as two words', () => assert.equal(best('dead pool'), 'deadpool'));
test('ignores capitals, accents and punctuation', () => assert.equal(best('  BÁTMN! '), 'batman'));
test('drops one word that matches nothing', () => assert.equal(best('invincible zzzzqq'), 'invincible'));
test('offers a possessive without its s, which the site cannot match', () => {
  assert.ok(corrections(index, "kravens last hunt").includes('kraven last hunt'));
});
test('never suggests the query that already failed', () => {
  for (const q of ['batman', 'spider man', 'walking dead']) assert.ok(!corrections(index, q).includes(q));
});
test('gives nothing for gibberish or an empty query', () => {
  assert.deepEqual(corrections(index, 'qqqqzzzzxx'), []);
  assert.deepEqual(corrections(index, ' !! '), []);
});
