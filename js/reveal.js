// Comparsa dei blocchi .reveal (CSS: salgono e si accendono con la classe .in).
// L'IntersectionObserver da solo non basta: scorrendo veloce (rotella a scatti,
// scroll lungo, link a una sezione) un blocco può passare da sotto a sopra lo
// schermo senza mai risultare visibile, e restava trasparente per sempre
// (galleria del progetto, 11/12/2026). Per questo allo scroll si accende anche
// tutto quello che è già stato superato.
export function initReveal(selector = ".reveal") {
  let left = [...document.querySelectorAll(selector)];
  const show = (el) => { el.classList.add("in"); io.unobserve(el); };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) show(e.target); });
  }, { rootMargin: "0px 0px -8% 0px" });
  left.forEach((el) => io.observe(el));

  let raf = 0;
  const sweep = () => {
    raf = 0;
    const h = innerHeight;
    left = left.filter((el) => {
      if (el.classList.contains("in")) return false;
      if (el.getBoundingClientRect().top < h * 0.92) { show(el); return false; }
      return true;
    });
    if (!left.length) removeEventListener("scroll", ask);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(sweep); };
  addEventListener("scroll", ask, { passive: true });
  ask();
}
