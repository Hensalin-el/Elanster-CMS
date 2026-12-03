/* Replays measured motion numbers as scroll-linked transforms.
   Generated motion-spec.js supplies window.MOTION_SPEC. */
(() => {
  const spec = window.MOTION_SPEC;
  if (!spec || !spec.scroll || !spec.scroll.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const entries = [];
  for (const e of spec.scroll) {
    let el = null;
    try { el = document.querySelector(e.selector); } catch (_) { /* invalid selector */ }
    if (!el) continue;
    entries.push({ el, samples: e.samples, last: -1 });
  }
  if (!entries.length) return;

  function nums(transform) {
    if (!transform || transform === 'none') return null;
    const m = transform.match(/matrix3d\(([^)]+)\)/) || transform.match(/matrix\(([^)]+)\)/);
    if (!m) return null;
    return { kind: m[0].startsWith('matrix3d') ? 'matrix3d' : 'matrix', n: m[1].split(',').map(Number) };
  }

  function blend(a, b, t) {
    const A = nums(a), B = nums(b);
    if (!A || !B || A.kind !== B.kind || A.n.length !== B.n.length) return t < 0.5 ? a : b;
    return A.kind + '(' + A.n.map((v, i) => (v + (B.n[i] - v) * t).toFixed(4)).join(',') + ')';
  }

  function at(samples, p) {
    if (p <= samples[0].p) return samples[0];
    for (let i = 1; i < samples.length; i++) {
      if (p <= samples[i].p) {
        const a = samples[i - 1], b = samples[i];
        const t = (p - a.p) / Math.max(0.0001, b.p - a.p);
        return {
          transform: blend(a.transform, b.transform, t),
          opacity: a.opacity + (b.opacity - a.opacity) * t
        };
      }
    }
    return samples[samples.length - 1];
  }

  let queued = false;
  function apply() {
    queued = false;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const p = Math.min(1, Math.max(0, (window.scrollY || 0) / max));
    for (const e of entries) {
      const s = at(e.samples, p);
      if (s.transform) e.el.style.transform = s.transform === 'none' ? '' : s.transform;
      if (typeof s.opacity === 'number') e.el.style.opacity = String(s.opacity);
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(apply); } }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  apply();
})();
