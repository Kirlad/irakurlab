/* Pantalla de ejemplo interactiva: la usan Laguntza y Ezarpen Orokorrak.
   Se dibuja dentro del elemento id="adibidea". */
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.screen { border-radius: 20px; overflow: hidden; border: 1px solid var(--glass-border); background: linear-gradient(160deg, var(--wall-1), var(--wall-2)); }
.bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 4px 8px; background: rgba(0,0,0,.12); font-size: .8125rem; font-weight: 600; }
.bar .home { justify-self: start; }
.bar .gear { justify-self: end; }
.home, .gear { min-height: 32px; width: 40px; padding: 0; border: 0; border-radius: 8px; background: none; }
.home svg { width: 18px; height: 18px; vertical-align: middle; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.screen .row { margin: 16px 8px; }
.tile { display: grid; place-items: center; min-width: 48px; height: 56px; padding: 0 14px; border-radius: 14px; background: #fff; color: #1d2b53; font-size: 1.5rem; font-weight: 700; box-shadow: 0 6px 0 #e8a317, 0 12px 20px rgba(0,0,0,.2); }
.spot[aria-pressed="true"] { outline: 3px solid #e8a317; outline-offset: 2px; }
#explain { min-height: 3em; margin-top: 12px; }
` }));
document.getElementById('adibidea').innerHTML = `
  <p>Sakatu adibideko botoi bat, zertarako den ikusteko.</p>
  <div class="screen">
    <div class="bar">
      <button class="spot home" data-help="Etxea: hasierako orrira itzultzen zara, beste joko bat aukeratzeko."><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg></button>
      <span>Jokoa</span>
      <button class="spot gear" data-help="Ezarpenak: hiztegia eta jokoaren aukerak aldatzeko. Ixteko, sakatu ✕ edo leihotik kanpo.">⚙️</button>
    </div>
    <div class="row">
      <button class="spot" data-help="Silaba kopurua: hitz laburragoak edo luzeagoak aukeratzeko. Joko batzuetan bakarrik dago.">2 silaba ▾</button>
      <button class="spot" id="case" data-help="Letra larriak (AA) edo xeheak (aa). Probatu: adibideko hitza aldatzen da. Joko batzuetan Ezarpenak barruan dago.">AA</button>
      <button class="spot" id="box" data-help="Silabak banatu: hitza osorik, puntuekin (ka·tu·a) edo silaba bakoitza bere koadroan. Probatu. Joko batzuetan bakarrik dago.">▢</button>
    </div>
    <div class="row" id="word"></div>
    <div class="row"><button class="spot primary" data-help="Irudi berria: beste hitz, irudi edo partida bat sortzen du.">✨ Irudi berria</button></div>
  </div>
  <p id="explain" class="help" role="status">Hemen agertuko da azalpena.</p>
`;
(() => {
const spots = document.querySelectorAll('.spot');
let upper = true, mode = 0;
const BOX = ['▢', '·', '▢ ▢'];   // osorik, puntuekin, koadrotan
function paintWord() {
  const syllables = ['ka', 'tu', 'a'].map(part => upper ? part.toUpperCase() : part);
  const texts = mode === 2 ? syllables : [syllables.join(mode === 1 ? '·' : '')];
  document.getElementById('word').replaceChildren(...texts.map(text =>
    Object.assign(document.createElement('span'), { className: 'tile', textContent: text })));
}
paintWord();
spots.forEach(spot => {
  spot.type = 'button';
  spot.setAttribute('aria-pressed', 'false');
  spot.onclick = () => {
    spots.forEach(other => other.setAttribute('aria-pressed', other === spot));
    document.getElementById('explain').textContent = spot.dataset.help;
    if (spot.id === 'box') {
      mode = (mode + 1) % BOX.length;
      spot.textContent = BOX[mode];
      paintWord();
    }
    if (spot.id !== 'case') return;
    upper = !upper;
    spot.textContent = upper ? 'AA' : 'aa';
    paintWord();
  };
});
})();
