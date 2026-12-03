/* GSAP + ScrollTrigger animation layer: the hero sequence, staggered section entrances and scroll-linked parallax measured on the reference */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var wide = window.innerWidth > 800, k = wide ? 1 : .35;

  /* hero: every part arrives from its own side, in the order measured on the reference */
  /* measured on the reference, frame by frame (times after the first move, no fades): tagline from 230px left; headline from 60px below (+310ms);
     subtitle from 260px left (+390ms); lead text 260px left and the button 318px right (+600ms); stats from 90px above (+800/+900ms); product card 90px below (+1095ms); about 650ms each */
  var tl = gsap.timeline({ defaults: { ease: "power3.out", clearProps: "transform,opacity" }, delay: .25 });
  tl.from(".hero-tag", { x: -230 * k, duration: .65 }, 0)
    .from(".hero-main .label", { opacity: 0, duration: .6 }, 0.2)
    .from(".hero h1", { y: 60, duration: .65 }, 0.31)
    .from(".hero-sub-t", { x: -260 * k, duration: .65 }, 0.39)
    .from(".hero-line", { scaleX: 0, transformOrigin: "left center", duration: .7 }, 0.6)
    .from(".hero-sub .lead", { x: -260 * k, duration: .65 }, 0.6)
    .from(".hero-actions .btn", { x: 318 * k, duration: .69 }, 0.6)
    .from(".hero .hs", { y: -90, duration: .45, stagger: .1 }, 0.8)
    .from(".hero-card", { y: 90, duration: .66 }, 1.095);

  /* sections: groups rise in with a stagger as they enter */
  var groups = ['.stat', '.card', '.plan', '.step', '.panel', '.prow', '.btile', '.ptile', '.rows li', 'details', '.team-card', '.member', '.quote', '.logo', '.tile'];
  var targets = $('main section:not(.hero) ' + groups.join(', main section:not(.hero) ')).filter(function (e) { return !e.closest('[data-scrollwords]'); });
  /* the reference fades the team, work and article cards in place (no slide) and slides everything else */
  gsap.set(targets, { y: function (i, el) { return el.closest("#team, #articles, #work, .btiles") ? 0 : 56; }, opacity: 0 });
  ScrollTrigger.batch(targets, {
    start: 'top 90%', once: true,
    onEnter: function (els) { gsap.to(els, { y: 0, opacity: 1, duration: .95, ease: 'power3.out', stagger: .09, overwrite: 'auto', clearProps: 'transform,opacity' }); }
  });

  /* footer: columns and the big wordmark rise in one after another */
  var foot = $("footer li, footer h2, footer .wordmark, footer .foot-cta");
  if (foot.length) { gsap.set(foot, { y: 70, opacity: 0 }); ScrollTrigger.batch(foot, { start: "top 95%", once: true, onEnter: function (els) { gsap.to(els, { y: 0, opacity: 1, duration: .9, ease: "power3.out", stagger: .06, clearProps: "transform,opacity" }); } }); }

  /* section labels and big pictures */
  $('main section:not(.hero) .label').forEach(function (el) {
    gsap.from(el, { x: -40, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
  $('main section:not(.hero) figure img, main section:not(.hero) .window').forEach(function (el) {
    gsap.fromTo(el, { scale: 1.18, yPercent: -7 }, { scale: 1, yPercent: 7, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 40%', scrub: .6 } });
  });

  /* scroll-linked parallax: hero card and floating shapes drift at different speeds */
  if (wide) {
    gsap.to('.hero-card', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    $('.poly').forEach(function (el, i) {
      gsap.to(el, { yPercent: (i % 2 ? -1 : 1) * (22 + i * 8), rotate: (i % 2 ? -1 : 1) * 18, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
  /* ticker: loops sideways, speeds up with the scroll speed, the second row runs the other way */
  var rows = $(".tk-track");
  rows.forEach(function (tr, i) {
    var t = gsap.fromTo(tr, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 34, ease: "none", repeat: -1 });
    ScrollTrigger.create({ trigger: tr, start: "top bottom", end: "bottom top", onUpdate: function (self) { var v = Math.min(6, Math.abs(self.getVelocity()) / 350); gsap.to(t, { timeScale: 1 + v, duration: .3, overwrite: true, onComplete: function () { gsap.to(t, { timeScale: 1, duration: 1.2 }); } }); } });
  });
  /* big headings drift sideways against the scroll */
  if (wide) $("main section:not(.hero) h2").forEach(function (h, i) {
    gsap.fromTo(h, { x: i % 2 ? -50 : 50 }, { x: i % 2 ? 50 : -50, ease: "none", scrollTrigger: { trigger: h, start: "top bottom", end: "bottom top", scrub: .8 } });
  });
  /* pictures, tiles and the number columns float at their own speeds */
  if (wide) $("main section:not(.hero) .btile, main section:not(.hero) .ptile, main section:not(.hero) .stat").forEach(function (el, i) {
    var inner = el.firstElementChild; if (!inner) return;
    gsap.fromTo(inner, { yPercent: 6 + (i % 3) * 3 }, { yPercent: -(6 + (i % 3) * 3), ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* progress line along the top of the page */
  var bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = 'position:fixed;left:0;top:0;height:3px;width:100%;background:#fa6e43;transform-origin:0 50%;transform:scaleX(0);z-index:60;pointer-events:none';
  document.body.appendChild(bar);
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: .3 } });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
