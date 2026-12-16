/* Motion: hero entrance, scroll reveals, rails that lean harder while you scroll fast, card tilt.
   Everything is skipped when the OS asks for reduced motion; without JS the page is fully visible. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const html = document.documentElement;
  html.classList.add('motion');

  // ---- Hero entrance: split the headline into words that rise in, then the rest fades up -----
  const h1 = document.querySelector('.hero h1');
  if (h1) {
    let i = 0;
    const split = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
            w.append(inner); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    split(h1);
  }
  const start = () => requestAnimationFrame(() => html.classList.add('motion-in'));
  if (html.classList.contains('intro')) {
    new MutationObserver((_, mo) => { if (!html.classList.contains('intro')) { mo.disconnect(); start(); } })
      .observe(html, { attributes: true, attributeFilter: ['class'] });
  } else start();

  // ---- Heading decode: letters flicker through glyphs and lock in left to right -------------
  const GLYPHS = '#/<>[]=+*01░▒▓';
  function scramble(el) {
    const text = el.dataset.text || (el.dataset.text = el.textContent);
    el.setAttribute('aria-label', text);
    const t0 = performance.now(), dur = 520 + text.length * 25;
    cancelAnimationFrame(el._scr);
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), fixed = Math.floor(k * text.length);
      el.textContent = text.split('').map((c, i) => (i < fixed || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
      el.classList.toggle('scramble', k < 1);
      if (k < 1) el._scr = requestAnimationFrame(step); else { el.textContent = text; el.removeAttribute('aria-label'); }
    };
    el._scr = requestAnimationFrame(step);
  }
  window.NFScramble = scramble;

  // ---- Scroll reveals --------------------------------------------------------------------
  const groups = ['.section-head', '.grid .card', '.gallery figure', '.repo', '.award-list li', '.about > *', '.principle', '.stack-col', '.notice'];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      const h = e.target.matches('.section-head') && e.target.querySelector('h2');
      if (h) scramble(h);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((el, k) => {
    el.classList.add('reveal'); el.style.setProperty('--d', `${(k % 4) * 90}ms`); io.observe(el);
  }));

  // ---- Rails: lean and stretch with scroll speed, drift with scroll position ----------------
  const rails = document.querySelectorAll('.rail');
  let lastY = scrollY, v = 0, raf = 0;
  const tick = () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    v += (Math.max(-60, Math.min(60, dy)) - v) * 0.15;               // smoothed px/frame
    const p = y / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    rails.forEach((r) => {
      r.style.setProperty('--lean', (Math.abs(v) * 0.35).toFixed(2));   // extra degrees
      r.style.setProperty('--drift', `${((0.5 - p) * 18).toFixed(1)}vh`);
    });
    raf = Math.abs(v) > 0.05 ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  tick();

  // ---- Card tilt (mouse/trackpad only) ------------------------------------------------------
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.grid .card, .gallery figure').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
        card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }
})();
