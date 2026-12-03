(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ACCENT = '250,110,67';

  function setup(canvas, draw, init) {
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, state = null, raf = 0, visible = true, t0 = performance.now();
    function size() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state = init(w, h);
    }
    function frame(now) {
      if (visible) draw(ctx, w, h, state, (now - t0) / 1000);
      if (!reduce) raf = requestAnimationFrame(frame);
    }
    size();
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); }).observe(canvas.parentElement); else window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    }
    if (reduce) draw(ctx, w, h, state, 2); else raf = requestAnimationFrame(frame);
  }

  var hero = document.querySelector('canvas.fx-particles');
  if (hero) {
    var mouse = { x: -999, y: -999 };
    hero.parentElement.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    setup(hero, function (ctx, w, h, ps, t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.x += p.vx; p.y += p.vy;
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { var f = (1 - d2 / 14400) * 0.6; p.x += dx * f * 0.05; p.y += dy * f * 0.05; }
        if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
        if (p.y < -5) p.y = h + 5; if (p.y > h + 5) p.y = -5;
        var a = p.a * (0.55 + 0.45 * Math.sin(t * p.tw + p.ph));
        if (p.big) { var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, 'rgba(227,219,216,' + a * 0.5 + ')'); g.addColorStop(0.6, 'rgba(227,219,216,' + a * 0.18 + ')'); g.addColorStop(1, 'rgba(227,219,216,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); continue; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fillStyle = p.hot ? 'rgba(' + ACCENT + ',' + a + ')' : 'rgba(227,219,216,' + a * 0.8 + ')';
        ctx.fill();
      }
    }, function (w, h) {
      var n = Math.round(Math.min(160, Math.max(50, w * h / 9000))), ps = [];
      for (var i = 0; i < n; i++) ps.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + 0.4, vx: (Math.random() - 0.5) * 0.22, vy: -Math.random() * 0.25 - 0.03, a: Math.random() * 0.6 + 0.2, tw: Math.random() * 2 + 0.5, ph: Math.random() * 6, hot: Math.random() < 0.22 });
      for (var b = 0; b < 22; b++) { var tt = Math.random(); ps.push({ big: true, x: tt * w, y: h * (0.75 - tt * 0.45) + (Math.random() - 0.5) * h * 0.3, r: 8 + Math.random() * 30, vx: (Math.random() - 0.5) * 0.12, vy: -Math.random() * 0.08, a: 0.25 + Math.random() * 0.5, tw: 0.4 + Math.random() * 0.6, ph: Math.random() * 6 }); }
      return ps;
    });
  }

  var net = document.querySelector('canvas.fx-neural');
  if (net) {
    setup(net, function (ctx, w, h, s, t) {
      ctx.clearRect(0, 0, w, h);
      var glow = ctx.createRadialGradient(w / 2, h * 0.1, 0, w / 2, h * 0.1, h * 0.9);
      glow.addColorStop(0, 'rgba(' + ACCENT + ',0.28)'); glow.addColorStop(1, 'rgba(' + ACCENT + ',0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      var i, j, e, a, b, k;
      ctx.lineWidth = 1;
      for (i = 0; i < s.edges.length; i++) {
        e = s.edges[i]; a = s.nodes[e[0]]; b = s.nodes[e[1]];
        ctx.strokeStyle = 'rgba(227,219,216,0.12)';
        ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
        k = ((t * 0.35 + e[2]) % 1);
        var px = (a.x + (b.x - a.x) * k) * w, py = (a.y + (b.y - a.y) * k) * h;
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 6.2832);
        ctx.fillStyle = 'rgba(' + ACCENT + ',' + (0.9 - Math.abs(k - 0.5) * 0.9) + ')'; ctx.fill();
      }
      for (i = 0; i < s.nodes.length; i++) {
        var n = s.nodes[i], pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + n.ph);
        ctx.beginPath(); ctx.arc(n.x * w, n.y * h, 3 + pulse * 2.2, 0, 6.2832);
        ctx.fillStyle = 'rgba(' + ACCENT + ',' + (0.55 + pulse * 0.45) + ')'; ctx.fill();
      }
    }, function () {
      var layers = [3, 5, 5, 3], nodes = [], edges = [], idx = [], i, j, L;
      for (L = 0; L < layers.length; L++) {
        idx[L] = [];
        for (i = 0; i < layers[L]; i++) {
          idx[L].push(nodes.length);
          nodes.push({ x: 0.12 + 0.76 * L / (layers.length - 1), y: 0.15 + 0.7 * (i + 0.5) / layers[L], ph: Math.random() * 6 });
        }
      }
      for (L = 0; L < layers.length - 1; L++) for (i = 0; i < idx[L].length; i++) for (j = 0; j < idx[L + 1].length; j++) edges.push([idx[L][i], idx[L + 1][j], Math.random()]);
      return { nodes: nodes, edges: edges };
    });
  }
})();

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  var rules = [
    ['.hero .label', -260, 0], ['.hero .lead', -260, 0], ['.hero .hero-actions', 320, 0], ['.hero .window', 0, 90],
    ['.stat', 0, -90], ['main section:not(.hero) h2', 0, 60], ['main section:not(.hero) .label', 0, 20],
    ['.rows li', 0, 40], ['.card', 0, 40], ['.plan', 0, 40], ['.step', 0, 40], ['.panel', 0, 40], ['details', 0, 40],
    ['.help', 0, 60], ['.stage', 0, 40], ['.wordmark', 0, 90], ['.legal', 0, 20]
  ];
  var done = new WeakSet();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target; io.unobserve(el);
      var d = el._m;
      var a = el.animate(
        [{ translate: d.x + 'px ' + d.y + 'px', opacity: d.fade ? 0 : 1 }, { translate: '0px 0px', opacity: 1 }],
        { duration: 900, delay: d.delay, easing: 'cubic-bezier(.22,.8,.2,1)', fill: 'backwards' }
      );
      a.onfinish = function () { el.style.translate = ''; if (d.fade) el.style.opacity = ''; };
      if (d.delay) setTimeout(function () { el.style.translate = ''; if (d.fade) el.style.opacity = ''; }, 0);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  if (!window.gsap) rules.forEach(function (r) {
    var list = document.querySelectorAll(r[0]);
    list.forEach(function (el, i) {
      if (done.has(el)) return; done.add(el);
      var kit = !!el.closest('[data-reveal],[data-stagger]') || el.hasAttribute('data-reveal');
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : i;
      el._m = { x: r[1], y: r[2], fade: !kit, delay: Math.min(sib, 6) * 90 };
      el.style.translate = r[1] + 'px ' + r[2] + 'px';
      if (!kit) el.style.opacity = '0';
      io.observe(el);
    });
  });
  var grid = document.querySelector('.hero .wrap.grid');
  if (grid) {
    var tick = false;
    var upd = function () {
      tick = false;
      var y = Math.min(window.scrollY, 900);
      grid.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
      grid.style.opacity = Math.max(0, 1 - y / 900).toFixed(2);
    };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  }
})();

(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = function () { return window.innerHeight; };
  var items = [];
  document.querySelectorAll('[data-scrollwords]').forEach(function (el) {
    var text = el.textContent.trim();
    if (!text || reduce) return;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var spans = text.split(/\s+/).map(function (w) {
      var s = document.createElement('span');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w + ' ';
      s.style.opacity = '.2';
      el.appendChild(s);
      return s;
    });
    items.push({ el: el, spans: spans });
  });
  var polys = document.querySelectorAll('.poly');

  var bars = document.querySelectorAll('[data-bar]');
  if ('IntersectionObserver' in window && bars.length) {
    var bio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); bio.unobserve(e.target); } });
    }, { threshold: 0.3 });
    bars.forEach(function (b) { bio.observe(b); });
  } else bars.forEach(function (b) { b.classList.add('is-in'); });

  var dock = document.querySelector('.dock');
  var dockText = dock && dock.querySelector('.dock-t');
  var dots = dock ? dock.querySelectorAll('.dock-dots i') : [];
  var secs = Array.prototype.slice.call(document.querySelectorAll('main > section'));
  var lastSec = -1;

  var tick = false;
  function update() {
    tick = false;
    var h = vh();
    items.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (h * 0.88 - r.top) / (r.height + h * 0.3)));
      var n = p * it.spans.length;
      it.spans.forEach(function (s, i) { s.style.opacity = (0.2 + 0.8 * Math.min(1, Math.max(0, n - i))).toFixed(2); });
    });
    if (polys.length) {
      var st = document.getElementById('statement');
      if (st) {
        var sr = st.getBoundingClientRect(), mid = sr.top + sr.height / 2 - h / 2;
        polys.forEach(function (pl, i) { pl.style.translate = '0px ' + (mid * (0.12 + i * 0.07)).toFixed(1) + 'px'; });
      }
    }
    if (dock && secs.length) {
      var idx = 0;
      for (var i = 0; i < secs.length; i++) { if (secs[i].getBoundingClientRect().top < h * 0.45) idx = i; }
      if (idx !== lastSec) {
        lastSec = idx;
        var t = secs[idx].getAttribute('data-dock');
        if (t && dockText && dockText.textContent !== t) dockText.textContent = t;
        var at = Math.round(idx / Math.max(1, secs.length - 1) * (dots.length - 1));
        for (var d = 0; d < dots.length; d++) dots[d].classList.toggle('is-on', d === at);
      }
    }
  }
  var req = function () { if (!tick) { tick = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
})();


/* moving star field: tsParticles (free, MIT) draws the drifting stars; the canvas below adds the soft glowing discs */
(function () {
  if (!window.tsParticles || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  window.__tsStars = true;
  var box = document.createElement("div"); box.id = "fx-stars"; box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:1";
  document.body.appendChild(box);
  window.tsParticles.load("fx-stars", {
    fullScreen: { enable: false }, fpsLimit: 60, detectRetina: true, background: { color: "transparent" },
    particles: {
      number: { value: window.innerWidth < 700 ? 60 : 150, density: { enable: true, area: 900 } },
      color: { value: ["#f5efe8", "#ffd9b8", "#cfd6ff"] }, shape: { type: "circle" },
      opacity: { value: { min: 0.15, max: 0.85 }, animation: { enable: true, speed: 0.6, sync: false } },
      size: { value: { min: 0.5, max: 2.2 } },
      move: { enable: true, speed: 0.28, direction: "none", random: true, straight: false, outModes: { default: "out" } }
    },
    interactivity: { detectsOn: "window", events: { onHover: { enable: true, mode: "repulse" }, resize: true }, modes: { repulse: { distance: 90, duration: 0.6 } } }
  });
})();

/* ambient dust on every screen + word-by-word heading reveals (the reference keeps a particle layer running the whole page and staggers its text) */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true'); cv.className = 'fx-ambient';
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:.9';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), ps = [], seen = true;
  function size() { W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); window.addEventListener('resize', size);
  var n = window.__tsStars ? 14 : (W < 700 ? 28 : 60);
  for (var i = 0; i < n; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: (window.__tsStars || Math.random() < .12) ? 5 + Math.random() * 9 : .6 + Math.random() * 1.6, a: .12 + Math.random() * .45, vx: (Math.random() - .3) * .18, vy: (Math.random() - .55) * .16, ph: Math.random() * 6.28 });
  document.addEventListener('visibilitychange', function () { seen = !document.hidden; });
  var sy = window.scrollY;
  (function loop(t) {
    requestAnimationFrame(loop); if (!seen) return;
    var d = window.scrollY - sy; sy = window.scrollY;
    ctx.clearRect(0, 0, W, H);
    for (var k = 0; k < ps.length; k++) {
      var p = ps[k]; p.x += p.vx; p.y += p.vy - d * (p.r > 3 ? .12 : .05);
      if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
      var tw = .6 + .4 * Math.sin(t / 1400 + p.ph);
      if (p.r > 3) { var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, 'rgba(235,225,215,' + (p.a * .5 * tw).toFixed(3) + ')'); g.addColorStop(1, 'rgba(235,225,215,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(240,235,230,' + (p.a * tw).toFixed(3) + ')'; ctx.fillRect(p.x, p.y, p.r, p.r); }
    }
  })(0);

  var heads = document.querySelectorAll('main section:not(.hero) h2, main section:not(.hero) .lead');
  var io2 = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return; io2.unobserve(en.target);
      en.target.querySelectorAll('.w-in').forEach(function (w, i) {
        w.animate([{ translate: '0 .55em', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 700, delay: Math.min(i, 24) * 45, easing: 'cubic-bezier(.22,.8,.2,1)', fill: 'backwards' });
      });
    });
  }, { threshold: .2 });
  heads.forEach(function (h) {
    if (h.hasAttribute('data-scrollwords') || h.hasAttribute('data-words') || h.closest('[data-scrollwords]')) return;
    var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodes = [], tn;
    while ((tn = walker.nextNode())) if (tn.nodeValue.trim()) nodes.push(tn);
    nodes.forEach(function (node) {
      var parts = node.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
      parts.forEach(function (s) { if (!s) return; if (/^\s+$/.test(s)) { frag.appendChild(document.createTextNode(s)); return; } var sp = document.createElement('span'); sp.className = 'w-in'; sp.style.display = 'inline-block'; sp.textContent = s; frag.appendChild(sp); });
      node.parentNode.replaceChild(frag, node);
    });
    io2.observe(h);
  });
})();

/* wavy dust field behind the statement section: a dense band of tiny specks and soft glowing discs that flow in slow waves around a bright core */
(function () {
  var sec = document.getElementById('statement'); if (!sec) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cv = document.createElement('canvas'); cv.className = 'fx-wave'; cv.setAttribute('aria-hidden', 'true');
  sec.insertBefore(cv, sec.firstChild);
  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), ps = [], on = false;
  function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; }
  function build() {
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ps = []; var n = W < 700 ? 260 : 620;
    for (var i = 0; i < n; i++) {
      var u = Math.random(), wide = Math.random() < .35, cy = H * .58 - Math.sin(u * Math.PI) * H * .06;
      var bx = u * W, by = cy + gauss() * H * (wide ? .42 : .13);
      var big = Math.random() < .07;
      ps.push({ bx: bx, by: by, r: big ? 5 + Math.random() * 11 : .5 + Math.random() * 1.5, a: big ? .1 + Math.random() * .22 : .18 + Math.random() * .6, sp: .5 + Math.random() * 1.2, ph: Math.random() * 6.28, amp: 10 + Math.random() * 34, big: big });
    }
  }
  build(); window.addEventListener('resize', build);
  new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(sec);
  (function loop(t) {
    requestAnimationFrame(loop); if (!on) return;
    ctx.clearRect(0, 0, W, H);
    var core = ctx.createRadialGradient(W / 2, H * .56, 0, W / 2, H * .56, Math.min(W, H) * .42);
    var pulse = .8 + .2 * Math.sin(t / 1800);
    core.addColorStop(0, 'rgba(210,214,224,' + (.2 * pulse).toFixed(3) + ')'); core.addColorStop(.35, 'rgba(120,125,140,' + (.07 * pulse).toFixed(3) + ')'); core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core; ctx.fillRect(0, 0, W, H);
    for (var k = 0; k < ps.length; k++) {
      var p = ps[k];
      var x = p.bx + Math.sin(t * .0005 * p.sp + p.by * .008 + p.ph) * p.amp + Math.cos(t * .0003 + p.bx * .004) * 8;
      var y = p.by + Math.cos(t * .0004 * p.sp + p.bx * .006 + p.ph) * p.amp * .7 + Math.sin(t * .0008 + p.bx * .01) * 10;
      var tw = .65 + .35 * Math.sin(t / 900 + p.ph);
      if (p.big) { var g = ctx.createRadialGradient(x, y, 0, x, y, p.r); g.addColorStop(0, 'rgba(235,236,240,' + (p.a * tw).toFixed(3) + ')'); g.addColorStop(1, 'rgba(235,236,240,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(240,240,244,' + (p.a * tw).toFixed(3) + ')'; ctx.fillRect(x, y, p.r, p.r); }
    }
    ctx.fillStyle = 'rgba(255,255,255,' + (.7 * pulse).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(W / 2, H * .56, 1.8, 0, 6.283); ctx.fill();
  })(0);
})();


/* services: one tile is open at a time; it changes on hover, focus or click and cycles by itself while nobody is pointing at it */
(function () {
  var box = document.querySelector('[data-acc]'); if (!box) return;
  var items = Array.prototype.slice.call(box.querySelectorAll('.acc-i')), cnt = box.querySelector('[data-acc-count]'), cur = 0, hold = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function open(i) { cur = i; items.forEach(function (el, k) { el.classList.toggle('on', k === i); var ar = el.querySelector('.acc-arr'); if (ar) ar.textContent = k === i ? '\u2197' : '\u2193'; }); if (cnt) cnt.textContent = (i + 1) + '/' + items.length; }
  items.forEach(function (el, k) { el.addEventListener('mouseenter', function () { hold = true; open(k); }); el.addEventListener('focus', function () { open(k); }); el.addEventListener('click', function () { open(k); }); });
  box.addEventListener('mouseleave', function () { hold = false; });
  var seen = false; new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
  if (!reduce) setInterval(function () { if (seen && !hold) open((cur + 1) % items.length); }, 3200);
})();
