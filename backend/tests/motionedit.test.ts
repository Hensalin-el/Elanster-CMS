import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { EFFECTS, GSAP_FILES, RUNTIME_CSS, RUNTIME_CSS_PATH, RUNTIME_JS, RUNTIME_JS_PATH, apply, catalogue, list, needsGsapDownload, normalizeOptions, readPresets, remove } from "../src/lib/motionedit";
import { checkFiles } from "../src/lib/aisite";

const PAGE = `<!doctype html><html><head><title>x</title><link rel="stylesheet" href="css/style.css"></head><body>
<header><nav><a href="index.html">Home</a></nav></header>
<section id="hero"><div class="container"><h1>Welcome home</h1><p>Some words here.</p><a class="btn" href="#c">Visit</a></div></section>
<section id="about"><h2>About us</h2><p>More words.</p></section>
<script src="js/main.js"></script>
</body></html>`;
const base = () => [{ path: "index.html", content: PAGE }, { path: "about.html", content: PAGE }, { path: "css/style.css", content: "body{}" }, { path: "js/main.js", content: "console.log(1)" }];
const H1 = { path: [1, 0, 0], tags: ["section", "div", "h1"] };
const count = (s: string, sub: string) => s.split(sub).length - 1;
const page = (files: { path: string; content: string }[], p = "index.html") => files.find((f) => f.path === p)!.content;

test("motion: apply marks the element and links the runtime once", () => {
  const r1 = apply(base(), "index.html", H1, "fade", { duration: 700, trigger: "scroll" }); assert.ok(r1.ok, r1.ok ? "" : r1.error);
  const r2 = apply(r1.files, "index.html", { path: [2, 1], tags: ["section", "p"] }, "slide-up", { distance: 30 }); assert.ok(r2.ok);
  const html = page(r2.files);
  assert.match(html, /<h1 data-cms-anim="fade" data-cms-anim-opts="\{&quot;duration&quot;:700/);
  assert.equal(count(html, 'href="css/cms-motion.css"'), 1);
  assert.equal(count(html, 'src="js/cms-motion.js"'), 1);
  assert.ok(html.indexOf("cms-motion.js") > html.indexOf('src="js/main.js"'), "runtime after the site's own scripts");
  assert.ok(html.includes('<script src="js/main.js"></script>'), "site script untouched");
  assert.equal(page(r2.files, "about.html"), PAGE, "other pages untouched");
  assert.equal(r2.files.filter((f) => f.path === RUNTIME_JS_PATH).length, 1);
  assert.equal(r2.files.filter((f) => f.path === RUNTIME_CSS_PATH).length, 1);
  assert.match(r1.label, /^Animation: fade in on heading in “Welcome home”/);
  const l = list(r2.files); assert.equal(l.length, 2);
  assert.deepEqual(l[0].path, H1.path); assert.equal(l[0].options.duration, 700); assert.equal(l[1].options.distance, 30);
  // re-applying replaces, it does not duplicate
  const r3 = apply(r2.files, "index.html", H1, "zoom-in"); assert.ok(r3.ok);
  assert.equal(count(page(r3.files), "data-cms-anim="), 2); assert.equal(count(page(r3.files), 'src="js/cms-motion.js"'), 1);
  // the result still passes the site's own file rules (no outside script)
  const ok = checkFiles(r3.files.map((f) => ({ path: f.path, content: f.content }))); assert.ok(ok.ok, ok.ok ? "" : ok.error);
});

test("motion: section and children targets", () => {
  const r = apply(base(), "index.html", { section: 1 }, "slide-up", { stagger: 100, delay: 50 }, { children: true }); assert.ok(r.ok, r.ok ? "" : r.error);
  const html = page(r.files);
  assert.equal(count(html, 'data-cms-anim="slide-up"'), 3, "the lone .container is skipped; its three children are marked");
  assert.match(html, /<a class="btn" href="#c" data-cms-anim="slide-up" data-cms-anim-opts="\{&quot;duration&quot;:\d+,&quot;delay&quot;:250/);
  assert.match(r.label, /items in the “Welcome home” section/);
  const s = apply(base(), "index.html", { section: 2 }, "stagger-children"); assert.ok(s.ok);
  assert.match(page(s.files), /<section id="about" data-cms-anim="stagger-children"/);
});

test("motion: remove cleans up and drops the runtime when unused", () => {
  const a = apply(base(), "index.html", H1, "fade"); assert.ok(a.ok);
  const b = apply(a.files, "index.html", { section: 2 }, "blur-in"); assert.ok(b.ok);
  const c = remove(b.files, "index.html", H1); assert.ok(c.ok);
  assert.ok(page(c.files).includes("cms-motion.js"), "still used by the other section");
  const d = remove(c.files, "index.html", { section: 2 }); assert.ok(d.ok);
  assert.equal(page(d.files), PAGE, "the page is exactly as before");
  assert.ok(!d.files.some((f) => f.path === RUNTIME_JS_PATH || f.path === RUNTIME_CSS_PATH));
  // removing a section removes the animations inside it
  const e = apply(base(), "index.html", { section: 1 }, "fade", {}, { children: true }); assert.ok(e.ok);
  const f = remove(e.files, "index.html", { section: 1 }); assert.ok(f.ok); assert.equal(page(f.files), PAGE);
  const g = remove(base(), "index.html", H1); assert.equal(g.ok, false);
});

test("motion: GSAP is loaded only on pages that use a GSAP effect", () => {
  assert.equal(needsGsapDownload(base(), "index.html", "fade"), false);
  assert.equal(needsGsapDownload(base(), "index.html", "scroll-reveal"), true);
  const vendored = [...base(), { path: GSAP_FILES[0], content: "window.gsap={}" }, { path: GSAP_FILES[1], content: "window.ScrollTrigger={}" }];
  assert.equal(needsGsapDownload(vendored, "index.html", "scroll-reveal"), false);
  const a = apply(vendored, "index.html", H1, "fade"); assert.ok(a.ok);
  assert.ok(!page(a.files).includes("gsap.min.js"), "a CSS effect does not load GSAP");
  assert.ok(!a.files.some((f) => GSAP_FILES.includes(f.path)), "unused vendored GSAP is dropped");
  const b = apply(vendored, "index.html", H1, "scroll-reveal"); assert.ok(b.ok);
  const html = page(b.files);
  assert.ok(html.indexOf('src="js/vendor/gsap.min.js"') > 0 && html.indexOf('src="js/vendor/gsap.min.js"') < html.indexOf('src="js/vendor/ScrollTrigger.min.js"'));
  assert.ok(html.indexOf("ScrollTrigger.min.js") < html.indexOf("cms-motion.js"), "libraries before the runtime");
  assert.ok(!page(b.files, "about.html").includes("gsap"), "the other page does not load GSAP");
  const c = remove(b.files, "index.html", H1); assert.ok(c.ok);
  assert.ok(!page(c.files).includes("gsap"));
  // a page that already loads GSAP itself is not given a second copy
  const own = base().map((f) => (f.path === "index.html" ? { ...f, content: f.content.replace("</body>", '<script src="js/vendor/gsap.min.js"></script><script src="js/vendor/ScrollTrigger.min.js"></script></body>') } : f));
  assert.equal(needsGsapDownload(own, "index.html", "parallax"), false);
  const d = apply([...own, { path: GSAP_FILES[0], content: "x" }, { path: GSAP_FILES[1], content: "y" }], "index.html", H1, "parallax"); assert.ok(d.ok);
  assert.equal(count(page(d.files), "gsap.min.js"), 1);
});

test("motion: reduced motion is respected and the runtime is safe", () => {
  assert.match(RUNTIME_CSS, /@media \(prefers-reduced-motion:reduce\)\{[^}]*animation:none!important/);
  assert.match(RUNTIME_JS, /prefers-reduced-motion: reduce/);
  for (const s of [RUNTIME_JS, RUNTIME_CSS]) assert.ok(!/eval\s*\(|new Function|document\.write|innerHTML/.test(s));
  assert.ok(!/\b(width|height|margin|padding|top|left)\s*:/.test(RUNTIME_CSS.replace(/@keyframes[^]*$/, "").replace(/\.cms-loop\{[^}]*\}|\.cms-track\{[^}]*\}/g, "")), "only opacity/transform/filter animate");
  const a = apply(base(), "index.html", H1, "fade"); assert.ok(a.ok);
  assert.match(page(a.files), /prefers-reduced-motion: reduce\)'\)\.matches\)return;h\.classList\.add\('cms-m'\)/, "the head snippet never hides content for reduced motion");
});

test("motion: bad effects and options are rejected", () => {
  const r = apply(base(), "index.html", H1, "explode"); assert.equal(r.ok, false);
  const t = apply(base(), "index.html", H1, "hover-lift", { trigger: "scroll" }); assert.equal(t.ok, false);
  const e = apply(base(), "index.html", H1, "fade", { easing: "url(javascript:alert(1))" }); assert.equal(e.ok, false);
  const p = apply(base(), "index.html", { path: [1, 0, 0], tags: ["section", "div", "h2"] }, "fade"); assert.equal(p.ok, false, "a stale path is refused");
  const n = normalizeOptions(EFFECTS.find((x) => x.id === "fade")!, { duration: 999999, delay: -5, distance: 40 }); assert.ok(n.ok);
  if (n.ok) { assert.equal(n.options.duration, 60000); assert.equal(n.options.delay, 0); assert.equal(n.options.distance, undefined, "fade has no distance"); }
  for (const ok of ["ease-out", "cubic-bezier(.22,1,.36,1)", "power3.out", "back.out(1.7)", "steps(4, end)"]) assert.ok(normalizeOptions(EFFECTS[0], { easing: ok }).ok, ok);
});

test("motion: reference presets from theme/motion.json and theme tokens", () => {
  assert.equal(readPresets(base()), null);
  const motion = { source: "https://ref.example", libraries: ["gsap"], durations: { fast: 200, base: 450, slow: 900 }, easings: { standard: "cubic-bezier(0.2, 0, 0, 1)", emphasis: "power4.out" },
    effects: [{ id: "hero-in", kind: "reveal", trigger: "scroll", duration: 700, delay: 100, easing: "power3.out", distance: 40, selectorHint: ".hero h1", observed: "Heading rises 40px" },
      { id: "logos", kind: "marquee", trigger: "loop", duration: 30000, delay: 0, easing: "linear", observed: "logo strip" },
      { id: "x", kind: "hover", trigger: "scroll", duration: 200, delay: 0, easing: "nonsense(", observed: "cards lift" }] };
  const files = [...base(), { path: "theme/motion.json", content: JSON.stringify(motion) }, { path: "css/theme.css", content: ":root{--dur-quick:150ms;--ease-out:cubic-bezier(.16,1,.3,1);--dur-base:.3s}" }];
  const p = readPresets(files)!;
  assert.equal(p.source, "https://ref.example");
  assert.deepEqual(p.durations.find((d) => d.name === "base"), { name: "base", ms: 450 }, "the reference wins over the theme token");
  assert.ok(p.durations.some((d) => d.name === "quick" && d.ms === 150));
  assert.ok(p.easings.some((e) => e.value === "power4.out") && p.easings.some((e) => e.name === "out"));
  assert.deepEqual(p.effects.map((e) => e.effect), ["slide-up", "marquee", "hover-lift"]);
  assert.equal(p.effects[0].options.distance, 40); assert.equal(p.effects[0].options.delay, 100);
  assert.equal(p.effects[2].options.trigger, "hover", "an impossible trigger falls back to the effect's own");
  assert.equal(p.effects[2].options.easing, "ease-out", "an invalid easing falls back to the default");
  const fade = catalogue(files).find((e) => e.id === "fade")!;
  assert.equal(fade.defaults.duration, 450); assert.equal(fade.defaults.easing, "cubic-bezier(0.2, 0, 0, 1)");
  assert.equal(catalogue(files).find((e) => e.id === "marquee")!.defaults.duration, 20000, "loops keep their own duration");
  // a broken file is ignored
  assert.equal(readPresets([...base(), { path: "theme/motion.json", content: "{nope" }]), null);
});

/* ---- the runtime itself, in a tiny fake DOM (no jsdom) ---- */
type FakeEl = ReturnType<typeof el>;
function el(tag: string, attrs: Record<string, string> = {}, children: unknown[] = [], text = "") {
  const cls = new Set<string>(); const style: Record<string, string> = {}; const listeners: Record<string, ((e: unknown) => void)[]> = {};
  const node = {
    tagName: tag.toUpperCase(), nodeType: 1, attrs: { ...attrs }, children, childNodes: [] as unknown[], textContent: text, offsetWidth: 100, style: Object.assign(style, { setProperty: (k: string, v: string) => { style[k] = v; } }),
    classList: { add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c) }, cls,
    getAttribute: (k: string) => (k in node.attrs ? node.attrs[k] : null), setAttribute: (k: string, v: string) => { node.attrs[k] = String(v); }, removeAttribute: (k: string) => { delete node.attrs[k]; }, hasAttribute: (k: string) => k in node.attrs,
    addEventListener: (t: string, f: (e: unknown) => void) => { (listeners[t] ||= []).push(f); }, listeners,
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 100, height: 40 }),
  };
  return node;
}
function runtime(els: FakeEl[], o: { reduced?: boolean; gsap?: boolean } = {}) {
  const ios: { cb: (es: unknown[]) => void; els: FakeEl[] }[] = []; const html = el("html"); const calls: string[] = [];
  const win: Record<string, unknown> = {
    matchMedia: () => ({ matches: !!o.reduced }),
    IntersectionObserver: class { cb; els: FakeEl[] = []; constructor(cb: (es: unknown[]) => void) { this.cb = cb; ios.push(this as never); } observe(e: FakeEl) { this.els.push(e); } unobserve(e: FakeEl) { this.els = this.els.filter((x) => x !== e); } },
    requestAnimationFrame: (f: (t: number) => void) => f(0), setTimeout: (f: () => void) => f(), addEventListener: () => {}, innerHeight: 800,
  };
  win.parent = win;
  if (o.gsap) { const tw = { restart: () => calls.push("restart"), pause() {}, play() {} }; win.gsap = { registerPlugin: () => calls.push("register"), fromTo: (_t: unknown, _a: unknown, b: { scrollTrigger?: unknown }) => { calls.push("fromTo" + (b.scrollTrigger ? "+st" : "")); return tw; }, to: () => tw, timeline: () => ({ fromTo: () => tw }) }; win.ScrollTrigger = { create: () => calls.push("pin") }; }
  const document = { documentElement: html, readyState: "complete", body: el("body", {}, els), addEventListener: () => {}, querySelectorAll: () => els, createElement: (t: string) => el(t), getElementById: () => null };
  vm.runInNewContext(RUNTIME_JS, { window: win, document, setTimeout: win.setTimeout, JSON, Math, Number, isFinite, String, ...win });
  return { html, ios, calls, show: (e: FakeEl, on = true) => { for (const io of ios) if (io.els.includes(e)) io.cb([{ isIntersecting: on, target: e }]); } };
}

test("motion runtime: reveals on scroll, once or every time; stagger; reduced motion; GSAP or fallback", () => {
  const a = el("h1", { "data-cms-anim": "fade", "data-cms-anim-opts": JSON.stringify({ duration: 700, delay: 50, easing: "power3.out", trigger: "scroll", once: true }) });
  const b = el("p", { "data-cms-anim": "slide-up", "data-cms-anim-opts": JSON.stringify({ trigger: "scroll", once: false, distance: 30 }) });
  const k1 = el("li"), k2 = el("li");
  const c = el("ul", { "data-cms-anim": "stagger-children", "data-cms-anim-opts": JSON.stringify({ trigger: "load", stagger: 100, delay: 20 }) }, [k1, k2]);
  const g = el("h2", { "data-cms-anim": "scroll-reveal", "data-cms-anim-opts": "{}" });
  const bad = el("div", { "data-cms-anim": "fade", "data-cms-anim-opts": "{not json" });
  const r = runtime([a, b, c, g, bad]);
  assert.ok(r.html.cls.has("cms-m-run"));
  assert.equal(a.style["--cms-dur"], "700ms"); assert.equal(a.style["--cms-delay"], "50ms"); assert.equal(a.style["--cms-ease"], "cubic-bezier(.22,1,.36,1)");
  assert.ok(!a.cls.has("cms-in")); r.show(a); assert.ok(a.cls.has("cms-in"), "shown when scrolled into view");
  r.show(b); assert.ok(b.cls.has("cms-in")); r.show(b, false); assert.ok(!b.cls.has("cms-in"), "once:false replays");
  assert.ok(c.cls.has("cms-in"), "load trigger plays at once"); assert.equal(k2.style.transitionDelay, "120ms");
  assert.ok(g.cls.has("cms-fb"), "GSAP effect without GSAP falls back to CSS");
  r.show(bad); assert.ok(bad.cls.has("cms-in"), "broken options still show the element");
  const rm = runtime([el("h1", { "data-cms-anim": "slide-up" })], { reduced: true });
  assert.ok(!rm.html.cls.has("cms-m")); assert.equal(rm.ios.length, 0, "nothing is observed for reduced motion");
  const g2 = el("h2", { "data-cms-anim": "scroll-reveal", "data-cms-anim-opts": "{}" });
  const pin = el("section", { "data-cms-anim": "pin-section", "data-cms-anim-opts": "{\"distance\":500}" });
  const gs = runtime([g2, pin], { gsap: true });
  assert.deepEqual(gs.calls, ["register", "fromTo+st", "pin"]); assert.ok(!g2.cls.has("cms-fb"));
});

test("motion runtime: the editor's Preview message plays an effect on the clicked element", () => {
  const h1 = el("h1"); const sec = el("section", {}, [h1]); const box: { fn?: (e: unknown) => void } = {};
  const html = el("html"); const body = el("body", {}, [sec]);
  const win: Record<string, unknown> = { matchMedia: () => ({ matches: false }), requestAnimationFrame: (f: (t: number) => void) => f(0), setTimeout: (f: () => void) => f(), parent: {}, addEventListener: (t: string, f: (e: unknown) => void) => { if (t === "message") box.fn = f; } };
  const document = { documentElement: html, readyState: "complete", body, addEventListener: () => {}, querySelectorAll: () => [], querySelector: () => null, createElement: (t: string) => el(t), getElementById: () => null };
  vm.runInNewContext(RUNTIME_JS, { window: win, document, JSON, Math, Number, isFinite, String, ...win });
  assert.ok(box.fn, "listens only when framed (the CMS preview)");
  box.fn!({ data: { cmsMotion: "preview", effect: "zoom-in", path: [0, 0], tags: ["section", "h1"], opts: { duration: 400, trigger: "scroll" } } });
  assert.equal(h1.getAttribute("data-cms-anim"), "zoom-in"); assert.ok(h1.cls.has("cms-in")); assert.equal(h1.style["--cms-dur"], "400ms");
  assert.match(h1.getAttribute("data-cms-anim-opts")!, /"trigger":"load"/, "a preview plays at once");
  box.fn!({ data: { cmsMotion: "preview", effect: "<bad>", path: [0], tags: ["section"] } }); assert.equal(sec.getAttribute("data-cms-anim"), null);
});

test("animate the whole site: every still section gets an entrance, items in turn; headers and moving sections are left alone; runs once", async () => {
  const { animateSite } = await import("../src/lib/motionedit");
  const moving = PAGE.replace('<section id="about">', '<section id="about" data-reveal>');
  const files = [{ path: "index.html", content: PAGE }, { path: "about.html", content: moving }, { path: "css/style.css", content: "body{}" }];
  const r = animateSite(files);
  assert.equal(r.count, 3, "hero and about on the home page, hero on the about page");
  const home = r.files.find((f) => f.path === "index.html")!.content;
  assert.ok(!/<header[^>]*data-cms-anim/.test(home), "the header stays still");
  assert.ok((home.match(/data-cms-anim/g) ?? []).length >= 3, "the items inside are animated");
  assert.ok(r.files.some((f) => f.path === RUNTIME_JS_PATH) && home.includes("cms-motion.js"), "the runtime is added and linked");
  assert.equal(animateSite(r.files).count, 0, "a second run has nothing left to do");
});
