/* ============================================================
   measure-motion.js
   Run this in the browser console of a page you have the right
   to inspect. It records NUMBERS ONLY — no code, no images, no
   video files. Output: motion-spec.json (downloaded).

   Usage:
   1. Open the reference page in Chrome.
   2. Paste this whole file into DevTools Console. Press Enter.
   3. Wait for "motion-spec.json downloaded".
   4. Hover elements you care about, then run:
        window.__saveMotionSpec()
      to add before/after hover numbers.
   ============================================================ */
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const esc = (s) => (window.CSS && CSS.escape) ? CSS.escape(String(s)) : String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&');

  function selectorFor(el) {
    if (!el || el === document.body) return 'body';
    if (el.id && !/^\d/.test(el.id)) return '#' + esc(el.id);
    const parts = [];
    let cur = el;
    while (cur && cur !== document.body) {
      let part = cur.tagName.toLowerCase();
      const framerName = cur.getAttribute('data-framer-name');
      const appearId = cur.getAttribute('data-framer-appear-id');
      if (framerName) part += '[data-framer-name="' + framerName.replace(/"/g, '') + '"]';
      if (appearId) part += '[data-framer-appear-id="' + appearId + '"]';
      if (typeof cur.className === 'string' && cur.className.trim()) {
        part += '.' + cur.className.trim().split(/\s+/).slice(0, 2).map(esc).join('.');
      }
      const sameTag = cur.parentElement ? $$('*', cur.parentElement).filter(x => x.tagName === cur.tagName) : [];
      const nth = sameTag.indexOf(cur) + 1;
      if (nth > 0) part += ':nth-of-type(' + nth + ')';
      parts.unshift(part);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function motionStyles(el) {
    const c = getComputedStyle(el);
    return {
      transform: c.transform === 'none' ? 'none' : c.transform,
      opacity: Number(c.opacity),
      transitionDuration: c.transitionDuration,
      transitionTimingFunction: c.transitionTimingFunction,
      animationName: c.animationName,
      animationDuration: c.animationDuration,
      animationTimingFunction: c.animationTimingFunction,
      willChange: c.willChange,
      position: c.position
    };
  }

  function isMotion(el) {
    const s = motionStyles(el);
    return s.transform !== 'none'
      || s.opacity < 1
      || s.animationName !== 'none'
      || s.willChange !== 'auto'
      || s.position === 'sticky'
      || s.position === 'fixed'
      || (s.transitionDuration && s.transitionDuration !== '0s');
  }

  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function area(el) {
    const r = el.getBoundingClientRect();
    return Math.max(0, r.width) * Math.max(0, r.height);
  }

  const spec = {
    meta: {
      url: location.href,
      title: document.title,
      capturedAt: new Date().toISOString(),
      viewport: [innerWidth, innerHeight],
      docHeight: document.documentElement.scrollHeight,
      note: 'Numeric motion measurements only. No source code or media assets.'
    },
    elements: [],
    scroll: [],
    hover: [],
    clicks: []
  };

  async function measure() {
    console.log('[measure-motion] scanning…');
    const all = $$('body *');
    const candidates = all.filter(isMotion).sort((a, b) => area(b) - area(a)).slice(0, 600);

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const stops = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
    const cache = new Map();

    for (const el of candidates) {
      const sel = selectorFor(el);
      cache.set(el, sel);
      spec.elements.push({ selector: sel, tag: el.tagName.toLowerCase(), styles: motionStyles(el) });
    }

    for (let i = 0; i < stops.length; i++) {
      window.scrollTo(0, Math.round(maxScroll * stops[i]));
      await raf2();
      for (const el of candidates) {
        const s = motionStyles(el);
        const r = el.getBoundingClientRect();
        const rec = spec.scroll.find(x => x.selector === cache.get(el));
        if (!rec) {
          spec.scroll.push({
            selector: cache.get(el),
            samples: [{ p: stops[i], transform: s.transform, opacity: s.opacity, top: Math.round(r.top) }]
          });
        } else {
          rec.samples.push({ p: stops[i], transform: s.transform, opacity: s.opacity, top: Math.round(r.top) });
        }
      }
      console.log('[measure-motion] scroll stop ' + (i + 1) + '/' + stops.length);
    }

    window.scrollTo(0, 0);

    for (const a of $$('a[href], button, summary, [role="button"]').slice(0, 300)) {
      spec.clicks.push({
        selector: selectorFor(a),
        href: a.getAttribute('href') || '',
        text: (a.innerText || '').trim().slice(0, 100)
      });
    }

    window.motionSpec = spec;
    window.__saveMotionSpec = () => download('motion-spec.json', JSON.stringify(spec, null, 2));

    // Hover capture: hover anything; after 450ms its before/after numbers are stored.
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest('a, button, .card, [class]');
      if (!el || el === document.body) return;
      const sel = selectorFor(el);
      const before = motionStyles(el);
      if (spec.hover.some(h => h.selector === sel)) return;
      setTimeout(() => {
        const after = motionStyles(el);
        spec.hover.push({ selector: sel, before, after });
        console.log('[measure-motion] hover captured:', sel.slice(0, 90));
      }, 450);
    }, { passive: true });

    const changed = spec.scroll.filter(x => {
      const t0 = x.samples[0], t1 = x.samples[x.samples.length - 1];
      return t0.transform !== t1.transform || t0.opacity !== t1.opacity || t0.top !== t1.top;
    }).length;

    console.log('[measure-motion] done:', spec.elements.length, 'elements,', changed, 'scroll-changed');
    console.log('[measure-motion] hover something, then run: window.__saveMotionSpec()');
    window.__saveMotionSpec();
  }

  measure().catch(err => console.error('[measure-motion] failed', err));
})();
