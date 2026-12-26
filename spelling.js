// Fixes misspelled searches. The site matches whole words or their beginnings only, so "spiderman",
// "xmen" and "batmn" find nothing there. This compares the query with every comic title on the site
// (its sitemap) and works out what to search for instead. Injected before reader.js by main.js; no DOM.
(() => {
  const wordsOf = s => String(s).normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().match(/[a-z0-9]+/g) || [];

  const slugsFromSitemap = xml => [...xml.matchAll(/<loc>https?:\/\/[^<\/]+\/(\d+-[^<]+)\.html<\/loc>/g)].map(m => m[1]);

  function buildIndex(slugs) {
    const titles = slugs.map(s => wordsOf(s.replace(/^\d+-/, '')));
    const vocab = new Set(), pairs = new Set();  // pairs: neighbours typed as one word, "spider man" -> "spiderman"
    for (const t of titles) t.forEach((w, i) => { vocab.add(w); if (i) pairs.add(t[i - 1] + w); });
    return { titles, vocab, pairs };
  }

  // Edits needed to turn a into b, counting two swapped letters as one. Gives up above max.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let before = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let low = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2] + 1);
        row.push(d);
        low = Math.min(low, d);
      }
      if (low > max) return max + 1;
      before = prev; prev = row;
    }
    return prev[b.length];
  }

  // Title words (or joined neighbours) a typed word could mean, each with a cost: 0 is exact.
  function meanings(index, word) {
    const max = word.length < 3 ? 0 : word.length < 6 ? 1 : 2;
    const search = (set, extra) => {
      const found = new Map();
      for (const w of set) {
        const d = distance(word, w, max);
        if (d && word.length >= 5 && w.startsWith(word)) found.set(w, 0.5);  // half-typed
        else if (d <= max) found.set(w, d + extra);
      }
      return found;
    };
    return { words: search(index.vocab, 0), pairs: search(index.pairs, 0.5) };
  }

  // Up to three queries worth trying instead of q, best first. Never returns q itself.
  function corrections(index, q) {
    const typed = wordsOf(q);
    if (!typed.length) return [];
    const combos = new Map();  // corrected query -> { cost, missed words, count of titles it fits }
    collect(index, typed, 0, combos);
    typed.forEach((w, i) => {  // "dead pool" typed for Deadpool
      if (i && index.vocab.has(typed[i - 1] + w)) collect(index, [...typed.slice(0, i - 1), typed[i - 1] + w, ...typed.slice(i + 1)], 0.5, combos);
    });
    // Fixes that keep every typed word come first; then common titles win close calls: "batmn"
    // means Batman, not Batmen.
    const score = c => c.missed * 100 + c.cost - 0.25 * Math.log2(c.count);
    const ranked = [...combos].sort((a, b) => score(a[1]) - score(b[1])).map(([text]) => text);
    const original = typed.join(' '), result = [];
    for (const text of ranked.slice(0, 3)) {
      // Titles write "Kraven's", which the site reads as "kraven", so offer it without the s.
      const bare = text.replace(/\b([a-z]{4,})s\b/g, '$1');
      for (const t of text === original ? [bare] : [text, bare]) if (t !== original && !result.includes(t)) result.push(t);
    }
    return result.slice(0, 3);
  }

  // Finds, for every title, the closest reading of the typed words, and adds it to combos.
  function collect(index, typed, extra, combos) {
    const options = typed.map(w => meanings(index, w));
    for (const title of index.titles) {
      let cost = extra, missed = 0;
      const out = [];
      for (const o of options) {
        let best = null;
        title.forEach((w, i) => {
          const one = o.words.get(w), two = i ? o.pairs.get(title[i - 1] + w) : undefined;
          if (one !== undefined && (!best || one < best.cost)) best = { cost: one, text: w };
          if (two !== undefined && (!best || two < best.cost)) best = { cost: two, text: `${title[i - 1]} ${w}` };
        });
        if (best) { cost += best.cost; out.push(best.text); } else missed++;
      }
      if (missed > typed.length / 2 || missed > 1 || !out.length) continue;
      const key = out.join(' '), c = combos.get(key);
      if (c) c.count++; else combos.set(key, { cost, missed, count: 1 });
    }
  }

  const api = { slugsFromSitemap, buildIndex, corrections };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Spelling = api;
})();
