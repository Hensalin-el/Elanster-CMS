/* Shared motion + interactions. Respects prefers-reduced-motion. */
(function () {
  document.documentElement.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header scroll state
  const header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (menuBtn && nav) {
    const close = () => { menuBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); };
    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('is-open')) return;
      if (e.target.closest('.nav') || e.target.closest('.menu-btn')) return;
      close();
    });
  }

  // Generic reveal observer
  const io = !reduce && 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }) : null;

  function observe(el) {
    if (reduce) { el.classList.add('is-in'); return; }
    if (io) io.observe(el); else el.classList.add('is-in');
  }

  // [data-reveal] with optional stagger children
  document.querySelectorAll('[data-reveal]').forEach((el) => observe(el));
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    const kids = group.children;
    for (let i = 0; i < kids.length; i++) {
      kids[i].style.setProperty('--d', (i * 80) + 'ms');
      if (!kids[i].hasAttribute('data-reveal')) kids[i].setAttribute('data-reveal', '');
      observe(kids[i]);
    }
  });

  // Word-by-word reveal
  document.querySelectorAll('[data-words]').forEach((el) => {
    if (el.dataset.wordsReady) return;
    el.dataset.wordsReady = '1';
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.textContent = '';
    const words = text.split(' ');
    words.forEach((word, i) => {
      const w = document.createElement('span');
      w.className = 'w';
      const wi = document.createElement('span');
      wi.className = 'wi';
      wi.style.setProperty('--d', (i * 45) + 'ms');
      wi.textContent = word;
      w.appendChild(wi);
      el.appendChild(w);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    observe(el);
  });

  // Counters
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count || '0');
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const decimals = (String(el.dataset.count).split('.')[1] || '').length;
    const dur = reduce ? 0 : 1400;
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      if (dur === 0) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (reduce || !('IntersectionObserver' in window)) { run(); return; }
    const cio = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { run(); cio.disconnect(); }
    }, { threshold: 0.4 });
    cio.observe(el);
  });

  // Tilt
  if (!reduce) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--rx', '0deg');
      });
    });
  }

  // Magnetic
  if (!reduce) {
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.translate = (x * 0.18).toFixed(1) + 'px ' + (y * 0.18).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', () => { el.style.translate = '0 0'; });
    });
  }

  // Sticky process steps activation
  const steps = document.querySelectorAll('.step');
  if (steps.length && !reduce && 'IntersectionObserver' in window) {
    const sio = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-active', e.isIntersecting));
    }, { threshold: 0.55 });
    steps.forEach((s) => sio.observe(s));
  } else {
    steps.forEach((s) => s.classList.add('is-active'));
  }

  // Bars (if any)
  document.querySelectorAll('[data-bars]').forEach((el) => observe(el));
})();
