// Pagina del singolo progetto (progetto.html?p=<slug>), sullo schema di
// donprod.uk/projects: cornice del video, timeline, titolo e cliente grandi,
// crediti, galleria di foto e "Indietro / Avanti". Tutto è costruito da
// PROJECTS di js/data.js. Niente staffe né linee guida attorno al player e
// niente scritte tra le foto (richiesta di Niccolò, 24/11/2026).
import { PROJECTS } from "./data.js";
import { VIMEO, mountInline } from "./vimeo.js";
import { createControls } from "./controls.js";
import { OPEN_KEY, BRACKETS, bindOpen } from "./apri.js";
import { initPill } from "./pill.js";
import { initReveal } from "./reveal.js";
import { initTyping } from "./typing.js";

window.mkaProgetto = true; // ferma il ripiego dell'<head>

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const img = (name) => `img/${name}.jpg`;
const two = (n) => String(n).padStart(2, "0");
const STILL_MS = 4000; // durata di ogni fermo immagine nella cornice

const slug = new URLSearchParams(location.search).get("p");
const k = PROJECTS.findIndex((p) => p.slug === slug);
const main = $("#pj");

if (k < 0) {
  root.classList.remove("pj-enter");
  document.getElementById("fly0")?.remove();
  main.innerHTML = `
    <section class="pj-missing">
      <p class="label">Progetto non trovato</p>
      <h1 class="sec-title">Qui non<br>c'è niente</h1>
      <a class="link-all" href="progetti.html">Tutti i progetti <span aria-hidden="true">&#8599;</span></a>
    </section>`;
} else {
  build(PROJECTS[k]);
}

function build(p) {
  document.title = `${p.title} · MKA Matrioska Creativa`;
  const pos = p.pos || "50% 50%";
  const pic = (name, cls = "", lazy = true) => `<img class="${cls}" src="${img(name)}" alt="" ${lazy ? 'loading="lazy"' : ""} style="object-position:${pos}">`;

  const video = VIMEO.projects[p.slug];
  // la cornice ha la forma del video (--ar), così si vede intero, senza tagli
  const credits = p.credits || [
    ["Cliente", p.client],
    ["Tipo", p.tag],
    ["Produzione", "MKA · Matrioska Creativa"],
  ];
  const prev = PROJECTS[(k - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(k + 1) % PROJECTS.length];

  main.innerHTML = `
  <section class="pj-hero" aria-label="${p.title}" style="--ar:${(video?.ar || 16 / 9).toFixed(4)}">
    <div class="pj-player" id="player">
      <div class="pj-frame" id="frame" aria-label="Video di ${p.title}">
        <div class="pj-stills">${p.imgs.map((n, i) => pic(n, i ? "" : "on", false)).join("")}</div>
        ${video ? '<div class="pj-video" id="pjVideo" aria-hidden="true"></div><div class="loader" aria-hidden="true"><img src="logo/moneta-crema.svg" alt="" width="396" height="396"></div>' : ""}
      </div>
      <div class="pj-bar pj-ui" id="bar"></div>
    </div>
    <a class="pj-side pj-side-l pj-ui" href="progetti.html"><span aria-hidden="true">&#8592;</span> Tutti i progetti</a>
    <span class="pj-side pj-side-r pj-ui">N. ${two(k + 1)} / ${two(PROJECTS.length)}</span>

    <div class="pj-names pj-ui">
      <h1 class="pj-title">${p.title}</h1>
      <p class="pj-client">${p.client}</p>
    </div>
  </section>

  <section class="pj-info">
    <p class="label">Crediti</p>
    <dl class="pj-credits">${credits.map(([r, n]) => `<div><dt>${r}</dt><dd>${n}</dd></div>`).join("")}</dl>
    <div class="pj-facts">
      ${p.year ? `<p>${p.year}</p>` : ""}
      <p>${p.tag}</p>
      <p><a href="${p.url}" target="_blank" rel="noopener">Su Vimeo <span aria-hidden="true">&#8599;</span></a></p>
    </div>
  </section>

  <section class="pj-gallery">
    <div class="g-grid">
      ${p.imgs.map((n) => `<figure class="g-cell reveal">${pic(n)}</figure>`).join("")}
    </div>
  </section>

  <nav class="pj-pn" aria-label="Altri progetti">
    ${[["Indietro", prev, "prev"], ["Avanti", next, "next"]].map(([word, q, cls]) => `
      <a class="pn pn-${cls}" href="progetto.html?p=${q.slug}">
        <span class="pn-media"><img src="${img(q.imgs[0])}" alt="" loading="lazy" style="object-position:${q.pos || "50% 50%"}"></span>
        <span class="pn-word">${word}</span>
        <span class="pn-t">${q.title.toLowerCase().startsWith(q.client.toLowerCase()) ? q.title : `${q.title} · ${q.client}`}</span>
        ${BRACKETS}
      </a>`).join("")}
  </nav>`;

  // ─── da dove arriva l'apertura ───
  let from = null;
  try { from = JSON.parse(sessionStorage.getItem(OPEN_KEY) || "null"); sessionStorage.removeItem(OPEN_KEY); } catch { /* niente */ }
  if (from && from.slug !== p.slug) from = null;
  scrollTo({ top: 0, behavior: "instant" });

  const stills = $$(".pj-stills img");
  // se nella miniatura si vedeva un altro fermo immagine, si riparte da quello
  let cur = Math.max(0, stills.findIndex((s) => from?.src && s.src.endsWith(from.src)));
  stills.forEach((s, j) => s.classList.toggle("on", j === cur));
  fitNames();
  enter(stills[cur], from);
  const vc = controls();
  const show = slideshow(stills, cur, vc);
  // il video integrato parte da solo, muto, sopra i fermi immagine, che
  // restano solo finché il player non è pronto. Intero nella cornice ("contain")
  if (video) {
    mountInline($("#pjVideo"), video, { fit: "contain" }).then((player) => {
      if (!player) return;
      show.stop();
      vc.attach(player);
    });
  }
  initReveal();
  initTyping($(".pj-info")); // crediti battuti a macchina quando entrano nello schermo
  pillOnScroll();
  bindOpen($(".pj-pn"), "a.pn", (a) => {
    const im = $(".pn-media img", a);
    return { el: $(".pn-media", a), src: im.getAttribute("src"), pos: im.style.objectPosition };
  });
}

/* ═══ apertura: la miniatura si allarga fino alla cornice ═══ */
async function enter(still, from) {
  if (!root.classList.contains("pj-enter")) return;
  const frame = $("#frame");
  await Promise.race([Promise.all([still.decode().catch(() => {}), document.fonts.ready]), new Promise((r) => setTimeout(r, 1200))]);
  fitNames(); // con il font vero titolo e cliente possono andare a capo in modo diverso
  // arrivando con un passaggio (js/passaggi.js) la classe è già stata tolta
  if (!root.classList.contains("pj-enter")) { document.getElementById("fly0")?.remove(); return; }
  const f = frame.getBoundingClientRect();
  // arrivando da un link diretto si parte da un riquadro piccolo al centro della cornice
  const w0 = Math.min(f.width * 0.36, 520), h0 = w0 * 0.62;
  const s = from?.rect || { x: f.left + (f.width - w0) / 2, y: f.top + (f.height - h0) / 2, w: w0, h: h0 };

  // la miniatura c'è già se l'ha messa lo script in cima al <body>
  let fly = document.getElementById("fly0");
  if (!fly || !from?.rect) {
    fly?.remove();
    fly = document.createElement("div");
    fly.className = "fly";
    Object.assign(fly.style, { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px` });
    fly.innerHTML = `<img src="${still.src}" alt="" style="object-position:${still.style.objectPosition}">`;
    document.body.append(fly);
  }
  root.classList.add("pj-flying");

  const ease = "cubic-bezier(.76, 0, .24, 1)";
  const D = 1100;
  const move = fly.animate([
    { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px` },
    { left: `${f.left}px`, top: `${f.top}px`, width: `${f.width}px`, height: `${f.height}px` },
  ], { duration: D, easing: ease, fill: "forwards" });
  await move.finished.catch(() => {});
  root.classList.remove("pj-flying", "pj-enter"); // da qui entrano titolo, timeline e comandi (CSS)
  requestAnimationFrame(() => fly.remove());
}

/* ═══ titolo e cliente sempre nel primo schermo ═══ */
// Se vanno su due righe la cornice si accorcia (--nh in css/progetto.css).
// L'altezza dei nomi non dipende dalla cornice (sono larghi quanto la
// pagina), quindi non c'è rischio di rimbalzi.
function fitNames() {
  // su :root, dove è definita --fh (una variabile si risolve dove è dichiarata)
  const names = $(".pj-names");
  if (names) root.style.setProperty("--nh", `${names.offsetHeight}px`);
}
addEventListener("resize", fitNames);
document.fonts?.ready.then(fitNames);

/* ═══ fermi immagine nella cornice, finché non parte il video ═══ */
// La timeline della barra segue il giro dei fermi immagine. stop() quando c'è il video.
function slideshow(stills, start, vc) {
  const n = stills.length;
  const t0 = performance.now() - start * STILL_MS;
  let shown = start, on = true;
  const tick = (now) => {
    if (!on) return;
    const t = now - t0;
    const total = n * STILL_MS;
    const i = Math.floor(t / STILL_MS) % n;
    if (i !== shown && !reduced) {
      shown = i;
      stills.forEach((s, j) => s.classList.toggle("on", j === i));
    }
    vc.idle((t % total) / total, `Fermo ${shown + 1} / ${n}`);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return { stop() { on = false; } };
}

/* ═══ comandi del video (js/controls.js) ═══ */
// Clic sulla cornice: la prima volta il video riparte dall'inizio con l'audio,
// poi play/pausa. Doppio clic: schermo intero (cornice e barra insieme).
// I tasti valgono finché la cornice si vede per almeno metà.
function controls() {
  const frame = $("#frame"), playerBox = $("#player"), cur = $("#cur");
  let inView = true;
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= 0.5; }, { threshold: [0, 0.5, 1] }).observe(frame);
  const vc = createControls($("#bar"), {
    fsTarget: playerBox,
    hit: frame,
    autoHide: () => document.fullscreenElement === playerBox || document.webkitFullscreenElement === playerBox,
    shortcuts: () => inView || !!(document.fullscreenElement || document.webkitFullscreenElement),
    onChange: ({ playing, watching }) => {
      // etichetta che segue il mouse sopra la cornice
      cur.textContent = !watching ? "Guarda con audio" : playing ? "Pausa" : "Play";
      frame.classList.add("is-live");
    },
  });

  // etichetta "Guarda / Pausa / Play" che segue il mouse sopra la cornice,
  // solo quando il video c'è. Come nella home si controlla cosa c'è sotto il
  // puntatore anche allo scroll.
  let mx = -1, my = -1, raf = 0;
  const check = () => {
    raf = 0;
    const on = mx >= 0 && frame.classList.contains("is-live") && !!document.elementFromPoint(mx, my)?.closest("#frame");
    cur.classList.toggle("on", on);
    cur.style.left = `${mx}px`; cur.style.top = `${my}px`;
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    if (!raf) raf = requestAnimationFrame(check);
  }, { passive: true });
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true });
  root.addEventListener("pointerleave", () => { mx = my = -1; check(); });
  return vc;
}


// pillola: capsula su "Progetti", segue il mouse sulle altre voci (js/pill.js).
// Si apre dal centro appena si scorre, come nella home quando parte lo
// showreel: in cima coprirebbe titolo e cliente (scelta di Niccolò)
function pillOnScroll() {
  const pill = $("#pill");
  initPill(pill).setActive($(".pl-current", pill));
  const set = () => pill.classList.toggle("on", scrollY > 24);
  addEventListener("scroll", set, { passive: true });
  set();
}
