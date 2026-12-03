/* Pinned starfield / galaxy canvas behind the whole site. */
(function () {
  const c = document.getElementById('galaxy');
  if (!c) return;
  const ctx = c.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, stars = [], nebula = null, raf = 0, t = 0;
  let mx = 0, my = 0, tx = 0, ty = 0, scrollY = window.scrollY || 0;
  let visible = !document.hidden;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeNebula() {
    nebula = document.createElement('canvas');
    nebula.width = Math.floor(w * dpr);
    nebula.height = Math.floor(h * dpr);
    const n = nebula.getContext('2d');
    n.scale(dpr, dpr);

    // The SVG behind this canvas carries the nebula. Keep only a faint dust layer here.
    n.globalAlpha = 0.035;
    for (let i = 0; i < Math.floor((w * h) / 5000); i++) {
      n.fillStyle = Math.random() > 0.5 ? '#fff' : '#ffd0c2';
      n.fillRect(rand(0, w), rand(0, h), 1, 1);
    }
    n.globalAlpha = 1;
  }

  function makeStars() {
    const count = Math.min(700, Math.floor((w * h) / 2600));
    stars = [];
    for (let i = 0; i < count; i++) {
      const layer = i < count * 0.55 ? 0.2 : i < count * 0.85 ? 0.5 : 1;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: rand(0.35, layer === 1 ? 1.6 : layer === 0.5 ? 1.1 : 0.8),
        a: rand(0.25, layer === 1 ? 0.95 : 0.65),
        tw: rand(0.4, 1.6),
        ph: rand(0, Math.PI * 2),
        layer,
        tint: Math.random() > 0.9 ? [255, 190, 170] : [235, 232, 255]
      });
    }
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeNebula();
    makeStars();
    draw(0);
  }

  function draw(dt) {
    t += dt;
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;
    ctx.clearRect(0, 0, w, h);
    if (nebula) ctx.drawImage(nebula, 0, 0, w, h);

    const sy = scrollY * 0.02;
    for (const s of stars) {
      const drift = reduce ? 0 : t * 0.000008 * (20 + s.layer * 30);
      let x = s.x + mx * s.layer * 14;
      let y = s.y - sy * s.layer + my * s.layer * 10 + drift * h;
      x = ((x % w) + w) % w;
      y = ((y % h) + h) % h;
      const tw = reduce ? 1 : 0.72 + 0.28 * Math.sin(t * 0.001 * s.tw + s.ph);
      const a = s.a * tw;
      ctx.fillStyle = `rgba(${s.tint[0]},${s.tint[1]},${s.tint[2]},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.layer === 1 && s.r > 1.2 && a > 0.6) {
        ctx.fillStyle = `rgba(255,255,255,${(a * 0.18).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  let last = 0;
  function frame(now) {
    if (!visible) { raf = 0; return; }
    const dt = Math.min(50, now - (last || now));
    last = now;
    draw(dt);
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || reduce) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { scrollY = window.scrollY || 0; }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / w - 0.5) * 0.6;
    ty = (e.clientY / h - 0.5) * 0.6;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible) start();
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });

  resize();
  if (!reduce) start();
})();
