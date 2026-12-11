// Testo battuto a macchina, carattere per carattere, con un cursore a blocco
// (crediti della pagina del progetto, in Datatype). Ogni pezzo di testo è
// diviso in due span: la parte già battuta e il resto, che occupa già il suo
// posto ma non si vede (visibility, non opacity). Così niente salti di
// impaginazione e gli a capo sono quelli finali fin dal primo carattere.
// A ogni caricamento, ricarica compresa, parte quando il blocco si vede; se
// è già stato superato compare intero.

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initTyping(box, { total = 1700, min = 7, max = 26, hold = 900 } = {}) {
  if (!box || reduced) return;

  // ogni nodo di testo non vuoto diventa [battuto][resto]
  const parts = [];
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach((n) => {
    const text = n.nodeValue.replace(/\s+/g, " ");
    const on = document.createElement("span");
    const off = document.createElement("span");
    on.className = "tw-on"; off.className = "tw-off";
    off.textContent = text;
    n.replaceWith(on, off);
    parts.push({ text, on, off });
  });
  if (!parts.length) return;
  box.classList.add("is-typing");

  const chars = parts.reduce((s, p) => s + p.text.length, 0);
  const step = Math.min(max, Math.max(min, total / chars)); // ms per carattere

  const finish = () => {
    parts.forEach((p) => { p.on.textContent = p.text; p.off.textContent = ""; p.on.classList.remove("tw-cur"); });
    box.classList.remove("is-typing");
  };

  const run = () => {
    let i = 0, done = 0, t0 = 0;
    const tick = (now) => {
      t0 ||= now;
      // quanti caratteri dovrebbero esserci a quest'ora: a ogni fotogramma se
      // ne battono anche più di uno, la velocità non dipende dagli fps
      const want = Math.floor((now - t0) / step);
      while (done < want && i < parts.length) {
        const p = parts[i];
        const n = Math.min(p.text.length, p.on.textContent.length + (want - done));
        done += n - p.on.textContent.length;
        p.on.textContent = p.text.slice(0, n);
        p.off.textContent = p.text.slice(n);
        p.on.classList.add("tw-cur");
        if (n === p.text.length && i < parts.length - 1) { p.on.classList.remove("tw-cur"); i++; }
        else if (n === p.text.length) break;
      }
      if (done < chars) return requestAnimationFrame(tick);
      // il cursore lampeggia un momento sull'ultimo carattere, poi se ne va
      box.classList.add("tw-end");
      setTimeout(() => { finish(); box.classList.remove("tw-end"); }, hold);
    };
    requestAnimationFrame(tick);
  };

  // Parte quando la prima riga è nello schermo (sopra l'88% dell'altezza) e
  // la sezione si vede davvero: niente partenza mentre la pagina del
  // progetto è ancora in apertura (.pj-enter la tiene trasparente, poi sfuma
  // in .8 s con .2 s di attesa, css/progetto.css). Un IntersectionObserver
  // non basta: dopo una ricarica la pagina si assesta senza scroll e non
  // riscattava, i crediti restavano fermi in fondo allo schermo.
  const root = document.documentElement;
  const first = parts[0].off.parentElement;
  let started = false, raf = 0, wake = 0;
  const check = () => {
    raf = 0;
    if (started) return;
    if (root.classList.contains("pj-enter")) return;
    const r = first.getBoundingClientRect();
    if (r.bottom < 0) { stop(); return finish(); } // già superato: tutto subito
    if (r.top > innerHeight * 0.88) return;
    if (Number(getComputedStyle(box).opacity) < 0.9) { clearTimeout(wake); wake = setTimeout(ask, 120); return; }
    stop(); run();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(check); };
  const mo = new MutationObserver(ask);
  const stop = () => {
    started = true; clearTimeout(wake); mo.disconnect();
    removeEventListener("scroll", ask); removeEventListener("resize", ask);
  };
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  ask();
}
