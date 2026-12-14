/* The "world": a sunny field and sky under a wireframe room, drawn on a canvas.
   Shared by the intro (intro.js) and the page background (site.js).
   NFWorld(canvas) -> { resize(), draw(mx, my, advance), land, horizon }
   mx, my: pointer in -1..1 (parallax); advance: how far the floor grid moves this frame. */
window.NFWorld = function NFWorld(canvas) {
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const api = { land: null, horizon: 0, W: 0, H: 0 };
  let phase = 0;

  api.resize = function resize() {
    const r = canvas.getBoundingClientRect();
    const W = (canvas.width = Math.max(1, Math.round(r.width * DPR)));
    const H = (canvas.height = Math.max(1, Math.round(r.height * DPR)));
    api.W = W; api.H = H;
    const land = document.createElement('canvas'); land.width = W; land.height = H;
    const g = land.getContext('2d');
    const hz = H * 0.37;
    let gr = g.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#3a74cf'); gr.addColorStop(0.6, '#8fb9e8'); gr.addColorStop(1, '#dce8f1');
    g.fillStyle = gr; g.fillRect(0, 0, W, hz + 2);
    for (let i = 0; i < 14; i++) {                                  // soft clouds
      const x = rand(0, W), y = rand(hz * 0.35, hz * 0.95), rr = rand(W * 0.05, W * 0.16);
      const c = g.createRadialGradient(x, y, 0, x, y, rr);
      c.addColorStop(0, `rgba(255,255,255,${rand(0.25, 0.5)})`); c.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rr, rr * 0.35, 0, 0, Math.PI * 2); g.fill();
    }
    const ridge = (base, amp, color, seed) => {                      // distant hills and tree line
      g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) {
        const y = base - amp * (0.5 + 0.3 * Math.sin((x / W) * 7 + seed) + 0.2 * Math.sin((x / W) * 31 + seed * 3) + 0.12 * Math.sin((x / W) * 97 + seed));
        g.lineTo(x, y);
      }
      g.lineTo(W, H); g.fill();
    };
    ridge(hz + 4, H * 0.025, '#6e8a63', 1.3);
    ridge(hz + 10, H * 0.03, '#2f4b24', 4.1);
    gr = g.createLinearGradient(0, hz + 10, 0, H);
    gr.addColorStop(0, '#9dbb62'); gr.addColorStop(0.25, '#76a03c'); gr.addColorStop(1, '#3c6a1d');
    g.fillStyle = gr; g.fillRect(0, hz + 10, W, H - hz);
    for (let i = 0; i < 5; i++) {                                    // far field patches
      g.fillStyle = i % 2 ? 'rgba(200,210,120,.35)' : 'rgba(60,100,30,.3)';
      g.fillRect(0, hz + 12 + i * H * 0.012, W, H * 0.006);
    }
    for (let i = 0; i < (W * H) / 900; i++) {                       // grass texture, bigger near the bottom
      const y = rand(hz + 12, H), k = (y - hz) / (H - hz);
      g.fillStyle = Math.random() < 0.5 ? `rgba(30,60,15,${0.12 + k * 0.2})` : `rgba(190,220,120,${0.06 + k * 0.12})`;
      g.fillRect(rand(0, W), y, 1 + k * 3 * DPR, 1 + k * 2 * DPR);
    }
    api.land = land; api.horizon = hz;
    return api;
  };

  api.draw = function draw(mx = 0, my = 0, advance = 0) {
    const { W, H, land, horizon } = api;
    if (!land) return;
    phase = (((phase + advance) % 1) + 1) % 1;
    const g = canvas.getContext('2d');
    g.drawImage(land, 0, 0);
    const vx = W * 0.5 + mx * W * 0.03, vy = horizon + my * H * 0.015;
    g.lineWidth = 1.5 * DPR;
    g.strokeStyle = 'rgba(240,250,230,.38)';                         // floor grid, drifting towards you
    g.beginPath();
    for (let i = -14; i <= 14; i++) { g.moveTo(vx + i * W * 0.012, vy + 8 * DPR); g.lineTo(vx + i * W * 0.22, H); }
    for (let k = 1; k < 26; k++) {
      const y = vy + (H - vy) * (1.1 / (k - phase));
      if (y > vy + 8 * DPR && y < H) { g.moveTo(0, y); g.lineTo(W, y); }
    }
    g.stroke();
    g.strokeStyle = 'rgba(20,30,45,.5)';                             // sky: a curved wireframe wall
    g.beginPath();
    for (let i = -9; i <= 9; i++) {
      const x = vx + i * W * 0.085;
      g.moveTo(x + i * W * 0.02, 0);
      g.quadraticCurveTo(x - i * W * 0.012, vy * 0.6, vx + i * W * 0.06, vy);
    }
    for (const f of [0.08, 0.3, 0.62]) { g.moveTo(0, vy * f); g.lineTo(W, vy * f); }
    g.moveTo(0, vy); g.lineTo(W, vy);
    g.stroke();
  };

  return api;
};
