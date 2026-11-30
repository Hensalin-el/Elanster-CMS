import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { sectionChecks } from "../src/lib/sectioncheck";

const page = (path: string, body: string): DraftFile => ({ path, content: `<!doctype html><html lang="en"><head><title>x</title></head><body>${body}</body></html>` });
const status = (files: DraftFile[]) => Object.fromEntries(sectionChecks(files).map((c) => [c.id, c.status]));
const detail = (files: DraftFile[], id: string) => sectionChecks(files).find((c) => c.id === id)!.detail;

const GOOD = page("index.html", `
  <a href="#main">Skip to content</a>
  <header><a href="/">Hope</a><nav aria-label="Main"><a href="index.html" aria-current="page">Home</a><a href="about.html">About</a><a href="visit.html">Visit</a><a href="contact.html">Contact</a></nav>
    <button aria-expanded="false" aria-controls="menu">Menu</button></header>
  <main id="main"><section class="hero"><h1>Hope Church in Leith</h1><p>Sundays at 10.</p><a href="visit.html">Plan your visit</a></section>
  <section id="faq"><button aria-expanded="false" aria-controls="a1">When do you meet?</button><div id="a1" hidden>Sundays at 10.</div></section></main>
  <footer><a href="about.html">About</a><a href="contact.html">Contact</a></footer>`);

test("a well-formed page passes every section check", () => {
  const { "section-home-length": len, ...rest } = status([GOOD]);
  assert.deepEqual(rest, { "section-navbar": "ok", "section-hero": "ok", "section-faq": "ok", "section-footer": "ok", "section-actions": "ok" });
  assert.equal(len, "warn", "this short sample home page is below the 10-section home page");
});

test("navbar: no nav label, no skip link and no menu button are each reported with the page name", () => {
  const bad = page("index.html", `<header><nav><a href="a.html">A</a><a href="b.html">B</a><a href="c.html">C</a><a href="d.html">D</a></nav></header><main><h1>Hi</h1></main><footer><a href="a.html">A</a><a href="b.html">B</a></footer>`);
  const d = detail([bad], "section-navbar");
  assert.equal(status([bad])["section-navbar"], "warn");
  assert.match(d, /index\.html: the main <nav> has no aria-label/);
  assert.match(d, /no "Skip to content" link/);
  assert.match(d, /4 nav links but no menu button/);
  assert.equal(status([page("x.html", "<main>no nav</main>")])["section-navbar"], "warn");
});

test("hero: a long headline and too many or no actions are reported", () => {
  const long = page("index.html", `<main><section><h1>We are a friendly team of people who build thoughtful websites for small businesses everywhere</h1><a href="a.html">One</a></section></main>`);
  assert.match(detail([long], "section-hero"), /h1 has 15 words/);
  const none = page("index.html", `<main><section><h1>Short and clear</h1><p>No action here.</p></section></main>`);
  assert.match(detail([none], "section-hero"), /no action/);
  const many = page("index.html", `<main><section><h1>Short and clear</h1><a href="1">A</a><a href="2">B</a><a href="3">C</a><a href="4">D</a></section></main>`);
  assert.match(detail([many], "section-hero"), /4 actions/);
  assert.equal(status([page("index.html", `<main><section><h1>Short and clear</h1><a href="1">Go</a></section></main>`)])["section-hero"], "ok");
});

test("faq: a disclosure button without aria-controls is reported; details and summary are fine", () => {
  const bad = page("faq.html", `<main><button aria-expanded="false">Question?</button></main>`);
  assert.match(detail([bad], "section-faq"), /faq\.html: the button "Question\?" has aria-expanded but no aria-controls/);
  assert.equal(status([page("faq.html", `<main><details><summary>Question?</summary>Answer</details></main>`)])["section-faq"], "ok");
});

test("footer: missing or empty footers are reported", () => {
  assert.match(detail([page("a.html", "<main>x</main>")], "section-footer"), /a\.html: no <footer>/);
  assert.match(detail([page("a.html", "<footer><a href='x'>X</a></footer>")], "section-footer"), /fewer than two links/);
});

test("vague buttons are reported", () => {
  const p = page("index.html", `<main><a href="x">Learn more</a><a href="y">Plan your visit</a><button>Read more</button></main>`);
  assert.match(detail([p], "section-actions"), /index\.html: 2 link or button says only “Learn more”/);
  assert.equal(status([page("index.html", `<main><a href="y">Plan your visit</a></main>`)])["section-actions"], "ok");
});

test("a nav inside the footer is not mistaken for the main menu, and fragments do not crash", () => {
  const p = page("index.html", `<main><h1>Hi</h1></main><footer><nav aria-label="Footer"><a href="a">A</a><a href="b">B</a></nav></footer>`);
  assert.match(detail([p], "section-navbar"), /no <nav> landmark/);
  assert.doesNotThrow(() => sectionChecks([{ path: "index.html", content: "" }, { path: "a.css", content: "body{}" }]));
});

test("a home page with 10 sections passes the length check", () => {
  const secs = Array.from({ length: 10 }, (_, i) => `<section><h2>Part ${i + 1}</h2><p>Text.</p></section>`).join("");
  const long = { path: "index.html", content: `<!doctype html><html><head><title>x</title></head><body><header><nav aria-label="Main"><a href="index.html">Home</a></nav></header><main>${secs}</main><footer><p>f</p></footer></body></html>` };
  assert.equal(status([long as never])["section-home-length"], "ok");
});
