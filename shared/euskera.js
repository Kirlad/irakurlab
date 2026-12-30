const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const DIGRAPHS = new Set(['tx', 'ts', 'tz', 'rr', 'll', 'dd', 'tt', 'ch', 'gu', 'qu']);
const ONSET_PAIRS = new Set([
  'bl', 'br', 'cl', 'cr', 'dl', 'dr', 'fl', 'fr',
  'gl', 'gr', 'kl', 'kr', 'pl', 'pr', 'tl', 'tr'
]);

function isBasqueVowel(ch) {
  return VOWELS.has(ch.toLowerCase());
}

function splitSyllables(word) {
  const clean = word.trim();
  if (!clean) return [];

  const lower = clean.toLowerCase();
  const n = [...clean].length;
  const nuclei = [];
  let i = 0;

  while (i < n) {
    if (isBasqueVowel(lower[i])) {
      const start = i;
      let j = i + 1;
      while (j < n) {
        if (lower[j] === 'h' && j + 1 < n && isBasqueVowel(lower[j + 1])) {
          j++;
          continue;
        }
        if (!isBasqueVowel(lower[j])) break;
        j++;
      }

      const vowelIndexes = [];
      for (let k = start; k < j; k++) {
        if (isBasqueVowel(lower[k])) vowelIndexes.push(k);
      }
      if (vowelIndexes.length === 1) {
        nuclei.push([vowelIndexes[0], vowelIndexes[0] + 1]);
        i = j;
      } else {
        let mainIndexes = vowelIndexes;
        if (lower[vowelIndexes[vowelIndexes.length - 1]] === 'a' &&
            vowelIndexes[vowelIndexes.length - 1] === j - 1 &&
            vowelIndexes.length >= 2) {
          mainIndexes = vowelIndexes.slice(0, -1);
        }

        if (mainIndexes.length >= 3) {
          nuclei.push([mainIndexes[0], mainIndexes[1] + 1]);
          for (let k = 2; k < mainIndexes.length; k++) {
            nuclei.push([mainIndexes[k], mainIndexes[k] + 1]);
          }
        } else if (mainIndexes.length === 2) {
          const first = mainIndexes[0];
          const second = mainIndexes[1];
          const pair = lower[first] + lower[second];
          const hasHiatus = !'iu'.includes(lower[first]) &&
            !'iu'.includes(lower[second]) &&
            pair[0] !== pair[1];
          if (hasHiatus) {
            nuclei.push([first, first + 1]);
            nuclei.push([second, second + 1]);
          } else {
            nuclei.push([first, second + 1]);
          }
        } else if (mainIndexes.length === 1) {
          nuclei.push([mainIndexes[0], mainIndexes[0] + 1]);
        }

        if (mainIndexes !== vowelIndexes) {
          const finalA = vowelIndexes[vowelIndexes.length - 1];
          nuclei.push([finalA, finalA + 1]);
        }
        i = j;
      }
    } else {
      i++;
    }
  }

  if (nuclei.length <= 1) return [clean];

  const cuts = [0];
  for (let k = 0; k < nuclei.length - 1; k++) {
    const [, endPrev] = nuclei[k];
    const [startNext] = nuclei[k + 1];
    const between = [];
    for (let idx = endPrev; idx < startNext; idx++) {
      if (lower[idx] !== 'h') between.push(idx);
    }

    let splitAt;
    if (between.length === 0) {
      splitAt = startNext;
    } else if (between.length === 1) {
      const cIdx = between[0];
      splitAt = lower[cIdx - 1] === 'h' ? cIdx - 1 : cIdx;
    } else {
      const last = between[between.length - 1];
      const prev = between[between.length - 2];
      const pair = lower[prev] + lower[last];
      const trigraph = prev > 0 ? lower[prev - 1] + pair : '';

      if (DIGRAPHS.has(trigraph)) splitAt = prev - 1;
      else if (DIGRAPHS.has(pair) || ONSET_PAIRS.has(pair)) splitAt = prev;
      else splitAt = last;
      if (splitAt > 0 && lower[splitAt - 1] === 'h') splitAt -= 1;
    }

    if (splitAt > cuts[cuts.length - 1] && splitAt < n) cuts.push(splitAt);
  }
  cuts.push(n);

  const parts = [];
  for (let c = 0; c < cuts.length - 1; c++) {
    parts.push(clean.slice(cuts[c], cuts[c + 1]));
  }

  for (let i = 0; i < parts.length - 1; i++) {
    if (parts[i].toLowerCase().endsWith('h')) {
      parts[i] = parts[i].slice(0, -1);
      parts[i + 1] = 'h' + parts[i + 1];
    }
  }

  return parts.filter(Boolean);
}

// Sílabas de una entrada: las del diccionario si las trae; si no, se calculan
function syllablesOf(entry) {
  return entry.syllables && entry.syllables.length ? entry.syllables : splitSyllables(entry.word);
}
