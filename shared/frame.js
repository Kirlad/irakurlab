/* ============================================================
   Marco común: inserta la barra superior (inicio, título, hora).
   Uso:
   <script src="../../shared/frame.js" defer
           data-title="Notas" data-home="../../"></script>
   ============================================================ */
(() => {
  const s = document.currentScript;
  const title = s?.dataset.title || document.title;
  const home = s?.dataset.home || "/";

  const bar = document.createElement("header");
  bar.className = "statusbar";
  bar.innerHTML = `
    <a class="statusbar__home" href="${home}" aria-label="Volver al menú" title="Volver al menú">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg>
    </a>
    <h1 class="statusbar__title"></h1>
    <time class="statusbar__clock" aria-label="Hora actual"></time>`;
  bar.querySelector(".statusbar__title").textContent = title;
  document.body.prepend(bar);

  const clock = bar.querySelector(".statusbar__clock");
  const fmt = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" });
  (function tick() {
    const now = new Date();
    clock.textContent = fmt.format(now);
    clock.dateTime = now.toISOString();
    setTimeout(tick, (60 - now.getSeconds()) * 1000 - now.getMilliseconds());
  })();
})();
