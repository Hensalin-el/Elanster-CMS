/* Cadence Cloud: all motion in one file. Numbers for the opening sequence were measured frame by frame on the reference; the rest follows what scrolling it showed. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wide = window.innerWidth > 900;
  var $ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- menu ---------- */
  var btn = document.querySelector(".menu-btn"), menu = document.querySelector(".menu");
  function setMenu(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false"); btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!hasGsap || reduce) { menu.style.visibility = open ? "visible" : "hidden"; menu.style.opacity = open ? 1 : 0; return; }
    if (open) { gsap.set(menu, { visibility: "visible" }); gsap.to(menu, { opacity: 1, duration: .3 }); gsap.fromTo(menu.children, { y: 80 }, { y: 0, duration: .75, ease: "power3.out", stagger: .045 }); }
    else gsap.to(menu, { opacity: 0, duration: .3, onComplete: function () { gsap.set(menu, { visibility: "hidden" }); } });
  }
  btn.addEventListener("click", function () { setMenu(btn.getAttribute("aria-expanded") !== "true"); });
  $("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") setMenu(false); });

  /* ---------- accordion (services) ---------- */
  (function () {
    var box = document.querySelector("[data-acc]"); if (!box) return;
    var items = $(".acc-i", box), cnt = box.querySelector("[data-acc-count]"), cur = 0, hold = false, seen = false;
    function open(i) { cur = i; items.forEach(function (el, k) { el.classList.toggle("on", k === i); el.querySelector(".acc-arr").textContent = k === i ? "↗" : "↓"; }); cnt.textContent = (i + 1) + "/" + items.length; }
    items.forEach(function (el, k) { el.addEventListener("mouseenter", function () { hold = true; open(k); }); el.addEventListener("focus", function () { open(k); }); el.addEventListener("click", function () { open(k); }); });
    box.addEventListener("mouseleave", function () { hold = false; });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
    if (!reduce) setInterval(function () { if (seen && !hold) open((cur + 1) % items.length); }, 3200);
  })();

  /* ---------- count up ---------- */
  function countUp(el) {
    var end = parseFloat(el.getAttribute("data-count")), dec = (String(el.getAttribute("data-count")).split(".")[1] || "").length, o = { v: 0 };
    if (reduce || !hasGsap) return;
    gsap.to(o, { v: end, duration: 1.8, ease: "power2.out", onUpdate: function () { el.textContent = o.v.toFixed(dec); }, onComplete: function () { el.textContent = end.toFixed(dec); } });
  }

  if (!hasGsap || reduce) { $("[data-count]").forEach(function () {}); return; }

  /* ---------- hero: measured on the reference (no fades; ~650 ms each) ---------- */
  var k = wide ? 1 : .35;
  var tl = gsap.timeline({ delay: .25, defaults: { ease: "power3.out", clearProps: "transform,opacity" } });
  tl.from(".hero-tag", { x: -230 * k, duration: .65 }, 0)
    .from(".eyebrow", { opacity: 0, duration: .6 }, .2)
    .from(".hero h1", { y: 60, duration: .65 }, .31)
    .from(".hero-sub h2", { x: -260 * k, duration: .65 }, .39)
    .from(".hero-line", { scaleX: 0, transformOrigin: "left center", duration: .7 }, .6)
    .from(".hero-sub p", { x: -260 * k, duration: .65 }, .6)
    .from(".hero-sub .btn", { x: 318 * k, duration: .69 }, .6)
    .from(".stat", { y: -90, duration: .45, stagger: .1 }, .8)
    .from(".card-hero", { y: 90, duration: .66 }, 1.095)
    .add(function () { $(".hero [data-count]").forEach(countUp); }, .9);
  $("[data-count]").forEach(function (el) { if (el.closest(".hero")) return; ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: function () { countUp(el); } }); });

  /* ---------- scroll-filled words in the big statement ---------- */
  $("[data-words]").forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/); h.textContent = ""; var spans = [];
    words.forEach(function (w, i) { var s = document.createElement("span"); s.textContent = w; h.appendChild(s); spans.push(s); if (i < words.length - 1) h.appendChild(document.createTextNode(" ")); });
    ScrollTrigger.create({ trigger: h, start: "top 85%", end: "bottom 40%", scrub: true, onUpdate: function (self) { var n = Math.round(self.progress * spans.length); spans.forEach(function (s, i) { s.classList.toggle("on", i < n); }); } });
  });

  /* ---------- section titles, headlines and groups ---------- */
  $(".t-big").forEach(function (el) { gsap.from(el, { y: 70, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } }); });
  $(".row").forEach(function (row) { gsap.from(row.children, { y: 40, opacity: 0, duration: .8, ease: "power3.out", stagger: .1, scrollTrigger: { trigger: row, start: "top 90%", once: true } }); });
  var inPlace = ".work>*,.team>*,.arts>*,.faq-grid details"; // the reference fades these where they stand
  $("[data-fade]").forEach(function (g) {
    var kids = $(g.matches(".work,.team,.arts,.bento") ? ":scope>*" : ":scope>*", g);
    var stay = g.matches(".work,.arts");
    gsap.from(kids, { y: stay ? 0 : 56, opacity: 0, duration: .95, ease: "power3.out", stagger: .09, clearProps: "transform,opacity", scrollTrigger: { trigger: g, start: "top 88%", once: true } });
  });
  gsap.from(".team>*", { opacity: 0, duration: .9, stagger: .1, scrollTrigger: { trigger: ".team", start: "top 88%", once: true } });
  gsap.from(".acc>*", { y: 60, opacity: 0, duration: .9, ease: "power3.out", stagger: .08, scrollTrigger: { trigger: ".acc", start: "top 88%", once: true } });
  gsap.from(".strip>*", { x: 80, opacity: 0, duration: .9, ease: "power3.out", stagger: .08, scrollTrigger: { trigger: ".strip", start: "top 90%", once: true } });
  $(".bars").forEach(function (b) { gsap.from($("i", b), { scaleY: 0, duration: 1.1, ease: "power3.out", stagger: .07, scrollTrigger: { trigger: b, start: "top 90%", once: true } }); });
  $(".foot li, .foot h3, .wordmark").forEach(function (el, i) { gsap.from(el, { y: 70, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 98%", once: true } }); });

  /* ---------- scroll-linked: pictures zoom and float, headings drift, shapes turn ---------- */
  $(".work img, .proc img, .price img, .arts img").forEach(function (img) { gsap.fromTo(img, { scale: 1.18, yPercent: -7 }, { scale: 1, yPercent: 7, ease: "none", scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: .6 } }); });
  if (wide) {
    $(".t-big").forEach(function (el, i) { gsap.fromTo(el, { x: i % 2 ? -50 : 50 }, { x: i % 2 ? 50 : -50, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: .8 } }); });
    gsap.to(".card-hero", { yPercent: -14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    $(".poly").forEach(function (el, i) { gsap.to(el, { yPercent: (i ? -1 : 1) * 40, rotate: (i ? -1 : 1) * 40, ease: "none", scrollTrigger: { trigger: ".statement", start: "top bottom", end: "bottom top", scrub: true } }); });
    gsap.to(".strip figure", { xPercent: -30, ease: "none", scrollTrigger: { trigger: ".strip", start: "top bottom", end: "bottom top", scrub: true } });
  }
  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: .3 } });

  /* ---------- ticker: loops, speeds up with scrolling, second row runs the other way ---------- */
  $(".tk").forEach(function (tr, i) {
    var t = gsap.fromTo(tr, { xPercent: i ? -50 : 0 }, { xPercent: i ? 0 : -50, duration: 34, ease: "none", repeat: -1 });
    ScrollTrigger.create({ trigger: tr, start: "top bottom", end: "bottom top", onUpdate: function (self) { var v = Math.min(6, Math.abs(self.getVelocity()) / 350); gsap.to(t, { timeScale: 1 + v, duration: .3, overwrite: true, onComplete: function () { gsap.to(t, { timeScale: 1, duration: 1.2 }); } }); } });
  });

  /* ---------- canvases: page-wide dust, and a wavy field behind the statement ---------- */
  function fit(cv, dpr) { var r = cv.getBoundingClientRect(); cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); return [r.width, r.height]; }
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  (function () {
    var cv = document.getElementById("dust"), ctx = cv.getContext("2d"), W, H, ps = [], seen = true;
    function size() { var s = fit(cv, dpr); W = s[0]; H = s[1]; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener("resize", size);
    for (var i = 0; i < (wide ? 150 : 60); i++) { var big = i % 4 === 0; ps.push({ x: Math.random() * W, y: Math.random() * H, r: big ? 6 + Math.random() * 20 : .5 + Math.random() * 1.7, a: big ? .12 + Math.random() * .3 : .15 + Math.random() * .6, vx: (Math.random() - .3) * .2, vy: (Math.random() - .55) * .18, ph: Math.random() * 6.28, big: big }); }
    document.addEventListener("visibilitychange", function () { seen = !document.hidden; });
    var sy = window.scrollY;
    (function loop(t) {
      requestAnimationFrame(loop); if (!seen) return; var d = window.scrollY - sy; sy = window.scrollY; ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < ps.length; j++) {
        var p = ps[j]; p.x += p.vx; p.y += p.vy - d * (p.big ? .12 : .05);
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        var tw = .6 + .4 * Math.sin(t / 1400 + p.ph);
        if (p.big) { var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, "rgba(235,228,220," + (p.a * tw).toFixed(3) + ")"); g.addColorStop(1, "rgba(235,228,220,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
        else { ctx.fillStyle = "rgba(240,235,230," + (p.a * tw).toFixed(3) + ")"; ctx.fillRect(p.x, p.y, p.r, p.r); }
      }
    })(0);
  })();
  (function () {
    var cv = document.getElementById("wave"), ctx = cv.getContext("2d"), W, H, ps = [], on = false;
    function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; }
    function build() { var s = fit(cv, dpr); W = s[0]; H = s[1]; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ps = [];
      for (var i = 0; i < (W < 700 ? 260 : 620); i++) { var u = Math.random(), wideB = Math.random() < .35, cy = H * .58 - Math.sin(u * Math.PI) * H * .06, big = Math.random() < .07; ps.push({ bx: u * W, by: cy + gauss() * H * (wideB ? .42 : .13), r: big ? 5 + Math.random() * 11 : .5 + Math.random() * 1.5, a: big ? .1 + Math.random() * .22 : .18 + Math.random() * .6, sp: .5 + Math.random() * 1.2, ph: Math.random() * 6.28, amp: 10 + Math.random() * 34, big: big }); } }
    build(); window.addEventListener("resize", build);
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(cv);
    (function loop(t) {
      requestAnimationFrame(loop); if (!on) return; ctx.clearRect(0, 0, W, H);
      var pulse = .8 + .2 * Math.sin(t / 1800), core = ctx.createRadialGradient(W / 2, H * .56, 0, W / 2, H * .56, Math.min(W, H) * .42);
      core.addColorStop(0, "rgba(210,214,224," + (.2 * pulse).toFixed(3) + ")"); core.addColorStop(.35, "rgba(120,125,140," + (.07 * pulse).toFixed(3) + ")"); core.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = core; ctx.fillRect(0, 0, W, H);
      for (var k2 = 0; k2 < ps.length; k2++) {
        var p = ps[k2], x = p.bx + Math.sin(t * .0005 * p.sp + p.by * .008 + p.ph) * p.amp + Math.cos(t * .0003 + p.bx * .004) * 8, y = p.by + Math.cos(t * .0004 * p.sp + p.bx * .006 + p.ph) * p.amp * .7 + Math.sin(t * .0008 + p.bx * .01) * 10, tw = .65 + .35 * Math.sin(t / 900 + p.ph);
        if (p.big) { var g = ctx.createRadialGradient(x, y, 0, x, y, p.r); g.addColorStop(0, "rgba(235,236,240," + (p.a * tw).toFixed(3) + ")"); g.addColorStop(1, "rgba(235,236,240,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill(); }
        else { ctx.fillStyle = "rgba(240,240,244," + (p.a * tw).toFixed(3) + ")"; ctx.fillRect(x, y, p.r, p.r); }
      }
      ctx.fillStyle = "rgba(255,255,255," + (.7 * pulse).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(W / 2, H * .56, 1.8, 0, 6.283); ctx.fill();
    })(0);
  })();
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
