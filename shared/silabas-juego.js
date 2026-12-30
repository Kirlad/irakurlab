// Funciones compartidas: silabas-juego.js
function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

function pick() {
  const list = state.count === 'all'
    ? Object.values(dict).flat()
    : dict[state.count];
  if (!list || !list.length) return null;
  let entry;
  let attempts = 0;
  do {
    entry = normalizeEntry(list[Math.floor(Math.random() * list.length)]);
    attempts++;
  } while (current && entry.word === current.word && list.length > 1 && attempts < 10);
  const n = state.count === 'all'
    ? Object.keys(dict).map(Number).find(count => dict[count].some(raw => normalizeEntry(raw).word === entry.word))
    : state.count;
  return { ...entry, n };
}

function pickSimilar(target) {
  const list = dict[target.n];
  const length = target.word.length;
  const first = target.word[0];
  const entries = list.map(normalizeEntry);
  const fits = (entry, sameFirst) => entry.word !== target.word && Math.abs(entry.word.length - length) <= 2 && (!sameFirst || entry.word[0] === first);

  let near = entries.filter(entry => fits(entry, true));
  if (near.length < SIMILAR_POOL) near = entries.filter(entry => fits(entry, false));
  if (near.length < SIMILAR_POOL) near = entries.filter(entry => entry.word !== target.word);
  if (near.length > MAX_CANDIDATES) near = shuffle(near).slice(0, MAX_CANDIDATES);

  const ranked = near
    .map(entry => ({ entry, d: distance(target.word, entry.word), r: Math.random() }))
    .sort((x, y) => x.d - y.d || x.r - y.r)
    .slice(0, Math.max(SIMILAR_POOL, DECOYS));
  return shuffle(ranked).slice(0, DECOYS).map(x => ({ ...x.entry, n: target.n }));
}
