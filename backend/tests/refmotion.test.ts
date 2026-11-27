import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DURATIONS, DEFAULT_EASINGS, cssEase, distanceOf, gsapEase, kindOfWords, mergeCaptured, motionScript, motionThemeCheck, motionThemeFiles, motionThemeFrom, motionThemePrompt,
  type CapturedMotion, type MotionTheme,
} from "../src/lib/refmotion";
import type { ClientTheme } from "../src/lib/clienttheme";

const empty = (): CapturedMotion => ({ libs: [], anims: [], transitions: [], keyframes: [], gsap: [], triggers: [], hints: { reveal: 0, split: 0, marquee: 0, counter: 0, typing: 0, scramble: 0, parallax: 0, sticky: 0 } });

const captured = (): CapturedMotion => ({
  ...empty(), libs: ["GSAP", "ScrollTrigger"],
  anims: [
    { src: "css-animation", name: "marquee", target: "div.logos-track", duration: 30000, delay: 0, easing: "linear", iterations: -1, phase: "style", count: 2 },
    { src: "css-animation", name: "float", target: "div.float-card", duration: 6000, delay: 0, easing: "ease-in-out", iterations: -1, phase: "load", count: 3 },
    { src: "css-animation", name: "fadeUp", target: "h1.hero-title", duration: 800, delay: 100, easing: "cubic-bezier(.22,1,.36,1)", iterations: 1, phase: "load", count: 1 },
    { src: "css-transition", name: "opacity", target: "div.card", duration: 600, delay: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: 1, phase: "scroll", count: 1, from: "matrix(1, 0, 0, 1, 0, 32)", to: "none" },
    { src: "css-transition", name: "opacity", target: "div.card", duration: 600, delay: 80, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: 1, phase: "scroll", count: 1 },
    { src: "css-transition", name: "opacity", target: "div.card", duration: 600, delay: 160, easing: "cubic-bezier(0.22, 1, 0.36, 1)", iterations: 1, phase: "scroll", count: 1 },
  ],
  keyframes: [{ name: "fadeUp", from: "translateY(40px) opacity 0", to: "none opacity 1", props: ["transform", "opacity"] }, { name: "marquee", from: "translateX(0px)", to: "translateX(-50%)", props: ["transform"] }],
  transitions: [{ target: "a.btn", prop: "background-color", duration: 200, delay: 0, easing: "ease", hover: true, count: 6 }, { target: "a.btn", prop: "transform", duration: 200, delay: 0, easing: "ease", hover: true, count: 6 }],
  gsap: [
    { target: "span.word", duration: 900, delay: 0, ease: "power3.out", vars: ["y", "opacity", "stagger"], stagger: 40, y: 60, from: true, scrollTrigger: false },
    { target: "img.hero-pic", duration: 1000, delay: 0, ease: "none", vars: ["yPercent", "scrollTrigger"], y: -20, from: false, scrollTrigger: true, scrub: true },
    { target: "div.feature", duration: 700, delay: 0, ease: "power2.out", vars: ["y", "opacity", "stagger", "scrollTrigger"], stagger: 120, y: 50, from: true, scrollTrigger: true },
  ],
  triggers: [{ trigger: "section.steps", start: "top top", end: "+=2000", scrub: 1, pin: true, toggleActions: "", animated: true }],
  hints: { reveal: 4, split: 12, marquee: 1, counter: 3, typing: 0, scramble: 0, parallax: 0, sticky: 1 },
  hovers: ["control 1: background #111111 to #333333, it moves or scales"],
});

test("GSAP eases become CSS curves", () => {
  assert.equal(gsapEase("power2.out"), "cubic-bezier(0.33, 1, 0.68, 1)");
  assert.equal(gsapEase("power2"), "cubic-bezier(0.33, 1, 0.68, 1)", "no direction means out, as in GSAP");
  assert.equal(gsapEase("expo.inOut"), "cubic-bezier(0.87, 0, 0.13, 1)");
  assert.equal(gsapEase("Power3.easeOut"), "cubic-bezier(0.25, 1, 0.5, 1)", "the old spelling");
  assert.equal(gsapEase("back.out(1.7)"), "cubic-bezier(0.34, 1.56, 0.64, 1)");
  assert.equal(gsapEase("none"), "linear");
  assert.equal(gsapEase(""), "cubic-bezier(0.5, 1, 0.89, 1)", "GSAP's default is power1.out");
  assert.equal(gsapEase("custom"), DEFAULT_EASINGS.standard);
  assert.equal(cssEase("cubic-bezier(.22,1,.36,1)"), "cubic-bezier(0.22, 1, 0.36, 1)");
  assert.equal(cssEase("ease"), "cubic-bezier(0.25, 0.1, 0.25, 1)");
  assert.equal(distanceOf("matrix(1, 0, 0, 1, 0, 32)"), 32);
  assert.equal(distanceOf("translateY(40px) opacity 0"), 40);
  assert.equal(distanceOf("none"), undefined);
});

test("captured motion is classified into kinds with real timing", () => {
  const t = motionThemeFrom(captured());
  assert.equal(t.source, "reference");
  assert.deepEqual(t.libraries, ["GSAP", "ScrollTrigger"]);
  const kinds = new Set(t.effects.map((e) => e.kind));
  for (const k of ["marquee", "loop", "reveal", "stagger", "split-text", "parallax", "pin", "hover", "counter"]) assert.ok(kinds.has(k as never), `missing ${k}: ${[...kinds].join(", ")}`);
  const marquee = t.effects.find((e) => e.kind === "marquee")!;
  assert.equal(marquee.trigger, "loop"); assert.equal(marquee.duration, 30000);
  const reveal = t.effects.find((e) => e.kind === "reveal")!;
  assert.equal(reveal.trigger, "load"); assert.equal(reveal.distance, 40); assert.equal(reveal.selectorHint, "h1.hero-title");
  const cards = t.effects.find((e) => e.kind === "stagger" && e.selectorHint === "div.card")!;
  assert.equal(cards.trigger, "scroll"); assert.match(cards.observed, /80ms apart/);
  const split = t.effects.find((e) => e.kind === "split-text")!;
  assert.equal(split.easing, "cubic-bezier(0.25, 1, 0.5, 1)"); assert.equal(split.distance, 60);
  assert.equal(t.effects.find((e) => e.kind === "parallax")!.trigger, "scroll");
  const hover = t.effects.find((e) => e.kind === "hover")!;
  assert.equal(hover.duration, 200); assert.match(hover.observed, /under the pointer/);
  assert.match(t.effects.find((e) => e.kind === "counter")!.observed, /timing not observed/);
  // tokens come from what was measured, in order
  assert.ok(t.durations.fast < t.durations.base && t.durations.base < t.durations.slow, JSON.stringify(t.durations));
  assert.ok(t.durations.fast <= 200 && t.durations.slow >= 700, JSON.stringify(t.durations));
  assert.equal(t.easings.standard, "cubic-bezier(0.22, 1, 0.36, 1)");
  assert.notEqual(t.easings.emphasis, t.easings.standard);
  // ids are unique, JSON shape is exact
  assert.equal(new Set(t.effects.map((e) => e.id)).size, t.effects.length);
  for (const e of t.effects) for (const k of Object.keys(e)) assert.ok(["id", "kind", "trigger", "duration", "delay", "easing", "distance", "selectorHint", "observed"].includes(k), k);
  assert.deepEqual(Object.keys(t).sort(), ["durations", "easings", "effects", "libraries", "source"]);
});

test("nothing captured gives the defaults", () => {
  for (const c of [null, undefined, empty()]) {
    const t = motionThemeFrom(c);
    assert.equal(t.source, "default"); assert.deepEqual(t.durations, DEFAULT_DURATIONS); assert.deepEqual(t.easings, DEFAULT_EASINGS); assert.equal(t.effects.length, 0);
  }
  assert.match(motionThemePrompt(motionThemeFrom(null)), /no motion was observed/i);
});

test("the client's motion rules win: never, only, speed, none", () => {
  const base: ClientTheme["motion"] = { overall: "", speed: "", use: [], never: [], only: false };
  const ref = motionThemeFrom(captured());
  const never = motionThemeFrom(captured(), { ...base, never: ["marquee strip", "parallax picture"] });
  assert.equal(never.source, "client");
  assert.ok(!never.effects.some((e) => e.kind === "marquee" || e.kind === "parallax"));
  assert.ok(never.effects.some((e) => e.kind === "reveal"));
  const only = motionThemeFrom(captured(), { ...base, use: ["fade-up reveal", "number count-up", "typing chat"], only: true });
  assert.deepEqual([...new Set(only.effects.map((e) => e.kind))].sort(), ["counter", "reveal", "typing"]);
  assert.match(only.effects.find((e) => e.kind === "typing")!.observed, /client asked/);
  const slow = motionThemeFrom(captured(), { ...base, speed: "slow" });
  assert.ok(slow.durations.base > ref.durations.base);
  const fast = motionThemeFrom(captured(), { ...base, speed: "fast" });
  assert.ok(fast.durations.base < ref.durations.base);
  const none = motionThemeFrom(captured(), { ...base, overall: "none" });
  assert.deepEqual([...new Set(none.effects.map((e) => e.kind))], ["hover"]);
  const add = motionThemeFrom(null, { ...base, use: ["staggered cards"] });
  assert.equal(add.source, "client"); assert.equal(add.effects[0].kind, "stagger");
  assert.equal(kindOfWords("word-by-word heading"), "split-text"); assert.equal(kindOfWords("hover lift"), "hover"); assert.equal(kindOfWords("smooth scroll"), "other");
});

const client: ClientTheme = { colours: { primary: "#615df5", background: "#ffffff", text: "#0d0c1d" }, gradient: "", headingFont: "Space Grotesk, sans-serif", bodyFont: "", headingWeight: "600", radius: "14px", shadows: "", motion: { overall: "", speed: "", use: [], never: [], only: false } };

test("theme files: motion.json for the editor and css/theme.css with tokens, client colours and reduced motion", () => {
  const t = motionThemeFrom(captured());
  const files = motionThemeFiles(t, client);
  assert.deepEqual(files.map((f) => f.path), ["theme/motion.json", "css/theme.css"]);
  assert.ok(files.every((f) => !f.b64));
  assert.deepEqual(JSON.parse(files[0].content), t);
  const css = files[1].content;
  for (const re of [/--dur-fast: \d+ms;/, /--dur-base: \d+ms;/, /--dur-slow: \d+ms;/, /--ease-standard: cubic-bezier\(0\.22, 1, 0\.36, 1\);/, /--ease-emphasis: /, /--accent: #615df5;/, /--ink: #0d0c1d;/,
    /--font-heading: "Space Grotesk", sans-serif;/, /--radius: 14px;/, /--heading-weight: 600;/, /@media \(prefers-reduced-motion: reduce\)/, /\.js \[data-reveal\]\{transition-duration:var\(--dur-/, /marquee-track\{animation-duration:30s\}/]) assert.match(css, re);
  const plain = motionThemeFiles(motionThemeFrom(null))[1].content;
  assert.doesNotMatch(plain, /--accent/); assert.match(plain, /--dur-base: 400ms;/);
});

test("the prompt lists every effect with the kit module that makes it", () => {
  const p = motionThemePrompt(motionThemeFrom(captured()));
  assert.match(p, /css\/theme\.css/); assert.match(p, /var\(--dur-fast\)/);
  assert.match(p, /marquee on loop, 30000ms.*kit "marquee"/); assert.match(p, /stagger on scroll.*kit "stagger"/); assert.match(p, /pin on scroll.*kit "stepper"/); assert.match(p, /counter on scroll.*kit "counters"/);
  assert.match(p, /split-text on load.*span\.word/);
});

test("the check passes on a site that uses the theme and fails on one that does not", () => {
  const theme: MotionTheme = motionThemeFrom(captured(), { overall: "", speed: "", use: [], never: [], only: false });
  const themeFiles = motionThemeFiles(theme);
  const good = [...themeFiles,
    { path: "index.html", content: `<head><link rel="stylesheet" href="css/kit.css"><link rel="stylesheet" href="css/theme.css"><link rel="stylesheet" href="css/style.css"></head><h1><span class="word">Hi</span></h1><div data-stagger="rise"><div data-reveal="rise">a</div></div><div data-marquee><div class="marquee-track"></div></div><img data-parallax="0.15"><section data-stepper></section><b data-count>12</b>` },
    { path: "css/style.css", content: `.btn{transition:background var(--dur-fast) var(--ease-standard)}.btn:hover{transform:translateY(-2px)}@keyframes float{50%{transform:translateY(-8px)}}.float-card{animation:float 6s ease-in-out infinite}.word{animation:rise var(--dur-base) var(--ease-emphasis)}` },
  ];
  const ok = motionThemeCheck(good, theme);
  assert.ok(ok.length >= 2 + new Set(theme.effects.map((e) => e.kind)).size - 1);
  assert.deepEqual(ok.filter((c) => c.status !== "ok"), []);
  const bad = motionThemeCheck([{ path: "index.html", content: `<link rel="stylesheet" href="css/style.css"><h1>Hi</h1>` }, { path: "css/style.css", content: `.btn{transition:all .3s}` }], theme);
  assert.equal(bad.find((c) => c.id === "motion-theme-linked")!.status, "fail");
  assert.equal(bad.find((c) => c.id === "motion-theme-tokens")!.status, "fail");
  assert.equal(bad.find((c) => c.id === "motion-effect-marquee")!.status, "fail");
  assert.match(bad.find((c) => c.id === "motion-effect-marquee")!.detail, /data-marquee/);
  // the kit's own files and theme.css do not count as the site using the tokens
  const kitOnly = motionThemeCheck([...themeFiles, { path: "index.html", content: `<link rel="stylesheet" href="css/theme.css">` }, { path: "css/kit.css", content: `a:hover{transition:color var(--dur-fast) var(--ease-standard)}` }], motionThemeFrom(null));
  assert.equal(kitOnly.find((c) => c.id === "motion-theme-tokens")!.status, "fail");
  assert.equal(kitOnly.find((c) => c.id === "motion-theme-linked")!.status, "ok");
});

test("the page script is valid ES5-style JavaScript, and captures merge without duplicates", () => {
  for (const ph of ["load", "scroll", "final"] as const) assert.doesNotThrow(() => new Function(`return ${motionScript(ph)}`), ph);
  assert.ok(!/=>|\blet\b|\bconst\b|`/.test(motionScript("final")), "the page script stays ES5");
  const a = captured(); const b = { ...captured(), libs: ["Lenis smooth scroll"], hovers: ["control 2: no change"] };
  const m = mergeCaptured(a, b)!;
  assert.equal(m.anims.length, a.anims.length); assert.deepEqual(m.libs, ["GSAP", "ScrollTrigger", "Lenis smooth scroll"]); assert.equal(m.hovers!.length, 2);
  assert.equal(mergeCaptured(null, a), a);
});
