// Showreel servito dal sito, con un <video> normale invece del player Vimeo.
//
// Il reel è muto, dura 37 secondi e gira in loop: un file nostro parte
// molto prima di un iframe di Vimeo (che prima del primo fotogramma deve
// caricare script, pagina del player, configurazione e stream) e il browser
// lo scarica mentre si guarda ancora il mosaico.
//
// Tre versioni, ricavate dal master (SHOWREEL_sito.mov, 1080p 24 fps, 86 MB)
// con i comandi nel README: il browser prende la prima che sa riprodurre.
// Il telefono prende il 720p, gli altri l'AV1 se lo decodificano (Chrome,
// Firefox, Safari sui dispositivi recenti) e se no l'H.264.
//
// mountNative() ritorna un oggetto con gli stessi metodi ed eventi del
// player Vimeo usati da js/controls.js e js/main.js, così barra dei comandi,
// modalità "Guarda" e logica dello scroll restano le stesse.

import { sizeFrame } from "./vimeo.js";

export const REEL = {
  ar: 16 / 9,
  poster: "video/reel-poster.jpg",
  sources: [
    { src: "video/reel-720.mp4", type: "video/mp4", media: "(max-width: 700px)" },
    { src: "video/reel-1080-av1.mp4", type: 'video/mp4; codecs="av01.0.08M.08"' },
    { src: "video/reel-1080.mp4", type: "video/mp4" },
  ],
};

// eventi della Player API di Vimeo -> eventi del <video>
const EVENTS = {
  timeupdate: ["timeupdate"],
  progress: ["progress", "timeupdate"],
  seeked: ["seeked"],
  play: ["play"],
  playing: ["playing"],
  pause: ["pause"],
  ended: ["ended"],
  bufferstart: ["waiting"],
  bufferend: ["canplay"],
};

function wrap(v) {
  const ok = (x) => Promise.resolve(x);
  // quanto è già scaricato a partire dal punto in cui si è
  const buffered = () => {
    const d = v.duration, b = v.buffered;
    if (!d || !b.length) return 0;
    for (let i = 0; i < b.length; i++) {
      if (b.start(i) <= v.currentTime + 0.5 && v.currentTime <= b.end(i) + 0.5) return b.end(i) / d;
    }
    return b.end(b.length - 1) / d;
  };
  const data = () => ({ seconds: v.currentTime, duration: v.duration || 0, percent: buffered() });
  return {
    el: v,
    ready: () => ok(),
    play: () => v.play(),
    pause: () => ok(v.pause()),
    getDuration: () => ok(v.duration || 0),
    getPaused: () => ok(v.paused),
    getMuted: () => ok(v.muted),
    getVolume: () => ok(v.volume),
    getVideoWidth: () => ok(v.videoWidth),
    getVideoHeight: () => ok(v.videoHeight),
    setMuted: (m) => ok((v.muted = m)),
    setVolume: (x) => ok((v.volume = x)),
    setLoop: (l) => ok((v.loop = l)),
    setCurrentTime: (t) => ok((v.currentTime = t)),
    // iPhone: lo schermo intero esiste solo sul video
    requestFullscreen: () => ok((v.webkitEnterFullscreen || v.requestFullscreen)?.call(v)),
    on(name, cb) {
      for (const ev of EVENTS[name] || []) v.addEventListener(ev, () => cb(data()));
    },
  };
}

/**
 * Video dentro `el`, muto e in loop, che parte da solo. Ritorna il player
 * quando il primo fotogramma è a schermo (classe .ready su `el`). Se
 * l'autoplay è bloccato (iPhone in risparmio energetico) dopo 6 secondi
 * mostra comunque il poster e ritorna il player: "Guarda lo showreel" lo fa
 * partire con un tocco. Ritorna null solo se nessun file si carica.
 */
export async function mountNative(el, reel, { fit = "cover" } = {}) {
  el.dataset.fit = fit;
  const v = document.createElement("video");
  Object.assign(v, { muted: true, defaultMuted: true, loop: true, autoplay: true, playsInline: true, preload: "auto" });
  v.setAttribute("playsinline", "");
  v.disablePictureInPicture = true;
  if (reel.poster) v.poster = reel.poster;
  for (const s of reel.sources) {
    const src = document.createElement("source");
    src.src = s.src;
    if (s.type) src.type = s.type;
    if (s.media) src.media = s.media;
    v.append(src);
  }
  el.append(v);
  sizeFrame(el, reel.ar);

  // l'errore arriva sull'ultima <source>, quando nessuna è andata
  const failed = new Promise((r) => v.querySelector("source:last-child").addEventListener("error", () => r("error")));
  const started = new Promise((r) => v.addEventListener("playing", () => r("playing"), { once: true }));
  const late = new Promise((r) => setTimeout(() => r("timeout"), 6000));
  const how = await Promise.race([started, failed, late]);
  if (how === "error") {
    el.replaceChildren();
    return null;
  }
  if (v.videoWidth && v.videoHeight) sizeFrame(el, v.videoWidth / v.videoHeight);
  el.classList.add("ready");
  return wrap(v);
}
