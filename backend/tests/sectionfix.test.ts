import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { hasSkipLink, repairPage, repairSections } from "../src/lib/sectionfix";
import { sectionChecks } from "../src/lib/sectioncheck";

const doc = (body: string, head = "") => `<!doctype html><html lang="en"><head><title>x</title>${head}</head><body>${body}</body></html>`;
const BAD = doc(`<header><nav><a href="a.html">A</a><a href="b.html">B</a></nav></header><main><h1>Hope</h1><a href="v.html">Plan your visit</a>
  <section><button aria-expanded="false">When do you meet?</button><div>Sundays at 10.</div><button aria-expanded="false">Where?</button><p>On Mill Street.</p></section></main>
  <footer><nav><a href="a.html">A</a><a href="b.html">B</a></nav></footer>`);

test("the main nav gets a name, the footer nav is left alone", () => {
  const r = repairPage("index.html", BAD);
  assert.match(r.html, /<nav aria-label="Main"><a href="a\.html">A<\/a>/);
  assert.equal((r.html.match(/aria-label="Main"/g) ?? []).length, 1);
  assert.match(r.html, /<footer><nav><a/);
});

test("a skip link, its style and the main id are added when missing", () => {
  const r = repairPage("index.html", BAD);
  assert.match(r.html, /<body><a class="skip-link" href="#main">Skip to content<\/a>/);
  assert.match(r.html, /<main id="main">/);
  assert.match(r.html, /<style data-skip>\.skip-link/);
  const keep = repairPage("x.html", doc(`<a href="#content">Skip to main content</a><nav aria-label="Main"><a href="a">A</a></nav><main id="content">x</main>`));
  assert.equal(keep.fixed.length, 0, "an existing skip link and name are kept");
  const nomain = repairPage("x.html", doc(`<header><nav aria-label="Main"><a href="a">A</a></nav></header><div class="intro">no main</div>`));
  assert.match(nomain.html, /<a class="skip-link" href="#main">/, "without a <main> the link points at the first block after the header");
  assert.match(nomain.html, /<div id="main" class="intro">no main<\/div>/);
  const nowhere = repairPage("x.html", doc(`<nav aria-label="Main"><a href="a">A</a></nav>just text`));
  assert.equal(nowhere.fixed.length, 0, "no skip link is added when there is nowhere for it to point");
  const withId = repairPage("x.html", doc(`<nav aria-label="Main"><a href="a">A</a></nav><main id="content">x</main>`));
  assert.match(withId.html, /href="#content"/, "an existing main id is reused");
});

test("each disclosure button is linked to the answer right after it", () => {
  const r = repairPage("faq.html", BAD).html;
  assert.match(r, /<button aria-expanded="false" aria-controls="faq-answer-1">When do you meet\?<\/button><div id="faq-answer-1">Sundays/);
  assert.match(r, /<button aria-expanded="false" aria-controls="faq-answer-2">Where\?<\/button><p id="faq-answer-2">On Mill/);
  const have = repairPage("f.html", doc(`<main><button aria-expanded="false">Q?</button><div id="ans">A</div></main>`)).html;
  assert.match(have, /aria-controls="ans"/); assert.equal((have.match(/id="ans"/g) ?? []).length, 1);
  const none = repairPage("f.html", doc(`<main><button aria-expanded="false">Q?</button><span>no block</span><div>later</div></main>`));
  assert.ok(!/aria-controls/.test(none.html), "a button with no answer block right after it is not guessed");
  const plain = repairPage("f.html", doc(`<main><button>Save</button><div>x</div></main>`));
  assert.ok(!/aria-controls/.test(plain.html), "a button that does not disclose anything is untouched");
});

test("a second run changes nothing, and what was fixed now passes the checks", () => {
  const once = repairSections([{ path: "index.html", content: BAD }, { path: "css/style.css", content: "body{}" }]);
  assert.ok(once.fixed.length >= 4);
  const twice = repairSections(once.files);
  assert.deepEqual(twice.fixed, []);
  assert.deepEqual(twice.files, once.files);
  assert.equal(once.files[1].content, "body{}", "non-HTML files are returned as they are");
  const c = Object.fromEntries(sectionChecks(once.files as DraftFile[]).map((x) => [x.id, x.status]));
  assert.equal(c["section-faq"], "ok");
  assert.equal(c["section-navbar"], "ok");
  const before = Object.fromEntries(sectionChecks([{ path: "index.html", content: BAD }] as DraftFile[]).map((x) => [x.id, x.status]));
  assert.equal(before["section-faq"], "warn"); assert.equal(before["section-navbar"], "warn");
});

test("a header that already carries a skip link is recognised, so the page is not given a second one", () => {
  assert.equal(hasSkipLink(`<a class="skip-link" href="#main">Skip to content</a><header><nav></nav></header>`), true);
  assert.equal(hasSkipLink(`<a href="#content"><span>Skip</span> to main</a>`), true);
  assert.equal(hasSkipLink(`<header><a href="index.html">Home</a><a href="#top">Back to top</a></header>`), false);
  assert.equal(hasSkipLink(`<header><nav></nav></header>`), false);
});

test("repair never removes anything the page had", () => {
  const r = repairPage("index.html", BAD).html;
  const strip = (s: string) => s.replace(/ aria-label="Main"| aria-controls="[^"]*"| id="(?:main|faq-answer-\d+)"|<a class="skip-link"[^>]*>Skip to content<\/a>|<style data-skip>[\s\S]*?<\/style>/g, "");
  assert.equal(strip(r), BAD);
});
