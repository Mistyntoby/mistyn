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

  // Section jumps: pixels sweep in the direction of travel and cover the screen, the page cuts
  // to the section, then the pixels shrink away the same way while its heading decodes. Each
  // cell grows from its centre with a bright leading edge on the way in, so the sweep reads as a scanline wave.
  // Plain smooth scroll under reduced motion.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let wiping = false;
  const DARK = ['#05070a', '#080b10', '#0b0e13', '#11151c'];
  const ease = (p) => 1 - (1 - p) ** 3;
  const cells = (w, h, down) => {
    const size = Math.max(18, Math.round(Math.min(w, h) / 20));
    const cols = Math.ceil(w / size), rows = Math.ceil(h / size), list = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const along = (down ? y : rows - 1 - y) / rows;                     // 0 at the leading edge
      const wave = Math.sin((x / cols) * Math.PI * 2) * 0.05;             // gentle bow across the width
      list.push({ x, y, key: Math.min(1, Math.max(0, along * 0.78 + wave + Math.random() * 0.2)), shade: DARK[(Math.random() * DARK.length) | 0], hot: Math.random() < 0.06 });
    }
    return { size, list };
  };
  /** cover: cells grow in; otherwise they shrink away. Each cell animates over `cell` ms, staggered by its key. */
  const play = (g, grid, cover, ms, dpr) => new Promise((done) => {
    const cell = ms * 0.45, spread = ms - cell, t0 = performance.now(), { size, list } = grid;
    const step = (t) => {
      const el = t - t0;
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      for (const c of list) {
        const p = Math.min(1, Math.max(0, (el - c.key * spread) / cell));
        const k = cover ? ease(p) : 1 - ease(p);
        if (k <= 0) continue;
        const s = size * k, cx = (c.x + 0.5) * size, cy = (c.y + 0.5) * size;
        g.fillStyle = cover && p > 0 && p < 0.4 ? (c.hot ? '#f5c518' : '#e9edf5') : c.shade;
        g.fillRect((cx - s / 2) * dpr, (cy - s / 2) * dpr, Math.ceil(s * dpr), Math.ceil(s * dpr));
      }
      if (el < ms) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  const jump = async (target, hash) => {
    if (wiping) return; wiping = true;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    const cv = document.createElement('canvas'); cv.className = 'wipe';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); document.body.appendChild(cv);
    const g = cv.getContext('2d');
    const down = hash === '#top' ? false : target.getBoundingClientRect().top > 0;
    await play(g, cells(w, h, down), true, 340, dpr);
    g.fillStyle = '#05070a'; g.fillRect(0, 0, cv.width, cv.height);           // fully covered: cut
    if (hash === '#top') scrollTo({ top: 0, behavior: 'instant' }); else target.scrollIntoView({ behavior: 'instant' });
    history.pushState(null, '', hash);
    const head = target.querySelector('.section-head h2, h1, .notice-title');
    if (head && window.NFScramble && !head.matches('h1')) window.NFScramble(head);
    await play(g, cells(w, h, down), false, 460, dpr);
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
