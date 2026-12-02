import { test } from "node:test";
import assert from "node:assert/strict";
import { boostScroll } from "../src/lib/scrollboost";

const html = `<!doctype html><html><head><title>t</title></head><body><section><div class="sec-head"><h2>Hi</h2><p class="lead">Words</p></div><img src="a.jpg" alt="a"><img src="b.jpg" alt="b"><ul data-stagger="rise"><li class="plan">One</li><li><div class="plan-note">x</div></li></ul><div class="cta-card" data-reveal="rise">Go</div><div class="frow">Row</div></section></body></html>`;

test("scroll boost reveals plain content blocks, leaves what already moves, and ships the reveal module", () => {
  const r = boostScroll([{ path: "index.html", content: html }]);
  const c = r.files[0].content;
  assert.match(c, /<div class="sec-head" data-reveal="rise">/);
  assert.match(c, /<p class="lead" data-reveal="rise">/);
  assert.match(c, /<div class="frow" data-reveal="fade">/);
  assert.match(c, /<img src="b.jpg" alt="b" data-reveal="fade">/);
  assert.doesNotMatch(c, /<img src="a.jpg"[^>]*data-reveal/);            // the first picture is the opening screen
  assert.doesNotMatch(c, /class="plan"[^>]*data-reveal/);                 // inside a stagger list
  assert.equal((c.match(/class="cta-card" data-reveal/g) ?? []).length, 1); // not doubled
  assert.ok(r.added >= 4);
  assert.ok(r.files.some((f) => f.path === "js/kit.js"));
  assert.equal(boostScroll(r.files).added, 0);                            // running it twice changes nothing
});

test("scroll boost makes mock-ups and pictures glide, once, and ships the drift module", () => {
  const h = `<!doctype html><html><head><title>t</title></head><body><section><div class="ui-window" data-reveal="rise">A</div><div class="mini">B</div><div class="jpic">C</div><div class="plain">D</div></section></body></html>`;
  const r = boostScroll([{ path: "index.html", content: h }]);
  const c = r.files[0].content;
  assert.match(c, /<div class="ui-window" data-reveal="rise" data-drift="0.06">/);
  assert.match(c, /<div class="mini" data-drift="-0.04">/);
  assert.match(c, /<div class="jpic" data-drift="0.08">/);
  assert.doesNotMatch(c, /class="plain"[^>]*data-drift/);
  const kit = r.files.find((f) => f.path === "js/kit.js")?.content ?? "";
  assert.match(kit, /function drift\(/);
  assert.equal(boostScroll(r.files).added, 0);
});
