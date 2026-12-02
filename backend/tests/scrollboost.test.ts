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
