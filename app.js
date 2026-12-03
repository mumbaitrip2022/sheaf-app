// Sheaf pages (everything except the homes, which use home.js): header edge + reading bar.
(() => {
  const top = document.querySelector(".top");
  if (!top) return;
  let raf = 0;
  const tick = () => {
    raf = 0;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    top.style.setProperty("--k", Math.min(1, Math.max(0, y / 150)).toFixed(3));
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  tick();
})();
