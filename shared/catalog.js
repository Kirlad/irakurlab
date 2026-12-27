const catalogScriptUrl = document.currentScript
  ? new URL(document.currentScript.src, window.location.href)
  : new URL('/shared/catalog.js', window.location.href);
const DICTIONARY_INDEX_URL = new URL('dictionaries/katalogoa.json', catalogScriptUrl).href;
const DICTIONARY_BASE_URL = new URL('dictionaries/', catalogScriptUrl).href;

async function loadSupportedDictionaries(appId, fallback = []) {
  try {
    const response = await fetch(DICTIONARY_INDEX_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(response.status);
    const index = await response.json();
    const supported = (index.dictionaries || [])
      .filter(entry => entry.apps && entry.apps.includes(appId))
      .map(entry => ({
        id: entry.id,
        name: entry.name,
        description: entry.description || '',
        url: DICTIONARY_BASE_URL + entry.file,
      }));
    return supported.length ? supported : fallback;
  } catch (error) {
    return fallback;
  }
}
