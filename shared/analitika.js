/* Envía las estadísticas al Worker de Cloudflare (carpeta cloudflare/).
   Cada juego apunta en window.ak: ['read' | 'hit', cantidad, diccionario].
   Para desactivarlas: deja ENDPOINT vacío. */
(() => {
  const ENDPOINT = 'https://irakurlab-stats.xabier-kirlad.workers.dev';   // p. ej. 'https://irakurlab-stats.xabier-kirlad.workers.dev'
  const app = location.pathname.match(/\/apps\/([^/]+)\//)?.[1] ?? 'ataria';
  // Herramientas que no son juegos: no cuentan
  window.AK_ENDPOINT = ENDPOINT;   // lo lee la app Estatistikak
  if (!ENDPOINT || ['behatzailea', 'estatistikak'].includes(decodeURIComponent(app))) return;

  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  let visitor = document.cookie.match(/(?:^|; )ak_v=([^;]+)/)?.[1] || id();
  document.cookie = `ak_v=${visitor}; max-age=31536000; path=/irakurlab; SameSite=Lax`;
  let session = id();
  try { session = sessionStorage.getItem('ak_s') || session; sessionStorage.setItem('ak_s', session); } catch (e) {}

  let queue = [];
  const add = ([type, value, dict]) => queue.push({ type, value, dict: dict || '' });
  (window.ak || []).forEach(add);
  window.ak = { push: add };

  // Tiempo: solo mientras la pestaña está visible
  let since = document.hidden ? 0 : Date.now();
  function flush() {
    if (since) {
      const seconds = Math.round((Date.now() - since) / 1000);
      if (seconds) { add(['time', seconds]); since = Date.now(); }
    }
    while (queue.length) {
      navigator.sendBeacon(ENDPOINT + '/e', JSON.stringify({ app: decodeURIComponent(app), visitor, session, events: queue.splice(0, 40) }));
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { flush(); since = 0; } else since = Date.now();
  });
  addEventListener('pagehide', () => { flush(); since = 0; });
  addEventListener('pageshow', () => { since ||= Date.now(); });
  setInterval(flush, 30000);
})();
