// Barra dei comandi dei video integrati (showreel della home e cornice della
// pagina del progetto). Il player di Vimeo gira senza la sua interfaccia
// (`controls: false`, js/vimeo.js): tutto passa da qui con la Player API.
//
// Comandi: play/pausa, timeline a tacche (clic o trascinamento per spostarsi,
// tacche più chiare per la parte già caricata, tempo sotto il puntatore),
// tempo trascorso e durata, audio con volume (il cursore solo con il mouse:
// sul telefono il volume è quello del dispositivo), schermo intero.
// Tasti, quando `shortcuts()` dice di sì: spazio o K play/pausa, frecce
// ±5 secondi, M audio, F schermo intero.
//
// Due stati del video: "anteprima" (parte da solo, muto, in loop) e
// "visione" (con l'audio, senza loop). watch() passa alla visione e riparte
// dall'inizio, preview() torna all'anteprima.

const I = {
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.6v10.8L13.2 8z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 2.8h2.4v10.4H4.2zM9.4 2.8h2.4v10.4H9.4z" fill="currentColor"/></svg>',
  vol: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 5.9h2.6L8 3v10L4.4 10.1H1.8z" fill="currentColor"/><path d="M10.4 5.6a3.4 3.4 0 0 1 0 4.8M12.2 3.8a6 6 0 0 1 0 8.4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  mute: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 5.9h2.6L8 3v10L4.4 10.1H1.8z" fill="currentColor"/><path d="M10.3 5.8l4.4 4.4m0-4.4-4.4 4.4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  fs: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.2V2.5h3.7M9.8 2.5h3.7v3.7M13.5 9.8v3.7H9.8M6.2 13.5H2.5V9.8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  fsOut: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.2 2.5v3.7H2.5M13.5 6.2H9.8V2.5M9.8 13.5V9.8h3.7M2.5 9.8h3.7v3.7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  close: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9-9 9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad = (n) => String(n).padStart(2, "0");
// 75 -> "01:15", 3725 -> "1:02:05"
export const fmt = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
};
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

/**
 * Monta la barra dentro `box`.
 * opts.fsTarget   elemento che va a schermo intero (cornice + barra)
 * opts.hit        area del video: clic = guarda / play-pausa, doppio clic = schermo intero
 * opts.autoHide() se vero, con il video che scorre la barra sparisce dopo un po' di mouse fermo
 * opts.shortcuts() se vero, valgono i tasti
 * opts.onClose    se c'è, in fondo alla barra compare "Chiudi"
 * opts.onChange   chiamata a ogni cambio di stato ({ playing, watching, fs })
 */
export function createControls(box, opts = {}) {
  box.classList.add("vc", "vc-wait");
  box.innerHTML = `
    <div class="vc-track" role="slider" tabindex="-1" aria-label="Posizione nel video" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">
      <i class="vc-buf"></i><i class="vc-done"></i><i class="vc-head"></i>
      <span class="vc-tip" aria-hidden="true">00:00</span>
    </div>
    <div class="vc-row">
      <button class="vc-btn vc-play" type="button" aria-label="Pausa">${I.pause}</button>
      <span class="vc-time"></span>
      <span class="vc-gap"></span>
      <span class="vc-vol">
        <button class="vc-btn vc-mute" type="button" aria-label="Attiva l'audio" aria-pressed="false">${I.mute}</button>
        <input class="vc-range" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume">
      </span>
      <button class="vc-btn vc-fs" type="button" aria-label="Schermo intero">${I.fs}</button>
      ${opts.onClose ? `<button class="vc-btn vc-close" type="button">${I.close}<span>Chiudi</span></button>` : ""}
    </div>`;
  const $ = (s) => box.querySelector(s);
  const track = $(".vc-track"), tip = $(".vc-tip"), time = $(".vc-time");
  const bPlay = $(".vc-play"), bMute = $(".vc-mute"), range = $(".vc-range"), bFs = $(".vc-fs");
  const fsTarget = opts.fsTarget || box;

  let player = null;
  let d = 0, t = 0;                 // durata e tempo mostrato
  let tu = 0, tuAt = 0;              // tempo dell'ultimo timeupdate e quando è arrivato
  let playing = false, buffering = false, seeking = false, muted = true, vol = 1;
  let watching = false, userPaused = false;
  let drag = null;                   // frazione mentre si trascina la testina
  let shownSec = -1;

  const changed = () => opts.onChange?.({ playing, watching, fs: fsElement() === fsTarget });

  /* ─── disegno ─── */
  function render() {
    const p = drag ?? (d ? t / d : 0);
    track.style.setProperty("--p", clamp(p).toFixed(4));
    const sec = Math.floor(drag !== null ? drag * d : t);
    if (sec !== shownSec && player) {
      shownSec = sec;
      time.textContent = `${fmt(sec)} / ${fmt(d)}`;
      track.setAttribute("aria-valuenow", String(sec));
      track.setAttribute("aria-valuetext", `${fmt(sec)} di ${fmt(d)}`);
    }
  }
  function paintPlay() {
    bPlay.innerHTML = playing ? I.pause : I.play;
    bPlay.setAttribute("aria-label", playing ? "Pausa" : "Play");
  }
  function paintMute() {
    const off = muted || vol === 0;
    bMute.innerHTML = off ? I.mute : I.vol;
    bMute.setAttribute("aria-label", off ? "Attiva l'audio" : "Togli l'audio");
    bMute.setAttribute("aria-pressed", String(!off));
    range.value = String(off ? 0 : vol);
    range.style.setProperty("--v", off ? 0 : vol);
  }
  // tra un timeupdate e l'altro (circa 4 al secondo) il tempo va avanti a
  // mano, ma mai più di un secondo oltre l'ultimo dato vero e non mentre il
  // video carica: se no, al timeupdate dopo, il tempo tornerebbe indietro
  (function tick(now) {
    if (player && playing && !buffering && drag === null && d && tuAt) {
      t = Math.min(d, tu + Math.min(1, (now - tuAt) / 1000));
    }
    if (player) render();
    requestAnimationFrame(tick);
  })(performance.now());

  // moneta che gira sopra il video mentre carica (salto nella timeline o
  // video che si ferma a caricare): classe .vc-loading su fsTarget, che
  // contiene la .loader (css/style.css). Compare dopo 150 ms, così i salti
  // dentro la parte già caricata non la fanno lampeggiare; una volta
  // comparsa resta almeno 700 ms (mezzo giro di moneta abbondante), se no
  // con una connessione veloce era solo un guizzo. Se "seeked" non arriva,
  // dopo 8 s si toglie comunque.
  let loadT = 0, hideT2 = 0, seekT = 0, shownAt = 0;
  function paintLoad() {
    const on = buffering || seeking;
    if (on) {
      clearTimeout(hideT2); hideT2 = 0;
      if (shownAt || loadT) return;
      loadT = setTimeout(() => {
        loadT = 0;
        if (!(buffering || seeking)) return;
        shownAt = performance.now();
        fsTarget.classList.add("vc-loading");
      }, 150);
    } else {
      clearTimeout(loadT); loadT = 0;
      if (!shownAt || hideT2) return;
      hideT2 = setTimeout(() => {
        hideT2 = 0; shownAt = 0;
        fsTarget.classList.remove("vc-loading");
      }, Math.max(0, 700 - (performance.now() - shownAt)));
    }
  }
  function seekDone() { seeking = false; clearTimeout(seekT); paintLoad(); }

  /* ─── prima del player: i fermi immagine fanno avanzare la timeline ─── */
  function idle(p, label) {
    if (player) return;
    track.style.setProperty("--p", clamp(p).toFixed(4));
    if (time.textContent !== label) time.textContent = label;
  }

  /* ─── azioni ─── */
  const call = (fn) => (player ? fn().catch(() => {}) : Promise.resolve());
  function play() {
    userPaused = false;
    // finito il video (senza loop), play riparte dall'inizio
    if (d && t >= d - 0.25) seek(0);
    call(() => player.play());
  }
  function pause() { userPaused = true; call(() => player.pause()); }
  const toggle = () => (playing ? pause() : play());
  function seek(sec) {
    if (!d) return;
    t = tu = clamp(sec, 0, Math.max(0, d - 0.1));
    tuAt = 0; // fermo finché il player non conferma con un timeupdate
    render();
    if (!player) return;
    seeking = true; paintLoad();
    clearTimeout(seekT); seekT = setTimeout(seekDone, 8000);
    call(() => player.setCurrentTime(t));
  }
  async function setMuted(m) {
    muted = m;
    paintMute();
    await call(() => player.setMuted(m));
    if (!m) await call(() => player.setVolume(vol || 1));
    // lo stato vero lo dice il player (sul telefono l'audio può essere rifiutato)
    if (player) muted = await player.getMuted().catch(() => m);
    paintMute();
  }
  // visione: con l'audio, dall'inizio, senza loop
  function watch() {
    if (!player) return;
    watching = true;
    box.classList.add("vc-watching");
    call(() => player.setLoop(false));
    seek(0);
    play();
    setMuted(false);
    changed();
  }
  // anteprima: muta e in loop, riparte da sola
  function preview() {
    if (!player) return;
    watching = false;
    box.classList.remove("vc-watching");
    call(() => player.setLoop(true));
    setMuted(true);
    changed();
  }
  async function toggleFs() {
    if (fsElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      return;
    }
    const req = fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen;
    if (req) {
      try { await req.call(fsTarget); return; } catch { /* sotto: quello del video */ }
    }
    // iPhone: niente schermo intero sugli elementi, solo sul video (nativo, con i suoi comandi)
    call(() => player.requestFullscreen());
  }

  /* ─── barra che si nasconde a mouse fermo ─── */
  let hideT = 0;
  function wake() {
    box.classList.remove("vc-off");
    fsTarget.classList.remove("vc-idle");
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      if (!opts.autoHide?.() || !playing || drag !== null) return;
      if (box.matches(":hover") || box.contains(document.activeElement)) return wake();
      box.classList.add("vc-off");
      fsTarget.classList.add("vc-idle");
    }, 2600);
  }

  /* ─── eventi della barra ─── */
  bPlay.addEventListener("click", () => { if (!watching && muted) watch(); else toggle(); });
  bMute.addEventListener("click", () => {
    // togliere il muto all'anteprima vale come "guarda", ma senza ripartire
    if (muted && !watching) { watching = true; box.classList.add("vc-watching"); call(() => player.setLoop(false)); changed(); }
    const off = muted || vol === 0;
    if (vol === 0) vol = 1;
    setMuted(!off);
  });
  range.addEventListener("input", () => {
    vol = Number(range.value);
    range.style.setProperty("--v", vol);
    call(() => player.setVolume(vol));
    if (vol > 0 && muted) setMuted(false);
    else paintMute();
  });
  bFs.addEventListener("click", toggleFs);
  if (opts.onClose) $(".vc-close").addEventListener("click", () => opts.onClose());

  // timeline: clic o trascinamento, tempo sotto il puntatore
  const frac = (e) => {
    const r = track.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width);
  };
  const showTip = (f) => {
    tip.textContent = fmt(f * d);
    track.style.setProperty("--h", f.toFixed(4));
  };
  track.addEventListener("pointerdown", (e) => {
    if (!player || !d || e.button > 0) return;
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    drag = frac(e);
    showTip(drag);
    track.classList.add("tip");
    render();
  });
  track.addEventListener("pointermove", (e) => {
    if (!player || !d) return;
    const f = frac(e);
    if (drag !== null) { drag = f; render(); }
    if (drag !== null || e.pointerType === "mouse") { showTip(f); track.classList.add("tip"); }
  });
  const endDrag = (e, commit) => {
    if (drag === null) return;
    const f = drag;
    drag = null;
    if (commit) seek(f * d);
    if (e.pointerType !== "mouse") track.classList.remove("tip");
  };
  // il rilascio conta dove avviene, anche se nel mezzo non è arrivato nessun movimento
  track.addEventListener("pointerup", (e) => { if (drag !== null) drag = frac(e); endDrag(e, true); });
  track.addEventListener("pointercancel", (e) => endDrag(e, false));
  track.addEventListener("pointerleave", () => { if (drag === null) track.classList.remove("tip"); });
  track.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -5, ArrowRight: 5, PageDown: -d / 10, PageUp: d / 10 }[e.key];
    if (step) { e.preventDefault(); seek(t + step); }
    else if (e.key === "Home") { e.preventDefault(); seek(0); }
    else if (e.key === "End") { e.preventDefault(); seek(d); }
  });

  // area del video. Il secondo clic di un doppio clic non conta: il doppio
  // clic manda a schermo intero e il video resta com'era dopo il primo
  let lastPointer = "mouse";
  if (opts.hit) {
    opts.hit.addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; });
    opts.hit.addEventListener("click", (e) => {
      if (!player || e.detail > 1) return;
      // al tocco, a barra nascosta, il primo tocco la fa solo ricomparire
      if (lastPointer !== "mouse" && box.classList.contains("vc-off")) { wake(); return; }
      if (!watching) watch(); else toggle();
      wake();
    });
    opts.hit.addEventListener("dblclick", () => { if (player && lastPointer === "mouse") toggleFs(); });
  }
  fsTarget.addEventListener("pointermove", wake, { passive: true });

  // tasti
  addEventListener("keydown", (e) => {
    if (!player || !opts.shortcuts?.() || e.ctrlKey || e.metaKey || e.altKey) return;
    const tgt = e.target instanceof Element ? e.target : null;
    if (tgt?.closest("input, textarea, select, [contenteditable]")) return;
    const onControl = tgt?.closest("button, a, [role=slider]");
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((k === " " && !onControl) || k === "k") { e.preventDefault(); if (!watching) watch(); else toggle(); }
    else if ((k === "ArrowLeft" || k === "ArrowRight") && !tgt?.closest("[role=slider]")) { e.preventDefault(); seek(t + (k === "ArrowLeft" ? -5 : 5)); }
    else if (k === "m") bMute.click();
    else if (k === "f") toggleFs();
    else return;
    wake();
  });

  const onFs = () => {
    const on = fsElement() === fsTarget;
    bFs.innerHTML = on ? I.fsOut : I.fs;
    bFs.setAttribute("aria-label", on ? "Esci dallo schermo intero" : "Schermo intero");
    wake();
    changed();
  };
  document.addEventListener("fullscreenchange", onFs);
  document.addEventListener("webkitfullscreenchange", onFs);

  /* ─── collegamento al player ─── */
  async function attach(p) {
    player = p;
    box.classList.remove("vc-wait");
    track.tabIndex = 0;
    const [dur, pz, m, v] = await Promise.all([
      p.getDuration().catch(() => 0), p.getPaused().catch(() => false),
      p.getMuted().catch(() => true), p.getVolume().catch(() => 1),
    ]);
    d = dur; playing = !pz; muted = m; vol = m ? 1 : v || 1;
    track.setAttribute("aria-valuemax", String(Math.floor(d)));
    p.on("timeupdate", (e) => {
      d = e.duration || d;
      if (drag !== null) return;
      t = tu = e.seconds;
      tuAt = performance.now();
    });
    p.on("progress", (e) => track.style.setProperty("--b", clamp(e.percent || 0).toFixed(4)));
    p.on("seeked", (e) => { seekDone(); if (drag === null) { t = tu = e.seconds; tuAt = performance.now(); } });
    p.on("play", () => { playing = true; paintPlay(); wake(); changed(); });
    p.on("playing", () => { playing = true; buffering = false; tuAt = performance.now(); box.classList.remove("vc-buffering"); paintLoad(); paintPlay(); });
    p.on("pause", () => { playing = false; tuAt = 0; paintPlay(); wake(); changed(); });
    p.on("ended", () => { playing = false; t = d; paintPlay(); wake(); changed(); });
    p.on("bufferstart", () => { buffering = true; tuAt = 0; box.classList.add("vc-buffering"); paintLoad(); });
    p.on("bufferend", () => { buffering = false; box.classList.remove("vc-buffering"); paintLoad(); });
    shownSec = -1;
    paintPlay(); paintMute(); render(); changed();
  }

  return {
    el: box, idle, attach, watch, preview, play, pause, toggle, wake,
    get playing() { return playing; },
    get watching() { return watching; },
    get userPaused() { return userPaused; },
  };
}
