/* Prenota una call: calendario Cal.com incorporato nella sezione #call.
   CAL_LINK è "utente/tipo-di-evento" dell'account Cal.com di MKA. Per ora è
   l'evento di mezz'ora dell'account di MKA (novembre 2026). */
export const CAL_LINK = "mka-mxgoxl/30min";

const BOX = "#calInline";
const YELLOW = "#DBD010";

// snippet ufficiale di Cal.com: mette in coda le chiamate finché embed.js non è caricato
function loader() {
  (function (C, A, L) {
    const p = (a, ar) => a.q.push(ar);
    const d = C.document;
    C.Cal = C.Cal || function () {
      const cal = C.Cal;
      const ar = arguments;
      if (!cal.loaded) {
        cal.ns = {};
        cal.q = cal.q || [];
        d.head.appendChild(d.createElement("script")).src = A;
        cal.loaded = true;
      }
      if (ar[0] === L) {
        const api = function () { p(api, arguments); };
        const ns = ar[1];
        api.q = api.q || [];
        if (typeof ns === "string") {
          cal.ns[ns] = cal.ns[ns] || api;
          p(cal.ns[ns], ar);
          p(cal, ["initNamespace", ns]);
        } else p(cal, ar);
        return;
      }
      p(cal, ar);
    };
  })(window, "https://app.cal.com/embed/embed.js", "init");
}

let mounted = false;
function mount() {
  if (mounted) return;
  mounted = true;
  loader();
  const Cal = window.Cal;
  Cal("init", "mka", { origin: "https://app.cal.com" });
  Cal.ns.mka("inline", {
    elementOrSelector: BOX,
    calLink: CAL_LINK,
    config: { layout: "month_view", theme: "dark", useSlotsViewOnSmallScreen: "true" },
  });
  // il link di riserva serve solo se il calendario non arriva
  Cal.ns.mka("on", {
    action: "linkReady",
    callback: () => document.querySelector(BOX).closest(".cal-wrap").classList.add("is-ready"),
  });
  Cal.ns.mka("ui", {
    theme: "dark",
    layout: "month_view",
    hideEventTypeDetails: false,
    // fondo nero come il sito, giallo del branding sui giorni e sui bottoni
    cssVarsPerTheme: {
      dark: {
        "cal-brand": YELLOW, "cal-brand-emphasis": "#BEB50E", "cal-brand-text": "#000000",
        "cal-bg": "#000000", "cal-bg-muted": "#000000", "cal-bg-subtle": "#141414", "cal-bg-emphasis": "#1f1f1f",
        "cal-text": "#F1EDE4", "cal-text-emphasis": "#F1EDE4",
        "cal-border": "#3a3a3a", "cal-border-subtle": "#262626", "cal-border-booker": "#262626",
        // prova squadrata: angoli dritti anche nel calendario
        "cal-radius": "0px", "cal-radius-sm": "0px", "cal-radius-md": "0px", "cal-radius-lg": "0px",
        "cal-radius-xl": "0px", "cal-radius-2xl": "0px", "cal-radius-full": "0px",
      },
    },
  });
}

// Il calendario si monta all'inizio della visita e resta carico: chi preme
// "Prenota una call" (dall'apertura o dalla pillola) lo trova già pronto.
// Pesa, quindi parte dopo il caricamento della pagina, nel primo momento
// libero del browser, per non togliere banda e tempo a intro, mosaico e
// showreel. Se prima di allora il puntatore, un tocco o il focus arrivano su
// un link alla call, o se si arriva con index.html#call, parte subito.
export function initCal({ now = false } = {}) {
  if (!document.querySelector(BOX)) return;
  const early = (e) => { if (e.target instanceof Element && e.target.closest('a[href="#call"]')) start(); };
  const intents = ["pointerover", "touchstart", "focusin"];
  function start() {
    intents.forEach((t) => removeEventListener(t, early, true));
    mount();
  }
  // arrivando già diretti alla call (index.html#call, o `now` da js/main.js
  // quando un'altra pagina è tornata qui per la call) parte subito
  if (now || location.hash === "#call") return start();
  intents.forEach((t) => addEventListener(t, early, { capture: true, passive: true }));
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 300));
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
}
