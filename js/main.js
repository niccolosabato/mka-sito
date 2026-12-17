// MKA, prototipo. Un solo giro di requestAnimationFrame legge lo scroll nativo
// e muove l'apertura: niente scroll-jacking, tutto reversibile.
import { PROJECTS, SERVICES } from "./data.js";
import { REEL, mountNative } from "./video.js";
import { createMosaic, PH } from "./mosaic.js";
import { playIntro } from "./intro.js";
import { initCal } from "./cal.js";
import { bindOpen } from "./apri.js";
import { initPill, CALL_KEY } from "./pill.js";
import { initReveal } from "./reveal.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - (1 - t) * (1 - t); // come recordstudio: a metà corsa è già al 75%
const seg = (p, [a, b]) => clamp((p - a) / (b - a));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const img = (name) => `img/${name}.jpg`;

/* ═══ progetti ═══ */
const grid = $("#workGrid");
grid.innerHTML = PROJECTS.filter((p) => p.featured).map((p, i) => `
  <a class="card reveal" href="progetto.html?p=${p.slug}">
    <div class="card-media">
      ${p.imgs.map((n, k) => `<img src="${img(n)}" alt="" loading="lazy" class="${k ? "" : "on"}" style="object-position:${p.pos || "50% 50%"}">`).join("")}
      <div class="card-meta">
        <span class="card-n">${String(i + 1).padStart(2, "0")}</span>
        <h3 class="card-title">${p.title}</h3>
        <span class="card-client">${p.client}</span>
      </div>
    </div>
  </a>`).join("");

// al clic la miniatura (con il fermo immagine che si vede in quel momento)
// diventa la cornice della pagina del progetto: vedi js/apri.js
bindOpen(grid, "a.card", (a) => {
  const im = $(".card-media img.on", a) || $(".card-media img", a);
  return { el: $(".card-media", a), src: im.getAttribute("src"), pos: im.style.objectPosition, radius: "0px" };
});

/* ═══ i nostri servizi: tre categorie una sotto l'altra, si aprono al clic ═══ */
// schema a fisarmonica accessibile: il bottone sta dentro il titolo e dice
// con aria-expanded se il pannello è aperto. Se ne apre uno alla volta.
const services = $("#services");
services.innerHTML = SERVICES.map((sv, i) => `
  <article class="svc reveal">
    <h3 class="svc-h">
      <button class="svc-head" type="button" id="svc-h${i}" aria-expanded="false" aria-controls="svc-b${i}">
        <span class="svc-n">${String(i + 1).padStart(2, "0")}</span>
        <span class="svc-title">${sv.title}</span>
        <span class="svc-plus" aria-hidden="true"></span>
      </button>
    </h3>
    <div class="svc-body" id="svc-b${i}" role="region" aria-labelledby="svc-h${i}" inert>
      <div class="svc-inner">
        <p class="svc-text">${sv.text}</p>
        <ul class="svc-items">${sv.items.map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
    </div>
  </article>`).join("");
services.addEventListener("click", (e) => {
  const btn = e.target.closest(".svc-head");
  if (!btn) return;
  const open = btn.getAttribute("aria-expanded") !== "true";
  $$(".svc", services).forEach((svc) => {
    const on = open && svc.contains(btn);
    svc.classList.toggle("open", on);
    $(".svc-head", svc).setAttribute("aria-expanded", String(on));
    $(".svc-body", svc).inert = !on;
  });
});

/* ═══ apertura ═══ */
playIntro();
const hero = $(".hero");
const stage = $(".hero-stage");
const front = $("#heroFront");
const reelPlayer = $("#reelPlayer");
const pill = $("#pill");
const topCoin = $("#topCoin");
const heroCoin = $("#heroCoin");

// tessere del mosaico e fermi immagine dello showreel (pos = punto di fuoco x, y)
const mosaic = createMosaic($("#mosaic"), {
  reduced,
  tiles: [
    { src: img("spiritual-land") },
    { src: img("presto-fashion-film") },
    { src: img("nuyorika") },
    { src: img("estate-italiana-shoot"), pos: [0.5, 0.3] },
    { src: img("satori-sound") },
    { src: img("presto-backstage") },
    { src: img("estate-italiana-film") },
    { src: img("backstage-001"), pos: [0.5, 0.45] },
    { src: img("estate-italiana-out") },
  ],
  stills: [
    { src: img("estate-italiana-film") },
    { src: img("presto-fashion-film") },
    { src: img("spiritual-land") },
    { src: img("nuyorika") },
    { src: img("satori-sound") },
    { src: img("presto-backstage") },
  ],
});

let navOn = false;
let heroVisible = true;
new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);

// L'apertura non segue lo scroll 1 a 1: appena si comincia a scorrere parte
// un'animazione a tempo (roulette che gira e si ferma, showreel che si apre),
// e tornando in cima si riavvolge. v è il suo avanzamento, nelle stesse unità
// delle fasi PH di js/mosaic.js: roulette 0-0,40, apertura 0,40-0,60, poi
// velature, comandi e pillola fino a V_END.
const UI_P = PH.OPEN[1];
const ROLL_T = 0.67;    // secondi della roulette (0 → PH.ROLL)
const OPEN_T = 0.5;     // secondi dello zoom dello showreel (PH.ROLL → UI_P)
const V_END = 0.7;
const TRIG = 0.01;      // frazione del tratto bloccato oltre la quale parte
let v = 0;
let lastT = 0;

function update(now = performance.now()) {
  // il tratto bloccato si misura sullo stage e non su innerHeight: sui telefoni
  // innerHeight cambia con la barra degli indirizzi e farebbe saltare l'animazione
  const pin = hero.offsetHeight - stage.offsetHeight;
  const p = clamp(-hero.getBoundingClientRect().top / pin);

  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const goal = p > TRIG ? V_END : 0;
  // fuori dall'apertura (pagina caricata più in basso) o con "riduci movimento" niente animazione
  if (reduced || !heroVisible) v = goal;
  else {
    const rate = v < PH.ROLL ? PH.ROLL / ROLL_T : (UI_P - PH.ROLL) / OPEN_T;
    v = goal > v ? Math.min(goal, v + dt * rate) : Math.max(goal, v - dt * rate);
  }
  mosaic.set(v);

  // il video dello showreel segue il rettangolo della tessera centrale
  // (prima che la roulette si fermi resta nascosto)
  const rr = mosaic.reel;
  reelPlayer.style.transform = "translate(-50%, -50%)";
  reelPlayer.style.clipPath = v < PH.ROLL ? "inset(50%)"
    : `inset(${rr.y}px ${rr.W - rr.x - rr.w}px ${rr.H - rr.y - rr.h}px ${rr.x}px round ${rr.r}px)`;

  // sottotitolo e invito spariscono appena la roulette parte, il logo lo
  // chiude header() insieme al volo della moneta
  const f = clamp(v / 0.12);
  front.style.setProperty("--front", (1 - f).toFixed(3));
  front.style.setProperty("--cy", mosaic.shift.toFixed(1) + "px");
  const cg = goal > 0 ? 1 : 0;
  c = reduced || !heroVisible ? cg : cg > c ? Math.min(cg, c + dt / COIN_T) : Math.max(cg, c - dt / COIN_T);
  header(c);
  front.style.visibility = f >= 1 && c >= 1 ? "hidden" : "visible";
  stage.style.setProperty("--shade", (1 - clamp((v - 0.28) / 0.12)).toFixed(3));

  // velature da cinema a cornice aperta
  stage.style.setProperty("--bk", clamp((v - (UI_P - 0.04)) / 0.1).toFixed(3));

  // la pillola si apre solo da qui in poi, e si richiude risalendo
  const on = v >= UI_P - 0.02;
  if (on !== navOn) {
    navOn = on;
    pill.classList.toggle("on", on);
    document.body.classList.toggle("nav-on", on);
    if (on) requestAnimationFrame(() => nav.paint());
  }
}

/* ═══ testata: la moneta vola dal logo grande al marchio, che si apre ═══ */
// È l'arrivo dell'intro (js/intro.js) al contrario: le lettere si richiudono
// a cerchio dentro la moneta, poi la moneta parte in arco, fa un giro su se
// stessa (larghezza schiacciata con |cos|, niente rotateY) e rimpicciolendosi
// va al posto della moneta nel marchio in alto a sinistra; lì le lettere si
// aprono attorno a lei. Nell'apertura il marchio non c'è e "Prenota una
// call" sta in basso sopra "Scorri" (richieste di Niccolò, 17/12/2026).
// c va da 0 a 1 in COIN_T secondi appena si scorre e torna a 0 tornando in
// cima: tutto si riavvolge, il marchio si richiude e la moneta torna nella O.
// Nel logo grande la moneta vera (#heroCoin) si nasconde e al suo posto vola
// #topCoin, spostata con un transform che parte esattamente sopra di lei.
const COIN_T = 1.6;
// moneta dentro il marchio (.brand-coin), in frazioni delle lettere: è lo
// stesso posto di .hero-coin nel logo grande
// (left 50,103%, top 1,813%, larga 17,912% di 1010 = 180,9 su 346 di altezza)
const BRAND_COIN = { x: 0.50103 + 0.17912 / 2, y: 0.01813 + (0.17912 * 1010 / 346) / 2, w: 0.17912 };
const brand = $(".top .brand");
const brandImg = $(".brand-letters");
const brandCoin = $(".brand-coin");
const brandEls = [brandImg, $(".brand-s")];
const LETTERS = [0, 0.37];     // le lettere del logo grande si chiudono
const TRAVEL = [0.22, 0.75];   // la moneta vola
const OPEN = [0.75, 1];        // le lettere del marchio si aprono attorno a lei
let c = 0, coinT = -1;
const letterEls = [$(".hero-letters"), $(".hero-s")];
function header(c) {
  if (c === coinT) return;
  coinT = c;
  // lettere: il keyframe dell'intro rovesciato (raggio 90% → 20% → 0, la
  // trasparenza solo nell'ultimo tratto), centrato sulla moneta
  const q = inOut(seg(c, LETTERS));
  letterEls.forEach((el) => {
    if (q <= 0) { el.style.clipPath = el.style.opacity = ""; return; }
    const r = q < 0.7 ? 90 - 70 * (q / 0.7) : 20 * (1 - (q - 0.7) / 0.3);
    el.style.clipPath = `circle(${r.toFixed(2)}% at 58.7% 26.9%)`;
    el.style.opacity = q < 0.7 ? "1" : (1 - (q - 0.7) / 0.3).toFixed(3);
  });

  // marchio: posata la moneta, le lettere si aprono da lei come nell'intro
  // (raggio 0 → 20% → 90%, la trasparenza solo nel primo tratto)
  const ob = inOut(seg(c, OPEN));
  brandEls.forEach((el) => {
    const r = ob < 0.3 ? 20 * (ob / 0.3) : 20 + 70 * ((ob - 0.3) / 0.7);
    el.style.clipPath = ob >= 1 ? "none" : `circle(${r.toFixed(2)}% at 58.7% 26.9%)`;
    el.style.opacity = ob < 0.3 ? (ob / 0.3).toFixed(3) : "1";
  });
  brand.style.pointerEvents = ob >= 1 ? "auto" : "";

  const e = inOut(seg(c, TRAVEL));
  heroCoin.style.visibility = e > 0 ? "hidden" : "";
  brandCoin.style.visibility = e >= 1 ? "visible" : "";
  topCoin.classList.toggle("on", e > 0 && e < 1);
  if (e <= 0 || e >= 1) { topCoin.style.transform = ""; return; }

  // dal posto nel logo grande (A) al posto della moneta nel marchio in alto
  // a sinistra (B), lungo un arco: il punto di controllo sta sopra A e verso
  // B, così la moneta prima sale e poi piega verso il logo. Le coordinate
  // sono relative a #topCoin (al centro in alto nella testata); la moneta
  // arriva grande quanto .brand-coin, che compare al suo posto
  const a = heroCoin.getBoundingClientRect();
  const b = brandImg.getBoundingClientRect();
  const bw = topCoin.offsetWidth;
  const ox = topCoin.offsetLeft + bw / 2, oy = topCoin.offsetTop + bw / 2;
  const ax = a.left + a.width / 2 - ox, ay = a.top + a.height / 2 - oy;
  const bx = b.left + b.width * BRAND_COIN.x - ox, by = b.top + b.height * BRAND_COIN.y - oy;
  const kx = ax + (bx - ax) * 0.25, ky = ay + (by - ay) * 0.9;
  const k1 = (1 - e) * (1 - e), k2 = 2 * (1 - e) * e, k3 = e * e;
  const x = k1 * ax + k2 * kx + k3 * bx, y = k1 * ay + k2 * ky + k3 * by;
  const sb = (b.width * BRAND_COIN.w) / bw;
  const s = a.width / bw + (sb - a.width / bw) * e;
  const sx = Math.max(0.06, Math.abs(Math.cos(e * 2 * Math.PI)));
  topCoin.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(s * sx).toFixed(4)}, ${s.toFixed(4)})`;
}

/* ═══ fermata sullo showreel ═══ */
// Dalla cima il primo gesto verso il basso (rotella, dito, tasti) porta
// all'inizio del tratto bloccato e lì la pagina resta ferma finché
// l'animazione non ha aperto lo showreel: anche scorrendo veloce non si va
// oltre. Parte solo da un gesto, così link interni, pillola e il ripristino
// dello scroll al ricaricamento passano senza fermarsi.
const pinY = (q) => hero.getBoundingClientRect().top + scrollY + (hero.offsetHeight - stage.offsetHeight) * q;
let locked = false, lockT = 0;
const hold = () => scrollTo({ top: pinY(TRIG * 2), behavior: "instant" });
function tryLock(e) {
  if (reduced || locked || v > 0 || scrollY > pinY(TRIG) + 1) return;
  locked = true;
  lockT = performance.now();
  e.preventDefault();
  hold();
}
function unlockIfDone() {
  if (locked && (v >= V_END || performance.now() - lockT > 3000)) locked = false;
}
let touchY = 0;
addEventListener("wheel", (e) => {
  if (locked) e.preventDefault();
  else if (e.deltaY > 0) tryLock(e);
}, { passive: false });
addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
addEventListener("touchmove", (e) => {
  if (locked) e.preventDefault();
  else if (touchY - e.touches[0].clientY > 4) tryLock(e);
}, { passive: false });
const DOWN = ["ArrowDown", "PageDown", "End", " "], NAV = [...DOWN, "ArrowUp", "PageUp", "Home"];
addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (locked && NAV.includes(e.key)) e.preventDefault();
  else if (DOWN.includes(e.key) && !e.shiftKey) tryLock(e);
});
// l'inerzia del trackpad o del dito che continua: si torna al punto di fermata
addEventListener("scroll", () => {
  unlockIfDone();
  if (locked && Math.abs(scrollY - pinY(TRIG * 2)) > 1) hold();
}, { passive: true });

// un solo ciclo: legge lo scroll e ridisegna il canvas, solo finché l'apertura si vede
function loop(now) {
  if (heroVisible && !document.hidden) {
    mosaic.resize();
    update(now);
    syncReel();
    unlockIfDone();
    mosaic.draw(now);
  }
  requestAnimationFrame(loop);
}
// fuori dall'apertura il ciclo non disegna: serve comunque aggiornare la pillola
addEventListener("scroll", () => { if (!heroVisible) update(performance.now()); }, { passive: true });
requestAnimationFrame(loop);

// Showreel (js/video.js, file del sito): parte da solo, muto, in loop e
// taglia i bordi per riempire lo schermo. Gira solo a cornice aperta e
// finché l'apertura si vede: risalendo al logo o scendendo ai progetti si
// ferma, e tornando riparte.
let reel = null, reelOn = null;
const reelWanted = () => heroVisible && v >= PH.ROLL;
mountNative(reelPlayer, REEL).then((player) => {
  if (!player) return;
  reel = player;
  // l'autoplay può ripartire dopo una pausa chiesta troppo presto
  player.on("play", () => { if (!reelWanted()) player.pause().catch(() => {}); });
  syncReel();
});
function syncReel() {
  const want = reelWanted();
  if (!reel || want === reelOn) return;
  reelOn = want;
  (want ? reel.play() : reel.pause()).catch(() => {});
}
new IntersectionObserver(() => syncReel()).observe(hero);

// timecode a 25 fotogrammi, gira solo quando le velature si vedono
const tc = $("#tc");
const t0 = performance.now();
setInterval(() => {
  if (v < UI_P - 0.04 || !heroVisible) return;
  const fr = Math.floor((performance.now() - t0) / 40);
  const pad = (n) => String(n).padStart(2, "0");
  tc.textContent = `${pad(Math.floor(fr / 90000) % 24)}:${pad(Math.floor(fr / 1500) % 60)}:${pad(Math.floor(fr / 25) % 60)}:${pad(fr % 25)}`;
}, 40);

/* ═══ pillola: la capsula chiara segue la sezione corrente e il puntatore ═══ */
// capsula, mouse e clic in js/pill.js (comune a tutte le pagine); qui solo la
// sezione corrente: l'ultima il cui inizio ha passato la metà dello schermo.
// In fondo alla pagina (piede) resta accesa l'ultima, cioè la call.
const nav = initPill(pill, { onSettle: () => findActive() });
const links = nav.links.filter((a) => a.dataset.sec);
const secs = links.map((a) => document.getElementById(a.dataset.sec));
function findActive() {
  const mid = innerHeight / 2;
  let a = null;
  secs.forEach((sec, k) => { if (sec && sec.getBoundingClientRect().top <= mid) a = links[k]; });
  nav.setActive(a);
}
addEventListener("scroll", findActive, { passive: true });

// "Showreel" porta a metà del tratto bloccato, dove il reel è già aperto
// (l'apertura parte appena si lascia la cima, vedi update()).
const REEL_P = 0.5;
const reelY = () => hero.getBoundingClientRect().top + scrollY + (hero.offsetHeight - stage.offsetHeight) * REEL_P;
$(".pill .pl-reel").addEventListener("click", (e) => {
  e.preventDefault();
  scrollTo({ top: reelY(), behavior: reduced ? "auto" : "smooth" });
});
// arrivo da progetti.html con index.html#showreel
if (location.hash === "#showreel") {
  history.replaceState(null, "", location.pathname);
  requestAnimationFrame(() => scrollTo({ top: reelY(), behavior: "auto" }));
}
// arrivo da "Prenota call" di un'altra pagina che è tornata qui nella
// cronologia (js/pill.js): dalla back/forward cache (pageshow) o, se il
// browser non l'aveva tenuta, caricata di nuovo. Si va alla call come con il
// link index.html#call. Se la pagina è stata caricata di nuovo, il browser a
// fine caricamento rimetterebbe lo scroll della voce (la cima): per questa
// volta il ripristino è manuale e la call si raggiunge di nuovo dopo "load"
function goCall() {
  try {
    if (sessionStorage.getItem(CALL_KEY) !== "1") return false;
    sessionStorage.removeItem(CALL_KEY);
  } catch { return false; }
  $("#call").scrollIntoView({ behavior: "instant" });
  return true;
}
const toCall = goCall();
if (toCall) {
  history.scrollRestoration = "manual";
  const again = () => requestAnimationFrame(() => {
    $("#call").scrollIntoView({ behavior: "instant" });
    history.scrollRestoration = "auto";
  });
  if (document.readyState === "complete") again();
  else addEventListener("load", again, { once: true });
}
// window.mkaToCall: per js/passaggi.js, che a pagereveal (dopo pageshow) dà
// al calendario il nome del passaggio giallo
addEventListener("pageshow", (e) => { if (e.persisted && goCall()) window.mkaToCall = true; });
addEventListener("resize", findActive);
findActive();

/* ═══ ingressi ═══ */
initReveal();

/* ═══ passaggio del mouse su card e blocchi dei servizi ═══ */
// Niente :hover nel CSS: scorrendo con la rotella il mouse resta fermo e la
// pagina gli passa sotto, ma il browser aggiorna :hover (e il puntatore) solo
// quando il mouse si muove, così la card restava evidenziata fuori sezione.
// Qui si guarda cosa c'è sotto il puntatore sia al movimento sia allo scroll,
// e lo stato acceso è la classe .is-on.
const cur = $("#cur");
const HOVERABLE = ".card, .svc";
let mx = -1, my = -1, cx = 0, cy = 0, hovered = null, curRaf = 0, check = 0;

// le card con più fermi immagine li scorrono finché sono accese (in attesa dei video)
let frameT = 0;
function frames(card, on) {
  clearInterval(frameT);
  const imgs = card ? $$(".card-media img", card) : [];
  if (imgs.length < 2) return;
  let k = 0;
  const show = (n) => imgs.forEach((f, j) => f.classList.toggle("on", j === n));
  if (on) frameT = setInterval(() => { k = (k + 1) % imgs.length; show(k); }, 900);
  else show(0);
}

function curLoop() {
  cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
  cur.style.left = `${cx}px`; cur.style.top = `${cy}px`;
  const moving = Math.abs(mx - cx) > 0.5 || Math.abs(my - cy) > 0.5;
  curRaf = hovered?.classList.contains("card") || moving ? requestAnimationFrame(curLoop) : 0;
}

function setLit(el) {
  if (el === hovered) return;
  if (hovered) { hovered.classList.remove("is-on"); if (hovered.classList.contains("card")) frames(hovered, false); }
  hovered = el;
  const isCard = !!el?.classList.contains("card");
  if (el) { el.classList.add("is-on"); if (isCard) frames(el, true); }
  if (isCard && !cur.classList.contains("on")) { cx = mx; cy = my; }
  cur.classList.toggle("on", isCard);
  if (isCard && !curRaf) curRaf = requestAnimationFrame(curLoop);
}

function recheck() {
  check = 0;
  if (mx < 0) return;
  setLit(document.elementFromPoint(mx, my)?.closest(HOVERABLE) || null);
}

addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  mx = e.clientX; my = e.clientY;
  if (!check) check = requestAnimationFrame(recheck);
}, { passive: true });
addEventListener("scroll", () => { if (!check) check = requestAnimationFrame(recheck); }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { mx = my = -1; setLit(null); });

/* ═══ prenota una call: calendario Cal.com ═══ */
initCal({ now: toCall });
