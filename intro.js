/* Intro sequence: a CLI login types itself, pixels fill the screen and resolve into a
   wireframe room over a sunny field with an "attention" panel; CONFIRM dissolves into the site.
   Runs only when the inline script in <head> added .intro to <html> (first visit this session,
   or ?intro in the URL). Esc or SKIP INTRO ends it at any point. */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('intro')) return;
  window.__nfIntro = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let skipped = false, fast = false, done = false;

  // ---- DOM -------------------------------------------------------------------------------
  const root = document.createElement('div');
  root.className = 'intro-root';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Intro');
  root.innerHTML = `
    <div class="intro-cli" aria-hidden="true"></div>
    <div class="intro-scene">
      <canvas class="bgc"></canvas>
      <div class="intro-shade"></div>
      <div class="intro-ghost" aria-hidden="true">Nicholas</div>
      <div class="intro-count" aria-hidden="true">09</div>
      <div class="intro-ring" aria-hidden="true"></div>
      <div class="intro-dots" aria-hidden="true"><i></i><i></i></div>
      <div class="intro-panel-wrap"><div class="intro-panel">
        <h2 class="intro-title">ATTENTION</h2>
        <div class="intro-box">
          <p>This portfolio runs on highly experimental, student-built software.</p>
          <p class="rec">System recommendation:</p>
          <p class="big">CURIOUS VISITORS ONLY</p>
          <span class="intro-info" aria-hidden="true">i</span>
          <button type="button" class="intro-confirm">CONFIRM</button>
        </div>
      </div></div>
    </div>
    <button type="button" class="intro-skip">SKIP INTRO ›</button>`;
  const pixels = document.createElement('canvas');
  pixels.className = 'intro-pixels';
  pixels.setAttribute('aria-hidden', 'true');

  const cli = root.querySelector('.intro-cli');
  const scene = root.querySelector('.intro-scene');
  const bgc = root.querySelector('.bgc');
  const panel = root.querySelector('.intro-panel');
  const confirmBtn = root.querySelector('.intro-confirm');
  const count = root.querySelector('.intro-count');

  const page = [...document.body.children];
  page.forEach((el) => el.setAttribute('inert', ''));
  document.body.append(root, pixels);

  // ---- 1. CLI ----------------------------------------------------------------------------
  const cursor = document.createElement('span');
  cursor.className = 'cur';
  const span = (text, cls) => { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; return s; };
  async function type(text, cls, perChar = 45) {
    const s = span('', cls);
    cursor.before(s);
    for (const ch of text) { s.textContent += ch; if (!fast) await sleep(perChar + rand(-15, 25)); }
  }
  const out = (text, cls) => cursor.before(span(text, cls));
  const nl = () => out('\n');
  const pause = (ms) => (fast ? Promise.resolve() : sleep(ms));

  async function runCli() {
    cli.append(cursor);
    out('nf-os 2.6  (tty1)', 'dim'); nl(); nl(); await pause(350);
    out('login: '); await type('visitor'); nl(); await pause(200);
    out('password: '); await type('••••••••', '', 30); nl(); await pause(150);
    out('authenticating'); for (let i = 0; i < 6; i++) { out('.'); await pause(110); } out(' ok', 'ok'); nl();
    out('last login: just now, from your browser', 'dim'); nl(); nl(); await pause(250);
    out('$ ', 'acc'); await type('ls ~/projects'); nl(); await pause(150);
    out('morphix/    clawd-buddy/'); nl(); await pause(250);
    out('$ ', 'acc'); await type('./enter --world'); nl(); await pause(150);
    out('loading world'); for (let i = 0; i < 3; i++) { out('.'); await pause(160); }
    await pause(250);
  }

  // ---- 2. Scene background: the shared world (world.js) ---------------------------------
  const world = window.NFWorld(bgc);
  let mx = 0, my = 0, tx = 0, ty = 0, last = 0, raf = 0;
  function sizeCanvas(c) {
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * DPR); c.height = Math.round(r.height * DPR);
    return [c.width, c.height];
  }
  const paintLand = () => world.resize();
  function drawScene(t) {
    const dt = last ? Math.min(t - last, 50) : 16; last = t;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    world.draw(mx, my, dt * 0.00018);
    raf = requestAnimationFrame(drawScene);
  }
  function onMove(e) {
    tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1;
    panel.style.transform = `rotateY(${tx * 7}deg) rotateX(${-ty * 5}deg)`;
    scene.querySelector('.intro-ghost').style.transform = `translate(${-tx * 14}px, ${-ty * 8}px)`;
    scene.querySelector('.intro-ring').style.transform = `translate(${tx * 10}px, ${ty * 10}px)`;
  }

  // ---- 3. Pixel transitions --------------------------------------------------------------
  function grid() {
    const [cw, ch] = sizeCanvas(pixels);
    const cell = Math.max(14, Math.round(Math.min(cw, ch) / 34));
    const cols = Math.ceil(cw / cell), rows = Math.ceil(ch / cell);
    const order = [...Array(cols * rows).keys()];
    for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    return { cell, cols, rows, order, g: pixels.getContext('2d') };
  }
  /** Colors for each cell: sampled from a canvas (so the mosaic resolves into it), or a palette. */
  function colorsFrom(source, cols, rows) {
    const s = document.createElement('canvas'); s.width = cols; s.height = rows;
    const sg = s.getContext('2d'); sg.drawImage(source, 0, 0, cols, rows);
    const d = sg.getImageData(0, 0, cols, rows).data;
    return (i) => `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`;
  }
  const palette = (list) => (i) => list[(i * 2654435761 >>> 0) % list.length];
  async function pixelFill(colorOf, ms) {
    const { cell, cols, order, g } = grid();
    pixels.style.display = 'block';
    const start = performance.now();
    let n = 0;
    while (n < order.length) {
      const target = Math.min(order.length, Math.ceil(order.length * ((performance.now() - start) / ms) ** 1.4));
      for (; n < target; n++) {
        const i = order[n];
        g.fillStyle = colorOf(i);
        g.fillRect((i % cols) * cell, ((i / cols) | 0) * cell, cell, cell);
      }
      await new Promise(requestAnimationFrame);
    }
    return { cell, cols, order, g };
  }
  async function pixelClear(state, ms) {
    const { cell, cols, order, g } = state;
    const start = performance.now();
    let n = 0;
    while (n < order.length) {
      const target = Math.min(order.length, Math.ceil(order.length * ((performance.now() - start) / ms)));
      for (; n < target; n++) { const i = order[n]; g.clearRect((i % cols) * cell, ((i / cols) | 0) * cell, cell, cell); }
      await new Promise(requestAnimationFrame);
    }
    pixels.style.display = 'none';
  }

  // ---- Flow ------------------------------------------------------------------------------
  let countTimer = 0;
  async function showScene() {
    paintLand();
    const { cols, rows } = grid();
    const state = await pixelFill(colorsFrom(world.land, cols, rows), fast ? 350 : 900);
    if (done) return;
    cli.remove();
    scene.classList.add('on');
    raf = requestAnimationFrame(drawScene);
    await sleep(120);
    await pixelClear(state, 650);
    if (done) return;
    addEventListener('pointermove', onMove);
    confirmBtn.focus({ preventScroll: true });
    let n = 9;
    countTimer = setInterval(() => { n = Math.max(0, n - 1); count.textContent = String(n).padStart(2, '0'); if (!n) clearInterval(countTimer); }, 1000);
  }

  async function finish(animated) {
    if (done) return;
    done = true;
    try { sessionStorage.setItem('nf-intro-seen', '1'); } catch (e) { /* private mode: intro may show again */ }
    clearInterval(countTimer);
    removeEventListener('pointermove', onMove);
    removeEventListener('keydown', onKey);
    let state = null;
    if (animated) state = await pixelFill(palette(['#05070a', '#0b0e13', '#05070a', '#f4f6fb', '#05070a', '#0b0e13', '#05070a', '#f5c518']), 600);
    cancelAnimationFrame(raf);
    root.remove();
    page.forEach((el) => el.removeAttribute('inert'));
    html.classList.remove('intro');
    if (state) await pixelClear(state, 550);
    pixels.remove();
  }

  function onKey(e) {
    if (e.key === 'Escape') { skipped = true; finish(false); }
    else if (!scene.classList.contains('on')) fast = true; // any key speeds up the login
  }
  addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', (e) => { if (!scene.classList.contains('on') && !e.target.closest('.intro-skip')) fast = true; });
  root.querySelector('.intro-skip').addEventListener('click', () => { skipped = true; finish(false); });
  confirmBtn.addEventListener('click', () => finish(true));
  addEventListener('resize', () => { if (scene.classList.contains('on') && !done) paintLand(); });

  (async () => {
    await runCli();
    if (!skipped) await showScene();
  })();
})();
