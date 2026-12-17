// Passaggi tra le pagine con le View Transitions del browser (Chrome, Edge,
// Safari recenti; altrove si cambia pagina e basta). L'elemento cliccato
// diventa un pezzo della pagina nuova:
//
//   progetto → tutti i progetti  il titolo del progetto vola sul titolo della
//                                sua riga (prima era la cornice che si
//                                stringeva nella riga: scartata da Niccolò)
//   voce o link → sezione        la parola cliccata ("Servizi", "Tutti i
//                                progetti"...) cresce e diventa il titolo
//   "Prenota call" → call        il bottone giallo si allarga sul calendario
//
// Quando non c'è niente in comune (tasto indietro, Showreel) resta lo stacco
// di base, uno stacco di montaggio breve (CSS, ::view-transition-*(root)).
//
// Script classico, caricato nell'<head> di ogni pagina, non un modulo:
// "pagereveal" scatta al primo disegno, prima che girino i moduli, e il
// gestore deve esserci già. Il browser fotografa la pagina vecchia a
// "pageswap" e la nuova a "pagereveal": lì si danno i nomi
// (view-transition-name) ai due elementi da collegare. I titoli d'arrivo sono
// nell'HTML e ci sono già. Le righe di progetti.html invece le costruisce un
// modulo dopo il primo disegno: per quelle il volo del titolo si guida a
// mano appena la riga c'è (landOnRow).
// L'apertura di un progetto da una miniatura ha la sua animazione
// (js/apri.js), che mette window.mkaNoVT: lì il passaggio si salta.
(function () {
  if (!("onpagereveal" in window)) return;

  var NAME_PJ = "vt-progetto", NAME_TITLE = "vt-titolo", NAME_CALL = "vt-call";
  var EASE = "cubic-bezier(.76, 0, .24, 1)";
  var DUR = 750;
  var root = document.documentElement;

  function file(u) { var f = u.pathname.split("/").pop(); return f === "" ? "index.html" : f; }
  function isProjects(u) { return file(u) === "progetti.html"; }
  function isProject(u) { return file(u) === "progetto.html"; }
  function name(el, n) { if (el) el.style.viewTransitionName = n; }
  // i nomi vanno tolti a passaggio finito: devono restare unici nella pagina
  function clearAfter(vt, els) {
    vt.finished.finally(function () { els.forEach(function (el) { if (el) el.style.viewTransitionName = ""; }); });
  }
  function titleFor(url) {
    if (url.hash && url.hash !== "#showreel") return document.querySelector(url.hash + " .sec-title");
    if (isProjects(url)) return document.querySelector("h1.sec-title");
    return null;
  }

  // "Prenota call" delle altre pagine può tornare alla home già nella
  // cronologia invece di caricare index.html#call (js/pill.js): la voce
  // d'arrivo è la home senza #call, ma il passaggio è lo stesso. La home lo
  // sa dalla chiave in sessionStorage (ricaricata, prima che giri js/main.js)
  // o da window.mkaToCall (tornata dalla cache: js/main.js l'ha già letta a
  // pageshow, che viene prima di pagereveal)
  function backToCall(a, to) {
    return file(to) === "index.html" && new URL(a.href).hash === "#call" && file(new URL(a.href)) === "index.html";
  }
  function arrivingToCall(here, fromCache) {
    if (here.hash === "#call" || fromCache) return true;
    try { return sessionStorage.getItem("mka-call") === "1"; } catch (e) { return false; }
  }

  var clicked = null; // ultimo link cliccato, per dargli il nome in pageswap
  document.addEventListener("click", function (e) {
    clicked = e.target.closest ? e.target.closest("a[href]") : null;
  }, true);

  // ─── pagina che se ne va ───
  addEventListener("pageswap", function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    if (window.mkaNoVT) { vt.skipTransition(); return; }
    var entry = e.activation && e.activation.entry;
    if (!entry || !entry.url) return;
    var to = new URL(entry.url), here = new URL(location.href), els = [];

    if (isProject(here) && isProjects(to)) {
      els.push(document.querySelector(".pj-title"));
      name(els[0], NAME_PJ);
    } else if (clicked && (new URL(clicked.href).href === to.href || backToCall(clicked, to))) {
      var call = (to.hash === "#call" || backToCall(clicked, to)) && clicked.matches(".pill-call, .btn-yellow");
      els.push(clicked);
      name(clicked, call ? NAME_CALL : NAME_TITLE);
    }
    clearAfter(vt, els);
  });

  // ─── pagina che arriva ───
  addEventListener("pagereveal", function (e) {
    var fromCache = window.mkaToCall;
    window.mkaToCall = false;
    var vt = e.viewTransition;
    if (!vt) return;
    var here = new URL(location.href);
    var fromUrl = (window.navigation && navigation.activation && navigation.activation.from && navigation.activation.from.url) || document.referrer;
    var from = fromUrl ? new URL(fromUrl) : null;
    var els = [];

    // nella pagina del progetto il passaggio prende il posto del volo della
    // miniatura (enter() di js/progetto.js): la cornice si vede subito
    if (isProject(here)) root.classList.remove("pj-enter");

    // si arriva su una sezione: ci si porta subito, prima della fotografia, e
    // quello che c'è già è "rivelato" senza transizione (le .reveal partono
    // trasparenti e la fotografia le prenderebbe così)
    var toCall = arrivingToCall(here, fromCache);
    var hash = toCall ? "#call" : here.hash;
    if (hash && hash !== "#showreel") {
      var sec = document.querySelector(hash);
      if (sec) {
        sec.scrollIntoView({ behavior: "instant" });
        var rs = [].slice.call(sec.querySelectorAll(".reveal"));
        rs.forEach(function (r) { r.style.transition = "none"; r.classList.add("in"); });
        vt.finished.finally(function () { rs.forEach(function (r) { r.style.transition = ""; }); });
      }
    }

    if (from && isProject(from) && isProjects(here)) {
      landOnRow(vt, from.searchParams.get("p"));
    } else {
      if (toCall) { els.push(document.querySelector("#call .cal-wrap")); name(els[0], NAME_CALL); }
      var t = titleFor(toCall ? new URL("#call", here) : here);
      if (t) { els.push(t); name(t, NAME_TITLE); }
    }
    clearAfter(vt, els);
  });

  // Il titolo del progetto (unico elemento con nome, fotografato nella pagina
  // vecchia) vola sul titolo della sua riga. La riga non c'era al primo
  // disegno: appena il modulo la costruisce si sostituisce l'animazione del
  // browser con una verso il suo titolo, alta quanto lui e con le proporzioni
  // della fotografia (niente deformazioni). Il titolo della riga si accende
  // mentre la fotografia si spegne.
  function landOnRow(vt, slug) {
    var GROUP = "::view-transition-group(" + NAME_PJ + ")";
    var t0 = performance.now();
    vt.ready.then(function () {
      (function wait() {
        var row = slug && document.querySelector('#rows a[href$="p=' + slug + '"]');
        if (!row) { if (performance.now() - t0 < 1200) requestAnimationFrame(wait); return; }
        if (row.getBoundingClientRect().bottom > innerHeight) row.scrollIntoView({ block: "center", behavior: "instant" });
        var t = row.querySelector(".t") || row;
        var r = t.getBoundingClientRect();
        var cs = getComputedStyle(root, GROUP);
        var w0 = parseFloat(cs.width), h0 = parseFloat(cs.height);
        var h1 = r.height, w1 = w0 && h0 ? h1 * (w0 / h0) : r.width;
        document.getAnimations().forEach(function (a) { if (a.effect && a.effect.pseudoElement === GROUP) a.cancel(); });
        var dur = Math.max(500, DUR - (performance.now() - t0));
        var fly = root.animate([
          { transform: cs.transform, width: cs.width, height: cs.height },
          { transform: "translate(" + r.left + "px, " + r.top + "px)", width: w1 + "px", height: h1 + "px" },
        ], { pseudoElement: GROUP, duration: dur, easing: EASE, fill: "forwards" });
        t.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: dur, easing: "linear" });
        vt.finished.finally(function () { fly.cancel(); });
      })();
    });
  }

  // tornando dalla cache la pagina deve poter ripartire con un passaggio
  addEventListener("pageshow", function (e) { if (e.persisted) window.mkaNoVT = false; });
})();
