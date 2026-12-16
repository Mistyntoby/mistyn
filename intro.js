/* Intro sequence: a CLI login types itself, pixels fill the screen and resolve into the
   sunny wireframe field, then clear to reveal the site in front of it.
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
    </div>
    <button type="button" class="intro-skip">SKIP INTRO ›</button>`;
  const pixels = document.createElement('canvas');
  pixels.className = 'intro-pixels';
  pixels.setAttribute('aria-hidden', 'true');

  const cli = root.querySelector('.intro-cli');
  const bgc = root.querySelector('.bgc');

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

  // ---- 2. The world the mosaic resolves into (world.js) ----------------------------------
  const world = window.NFWorld(bgc);

  // ---- 3. Pixel transitions --------------------------------------------------------------
  function sizeCanvas(c) {
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * DPR); c.height = Math.round(r.height * DPR);
    return [c.width, c.height];
  }
  function grid() {
    const [cw, ch] = sizeCanvas(pixels);
    const cell = Math.max(14, Math.round(Math.min(cw, ch) / 34));
    const cols = Math.ceil(cw / cell), rows = Math.ceil(ch / cell);
    const order = [...Array(cols * rows).keys()];
    for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    return { cell, cols, rows, order, g: pixels.getContext('2d') };
  }
  /** Colors for each cell: sampled from a canvas, so the mosaic resolves into it. */
  function colorsFrom(source, cols, rows) {
    const s = document.createElement('canvas'); s.width = cols; s.height = rows;
    const sg = s.getContext('2d'); sg.drawImage(source, 0, 0, cols, rows);
    const d = sg.getImageData(0, 0, cols, rows).data;
    return (i) => `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`;
  }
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
  /** Pixels fill in the world's colours, then clear to reveal the site, which has the same world behind it. */
  async function enterWorld() {
    world.resize();
    const { cols, rows } = grid();
    const state = await pixelFill(colorsFrom(world.land, cols, rows), fast ? 350 : 900);
    if (done) return;
    await finish(true);
    await sleep(120);
    await pixelClear(state, 650);
    pixels.remove();
  }

  async function finish(animated) {
    if (done) return;
    done = true;
    try { sessionStorage.setItem('nf-intro-seen', '1'); } catch (e) { /* private mode: intro may show again */ }
    removeEventListener('keydown', onKey);
    root.remove();
    page.forEach((el) => el.removeAttribute('inert'));
    html.classList.remove('intro');
    if (!animated) pixels.remove();
  }

  function onKey(e) {
    if (e.key === 'Escape') { skipped = true; finish(false); }
    else fast = true; // any key speeds up the login
  }
  addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.intro-skip')) fast = true; });
  root.querySelector('.intro-skip').addEventListener('click', () => { skipped = true; finish(false); });

  (async () => {
    await runCli();
    if (!skipped) await enterWorld();
  })();
})();
