/* Código común de todas las apps. Se carga en <head>, antes del script de cada app.
   Una app puede sustituir cualquier función declarando otra con el mismo nombre. */
const $ = id => document.getElementById(id);
const PICTURES_DIR = '../../shared/pictures/';
const pictureUrl = (word, size) => PICTURES_DIR + encodeURIComponent(word) + '-' + size + '.jpeg';

// Recupera el estado guardado y devuelve la función que lo guarda
function loadState(key, state) {
  try { Object.assign(state, JSON.parse(localStorage.getItem(key))); } catch (e) {}
  return () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} };
}

// Mayúsculas / minúsculas
const caseText = (text, upper) => upper ? text.toUpperCase() : text;
function paintCase(upper, id = 'caseBtn') { $(id).textContent = upper ? 'AA' : 'aa'; }
function toggleCase(state, save) { state.upper = !state.upper; save(); }

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function setStatus(text) {
  for (const id of ['status', 'dictStatus']) {
    if (!$(id)) continue;
    $(id).textContent = text || '';
    $(id).hidden = !text;
  }
}

const dictionaryCache = {};
async function loadDictionary(entry) {
  if (!dictionaryCache[entry.url]) {
    let response = await fetch(entry.url).catch(() => null);
    if (!response?.ok) response = await fetch(entry.url, { cache: 'reload' });
    if (!response.ok) throw new Error(response.status);
    dictionaryCache[entry.url] = await response.json();
  }
  return dictionaryCache[entry.url];
}

// Botón ⚙️ y ventana de Ezarpenak: se activan solos si la página tiene #modal
const gear = Object.assign(document.createElement('button'), { id: 'gear', type: 'button', textContent: '⚙️', title: 'Ezarpenak' });
gear.setAttribute('aria-label', 'Ezarpenak');
function toggleModal(open) {
  $('modal').hidden = !open;
  document.querySelector('main').inert = open;
  document.body.classList.toggle('modal-open', open);
  (open ? $('close') : gear).focus();
}
document.addEventListener('DOMContentLoaded', () => {
  if (!$('modal')) return;
  // Las apps con su propia gestión de ventanas asignan gear.onclick y no tienen #close
  if ($('close')) {
    gear.onclick ||= () => toggleModal(true);
    $('close').onclick = () => toggleModal(false);
    $('modal').onclick = e => { if (e.target === $('modal')) toggleModal(false); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').hidden) toggleModal(false); });
  }
  const clock = document.querySelector('.statusbar__clock');
  const end = document.createElement('div');
  end.className = 'bar-end';
  clock.before(end);
  end.append(gear, clock);
});

function normalizeWord(raw) {
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && raw.length) return String(raw[0]);
  if (raw && typeof raw === 'object') return String(raw.word || '');
  return '';
}

function flattenDictionary(source) {
  const words = [];
  if (!source || typeof source !== 'object') return words;
  Object.values(source).forEach(group => {
    if (!Array.isArray(group)) return;
    group.forEach(raw => {
      const word = normalizeWord(raw).trim();
      if (word) words.push(word);
    });
  });
  return [...new Set(words)];
}

async function useDictionary(id) {
  const entry = DICTIONARIES.find(d => d.id === id);
  setStatus('');
  $('count').disabled = true;
  $('generate').disabled = true;
  try {
    dict = await loadDictionary(entry);
    state.dict = id;
    save();
  } catch (e) {
    setStatus('Ezin izan da hiztegia kargatu. Ireki aplikazioa web-zerbitzari baten bidez (ez fitxategi gisa).');
    markDictionary(state.dict);
    if (!dict) return;
  }
  fillCounts();
  $('count').disabled = false;
  $('generate').disabled = false;
  generate();
}

function markDictionary(id) {
  $('dictSelect').value = id;
}

function buildDictionaryList() {
  $('dictSelect').replaceChildren(...DICTIONARIES.map(d =>
    new Option(d.name, d.id, false, d.id === state.dict)
  ));
  $('dictSelect').onchange = () => useDictionary($('dictSelect').value);
}

function showWin() {
  $('winModal').hidden = false;
  document.querySelector('main').inert = true;
  $('replay').focus();
}

function fit(button) {
  button.style.fontSize = '';
  let size = parseFloat(getComputedStyle(button).fontSize);
  while (button.scrollWidth > button.clientWidth + 1 && size > 16) {
    size -= 1;
    button.style.fontSize = size + 'px';
  }
}

function normalizeEntry(raw) {
  if (typeof raw === 'string') return { word: raw, syllables: splitSyllables(raw) };
  if (Array.isArray(raw) && raw.length >= 2) return { word: String(raw[0]), syllables: raw[1].map(String) };
  if (raw && typeof raw === 'object' && raw.word) {
    const word = String(raw.word);
    return { word, syllables: Array.isArray(raw.syllables) ? raw.syllables.map(String) : splitSyllables(word) };
  }
  return { word: '', syllables: [] };
}
