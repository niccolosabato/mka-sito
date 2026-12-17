// Pillola di navigazione, comune a tutte le pagine: la capsula chiara
// (.pill-ind) sta sulla voce corrente e, solo con il mouse, segue la voce
// sotto il puntatore. Al clic va dritta alla voce toccata e ci resta finché lo
// scroll non si ferma, poi torna alla voce corrente.
//
// La voce corrente la decide la pagina: la home la ricalcola allo scroll
// (setActive), le altre pagine la fissano una volta ("Progetti").
// La capsula si posiziona con offsetLeft/offsetWidth: se la voce è nascosta
// la capsula sparisce.

// "Prenota call" dalle altre pagine (index.html#call). Un link normale
// ricaricherebbe la home e con lei il calendario di Cal.com. Se la home è già
// nella cronologia della scheda si torna a quella voce: il browser la tiene in
// memoria (back/forward cache) con il calendario già montato, e la home, vista
// la chiave CALL_KEY, va da sola alla sezione della call. Serve la Navigation
// API (Chrome, Edge, Safari e Firefox recenti); senza, o se la home non c'è
// nella cronologia, resta il link normale.
export const CALL_KEY = "mka-call";
function backToCall(e) {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const nav = window.navigation;
  if (!nav?.entries || !nav.currentEntry) return;
  const home = new URL("index.html", location.href).pathname;
  const homes = [home, home.slice(0, -"index.html".length)];
  const here = nav.currentEntry.index;
  const hit = nav.entries().filter((en) => en.index < here && en.url && homes.includes(new URL(en.url).pathname)).pop();
  if (!hit) return;
  e.preventDefault();
  try { sessionStorage.setItem(CALL_KEY, "1"); } catch { return void (location.href = "index.html#call"); }
  nav.traverseTo(hit.key);
}

export function initPill(pill, { onSettle } = {}) {
  const ind = pill.querySelector(".pill-ind");
  const links = [...pill.querySelectorAll("a")];
  let active = null; // voce della pagina o della sezione corrente
  let lit = null;    // voce sotto il mouse (solo mouse, mai dita)
  let going = null;  // voce appena toccata

  function move(a) {
    if (!a || !a.offsetWidth) {
      ind.style.opacity = 0;
      links.forEach((l) => l.classList.remove("is-lit"));
      return;
    }
    ind.style.opacity = 1;
    ind.style.left = `${a.offsetLeft}px`;
    ind.style.width = `${a.offsetWidth}px`;
    links.forEach((l) => l.classList.toggle("is-lit", l === a));
  }
  const paint = () => move(going || lit || active);

  let settleT = 0;
  function settle() {
    clearTimeout(settleT);
    settleT = setTimeout(() => { going = null; onSettle?.(); paint(); }, going ? 220 : 0);
  }

  links.forEach((a) => {
    if (a.getAttribute("href") === "index.html#call") a.addEventListener("click", backToCall);
    // sulle dita pointerenter arriva al tocco e farebbe saltare la capsula
    a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { lit = a; paint(); } });
    a.addEventListener("click", (e) => {
      // la voce della pagina in cui si è già: torna in cima invece di ricaricarla
      if (a.getAttribute("aria-current") === "page") { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); return; }
      going = a; lit = null; paint(); settle();
    });
  });
  pill.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { lit = null; paint(); } });
  addEventListener("scroll", () => { if (going) settle(); }, { passive: true });
  addEventListener("resize", paint);
  // tornando indietro la pagina può arrivare dalla cache con la capsula
  // ferma sulla voce cliccata
  addEventListener("pageshow", (e) => { if (e.persisted) { going = lit = null; paint(); } });

  return {
    links,
    paint,
    get active() { return active; },
    setActive(a) { if (a !== active) { active = a; paint(); } },
  };
}
