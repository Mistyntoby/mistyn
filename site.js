/* Page wiring: footer year, rail highlight, and the world behind the screen.
   The floor grid drifts slowly and moves forward as you scroll; the pointer adds parallax. */
(() => {
  document.getElementById('year').textContent = new Date().getFullYear();

  // Light up the rail link for the section you're reading: the last section whose top has passed
  // 40% of the window. (#top is <main>, which contains the others, so it can't be tracked by visibility.)
  // At the very bottom the last section wins, even if it is too short to reach that line.
  const links = document.querySelectorAll('.rail a[data-sec], .hud a[data-sec]');
  const hud = document.querySelector('.hud');
  const root = document.documentElement;
  const secs = ['projects', 'awards', 'about', 'contact'].map((id) => document.getElementById(id)).filter(Boolean);
  let current = '';
  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); }); } };
  // A clicked tab stays lit while the page scrolls to it, even if that section can't reach the line
  // (short sections at the bottom of a tall window). Any scroll input from the user releases it.
  let pinned = '';
  links.forEach((a) => a.addEventListener('click', () => { pinned = a.dataset.sec; pick(); }));
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, () => { if (pinned) { pinned = ''; onScroll(); } }, { passive: true }));
  const pick = () => {
    let id = 'top';
    const line = innerHeight * 0.4;
    secs.forEach((el) => { if (el.getBoundingClientRect().top <= line) id = el.id; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && secs.length) id = secs[secs.length - 1].id;
    if (pinned) id = pinned;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    if (id === current) return;
    current = id;
    // Keep the active HUD tab in view when the strip is wider than the screen.
    const tab = hud && hud.querySelector(`a[data-sec="${id}"]`);
    if (tab && hud.scrollWidth > hud.clientWidth) hud.scrollTo({ left: tab.offsetLeft - (hud.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
    links.forEach((a) => { const on = a.dataset.sec === id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  };
  if (links.length) {
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    pick();
  }

  // Card image viewers: thumbnails switch the slide and its caption.
  document.querySelectorAll('.card').forEach((card) => {
    const slides = card.querySelectorAll('.slide'), thumbs = card.querySelectorAll('.thumbs button'), cap = card.querySelector('.slide-cap');
    thumbs.forEach((b, i) => b.addEventListener('click', () => {
      slides.forEach((sl, k) => sl.classList.toggle('on', k === i));
      thumbs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
      if (cap) cap.textContent = slides[i].dataset.cap;
    }));
  });

  // Live clock in the screen's status line.
  const clock = document.querySelector('.clock');
  if (clock) { const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour12: false }); }; tick(); setInterval(tick, 1000); }

  // Section jumps: a quick pixel wipe covers the screen, the page cuts to the section, and the
  // pixels clear while its heading decodes. Plain smooth scroll under reduced motion.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let wiping = false;
  const cells = (w, h) => {
    const size = Math.max(16, Math.round(Math.min(w, h) / 22));
    const cols = Math.ceil(w / size), rows = Math.ceil(h / size), list = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) list.push([x, y, Math.random()]);
    // Sweep diagonally with some noise, so it reads as a wave rather than static.
    list.sort((a, b) => (a[0] + a[1] * 1.6 + a[2] * 9) - (b[0] + b[1] * 1.6 + b[2] * 9));
    return { size, list };
  };
  const play = (cv, g, grid, fill, ms) => new Promise((done) => {
    const t0 = performance.now(); let drawn = 0;
    const PAL = ['#05070a', '#0b0e13', '#05070a', '#11151c', '#05070a', '#0b0e13', '#1a1f28', '#05070a', '#0b0e13', '#11151c', '#f4f6fb', '#05070a', '#0b0e13', '#05070a', '#11151c', '#f5c518'];
    const step = (t) => {
      const want = Math.min(grid.list.length, Math.ceil(((t - t0) / ms) * grid.list.length));
      for (; drawn < want; drawn++) {
        const [x, y] = grid.list[drawn];
        if (fill) { g.fillStyle = PAL[(Math.random() * PAL.length) | 0]; g.fillRect(x * grid.size, y * grid.size, grid.size, grid.size); }
        else g.clearRect(x * grid.size, y * grid.size, grid.size, grid.size);
      }
      if (drawn < grid.list.length) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  const jump = async (target, hash) => {
    if (wiping) return; wiping = true;
    const cv = document.createElement('canvas'); cv.className = 'wipe';
    cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    const g = cv.getContext('2d');
    await play(cv, g, cells(cv.width, cv.height), true, 260);
    g.fillStyle = '#05070a'; g.fillRect(0, 0, cv.width, cv.height);           // fully covered: cut
    if (hash === '#top') scrollTo({ top: 0, behavior: 'instant' }); else target.scrollIntoView({ behavior: 'instant' });
    history.pushState(null, '', hash);
    const h = target.querySelector('.section-head h2, h1, .notice-title');
    if (h && window.NFScramble && !h.matches('h1')) window.NFScramble(h);
    await play(cv, g, cells(cv.width, cv.height), false, 380);
    cv.remove(); wiping = false;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || calm.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const hash = a.getAttribute('href'), target = hash.length > 1 && document.querySelector(hash);
    if (!target || a.classList.contains('skip')) return;
    e.preventDefault();
    jump(target, hash);
  });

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
