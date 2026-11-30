// Vimeo: tutti gli ID video del sito stanno qui.
//
// Account MKA: user266208334 (24/11/2026), video pubblici e incorporabili.
// Il player è integrato nella pagina (richiesta di Niccolò): parte da solo,
// muto (i browser non fanno partire l'audio senza un gesto) e in loop, senza
// l'interfaccia di Vimeo (`controls: false`). I comandi sono quelli del sito
// (js/controls.js), che parlano con il player attraverso la Player API. Lo
// usano lo showreel nella tessera centrale dell'apertura e la cornice della
// pagina di ogni progetto.
//
// `ar` è la proporzione del video (larghezza / altezza, dall'oEmbed di Vimeo):
// serve per dare subito alla cornice la forma giusta, prima che il player
// sia pronto. Se il video cambia, il player la corregge da solo.
//
// Lo showreel vero ancora non c'è: per prova si usa il backstage di Presto.

export const VIMEO = {
  showreel: { id: "1249698383", ar: 16 / 9 },
  // slug del progetto (js/data.js) -> video
  projects: {
    "estate-italiana": { id: "1249678955", ar: 16 / 9 },
    "presto-fashion-film": { id: "1249666575", ar: 16 / 9 },
    "spiritual-land": { id: "1249686504", ar: 2.4 },
    "nuyorika": { id: "1249690238", ar: 1920 / 804 },
    "satori-sound": { id: "1249689644", ar: 4 / 3 },
    "backstage-001": { id: "1249698383", ar: 16 / 9 },
  },
};

const API = "https://player.vimeo.com/api/player.js";
let apiPromise = null;

function loadApi() {
  if (window.Vimeo) return Promise.resolve(window.Vimeo);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = API;
      s.onload = () => resolve(window.Vimeo);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

// Il player non segnala un errore di incorporamento: semplicemente non diventa
// mai pronto. Per questo c'è un tempo massimo, dopo il quale si resta sui fermi immagine.
function readyOrTimeout(player, ms = 6000) {
  return Promise.race([
    player.ready(),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

/**
 * Video integrato dentro `el`: parte da solo, muto e in loop, senza
 * l'interfaccia di Vimeo. `fit` dice come l'iframe sta nel riquadro:
 * "cover" lo riempie tagliando i bordi (lo showreel di sfondo), "contain" lo
 * mostra intero (per guardarlo). Si cambia dopo con setFit(). Ritorna il
 * player quando il primo fotogramma è a schermo, null se non parte (`el`
 * resta vuoto).
 */
export async function mountInline(el, video, { fit = "cover" } = {}) {
  if (!video?.id) return null;
  el.dataset.fit = fit;
  try {
    const Vimeo = await loadApi();
    const player = new Vimeo.Player(el, {
      id: video.id, autoplay: true, muted: true, loop: true, controls: false,
      playsinline: true, dnt: true, title: false, byline: false, portrait: false,
    });
    sizeFrame(el, video.ar || 16 / 9);
    await readyOrTimeout(player);
    const [w, h] = await Promise.all([player.getVideoWidth(), player.getVideoHeight()]);
    if (w && h) sizeFrame(el, w / h);
    // "playing" arriva al primo fotogramma: prima l'iframe sarebbe nero
    await Promise.race([new Promise((r) => player.on("playing", r)), new Promise((r) => setTimeout(r, 4000))]);
    el.classList.add("ready");
    return player;
  } catch {
    el.replaceChildren();
    return null;
  }
}

// L'iframe si dimensiona sul riquadro secondo `el.dataset.fit`, mantenendo il
// formato del video, e si ricalcola quando il riquadro cambia misura.
const fits = new WeakMap();
function sizeFrame(el, ratio) {
  const frame = el.querySelector("iframe");
  if (!frame) return;
  const fit = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const w = el.dataset.fit === "contain" ? Math.min(W, H * ratio) : Math.max(W, H * ratio);
    const h = w / ratio;
    Object.assign(frame.style, {
      position: "absolute", left: "50%", top: "50%", border: "0",
      width: `${Math.ceil(w)}px`, height: `${Math.ceil(h)}px`, transform: "translate(-50%, -50%)",
      minWidth: "0", minHeight: "0", maxWidth: "none",
    });
  };
  if (!fits.has(el)) new ResizeObserver(() => fits.get(el)?.()).observe(el);
  fits.set(el, fit);
  fit();
}

/** Passa da "cover" a "contain" e viceversa, con un breve passaggio animato. */
export function setFit(el, mode) {
  if (el.dataset.fit === mode) return;
  el.dataset.fit = mode;
  const frame = el.querySelector("iframe");
  if (frame) {
    frame.style.transition = "width .6s cubic-bezier(.22, 1, .36, 1), height .6s cubic-bezier(.22, 1, .36, 1)";
    setTimeout(() => { frame.style.transition = ""; }, 700);
  }
  fits.get(el)?.();
}
