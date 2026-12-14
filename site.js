/* Page wiring: footer year, rail highlight, and the world behind the screen.
   The floor grid drifts slowly and moves forward as you scroll; the pointer adds parallax. */
(() => {
  document.getElementById('year').textContent = new Date().getFullYear();

  // Light up the rail link for the section in view.
  const links = document.querySelectorAll('.rail a[data-sec]');
  if (links.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.dataset.sec === e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['top', 'projects', 'awards', 'about', 'contact'].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  // The world.
  const canvas = document.querySelector('canvas.world');
  if (!canvas || !window.NFWorld) return;
  const world = window.NFWorld(canvas);
  world.resize();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) {
    world.draw(0, 0, 0);
    addEventListener('resize', () => { world.resize(); world.draw(0, 0, 0); });
    return;
  }
  let mx = 0, my = 0, tx = 0, ty = 0, lastY = scrollY, last = 0, raf = 0;
  const frame = (t) => {
    const dt = last ? Math.min(t - last, 50) : 16; last = t;
    const dy = scrollY - lastY; lastY = scrollY;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    world.draw(mx, my, dt * 0.00005 + dy * 0.0012);
    raf = requestAnimationFrame(frame);
  };
  const run = () => { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  // iOS fires resize when Safari's toolbar shows or hides; only repaint when the width really changes.
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; world.resize(); } });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
  run();
})();
