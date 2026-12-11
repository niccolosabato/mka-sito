// Apertura di un progetto, sul modello di donprod.uk: la miniatura cliccata
// diventa la cornice del video nella pagina del progetto.
//
// Il passaggio è diviso in due metà. Qui, nella pagina di partenza, tutto il
// resto sfuma nel nero e la miniatura resta sola.
// Posizione e immagine vanno in sessionStorage. La pagina del progetto
// (js/progetto.js) riparte da lì e allarga la miniatura fino alla cornice.
// Fondo nero da una parte e dall'altra: nessun lampo durante il cambio pagina.

export const OPEN_KEY = "mka-apri";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Intercetta i clic sui link ai progetti dentro `root`. */
export function bindOpen(root, selector, pickSource) {
  root.addEventListener("click", (e) => {
    const a = e.target.closest(selector);
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    leave(a, pickSource(a));
  });
}

// la miniatura sola sul nero, poi il cambio pagina
function leave(a, src) {
  const href = a.href;
  window.mkaNoVT = true; // ha la sua animazione: niente passaggio di js/passaggi.js
  const slug = new URL(href).searchParams.get("p");
  const save = (rect) => {
    try {
      sessionStorage.setItem(OPEN_KEY, JSON.stringify({ slug, src: src?.src, pos: src?.pos, rect }));
    } catch { /* senza storage la pagina del progetto parte dal centro */ }
  };
  if (reduced || (!src?.el && !src?.row)) { save(null); location.href = href; return; }
  if (!src.el) { fromRow(href, src, save); return; }

  const r = src.el.getBoundingClientRect();
  const rect = { x: r.left, y: r.top, w: r.width, h: r.height };
  save(rect);

  // la miniatura com'era sullo schermo al clic: ingrandita, scurita o in
  // bianco e nero (card della home, "Indietro / Avanti"), con la sfumatura e
  // le scritte sopra. Tutto torna alla foto nuda mentre il resto va nel nero,
  // così la pagina del progetto riparte da lì senza scatti
  const im = src.el.querySelector("img.on") || src.el.querySelector("img");
  const cs = im ? getComputedStyle(im) : null;
  const tf = cs && cs.transform !== "none" ? cs.transform : "none";
  const flt = cs && cs.filter !== "none" ? cs.filter : "none";
  const edge = getComputedStyle(src.el, "::after").boxShadow;

  const veil = document.createElement("div");
  veil.className = "leave-veil";
  const fly = document.createElement("div");
  fly.className = "fly";
  Object.assign(fly.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, borderRadius: src.radius || "0px" });
  fly.innerHTML = `<img src="${src.src}" alt="" style="object-position:${src.pos || "50% 50%"};transform:${tf};filter:${flt}">`;
  const shade = src.el.matches(".card-media") ? document.createElement("i") : null;
  if (shade) { shade.className = "fly-shade"; fly.append(shade); }
  const meta = src.el.querySelector(".card-meta")?.cloneNode(true);
  if (meta) fly.append(meta);
  if (edge && edge !== "none") fly.style.boxShadow = edge;
  document.body.append(veil, fly);

  const ease = "cubic-bezier(.22, 1, .36, 1)";
  const o = { duration: 380, easing: ease, fill: "forwards" };
  veil.animate([{ opacity: 0 }, { opacity: 1 }], o);
  fly.animate([{ borderRadius: src.radius || "0px", boxShadow: fly.style.boxShadow || "none" }, { borderRadius: "0px", boxShadow: "inset 0 0 0 0 transparent" }], o);
  fly.firstElementChild.animate([{ transform: tf, filter: flt }, { transform: "none", filter: "none" }], o);
  shade?.animate([{ opacity: 1 }, { opacity: 0 }], o);
  meta?.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 220 });
  setTimeout(() => { location.href = href; }, 400);

  // tornando indietro col pulsante del browser la pagina può arrivare dalla
  // cache così com'era: velo e miniatura vanno tolti
  addEventListener("pageshow", (e) => { if (e.persisted) { veil.remove(); fly.remove(); } }, { once: true });
}

// Telefono, elenco dei progetti: lì non c'è l'anteprima che segue il mouse,
// quindi la miniatura nasce dalla riga toccata. La foto compare dentro la
// riga e si apre in una miniatura 16:10 centrata su di lei, mentre il resto
// va nel nero; la pagina del progetto riparte da quella miniatura.
function fromRow(href, src, save) {
  const r = src.row.getBoundingClientRect();
  const w = r.width, h = Math.min(w * 0.625, innerHeight * 0.5);
  const y = Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2));
  const end = { x: r.left, y, w, h };
  save(end);

  const veil = document.createElement("div");
  veil.className = "leave-veil";
  const fly = document.createElement("div");
  fly.className = "fly";
  Object.assign(fly.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${w}px`, height: `${r.height}px` });
  fly.innerHTML = `<img src="${src.src}" alt="" style="object-position:${src.pos || "50% 50%"}">`;
  document.body.append(veil, fly);

  const ease = "cubic-bezier(.22, 1, .36, 1)";
  veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: ease, fill: "forwards" });
  fly.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out", fill: "both" });
  fly.animate([
    { top: `${r.top}px`, height: `${r.height}px` },
    { top: `${end.y}px`, height: `${end.h}px` },
  ], { duration: 460, delay: 80, easing: "cubic-bezier(.76, 0, .24, 1)", fill: "both" });
  setTimeout(() => { location.href = href; }, 560);
  addEventListener("pageshow", (e) => { if (e.persisted) { veil.remove(); fly.remove(); } }, { once: true });
}

/** Le quattro staffe agli angoli (usate da "Indietro / Avanti"). */
export const BRACKETS = '<i class="br br-tl"></i><i class="br br-tr"></i><i class="br br-bl"></i><i class="br br-br"></i>';
