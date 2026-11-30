import { test } from "node:test";
import assert from "node:assert/strict";
import { fillContent, routeFor, siteFacts } from "../src/lib/sitecontent";
import { SECTION_LIBRARY } from "../src/lib/sections";

const page = `<!doctype html><html><head><title>Home | Bethel Church</title></head><body>
<header><a class="logo" href="index.html">Bethel Church</a><nav><a href="index.html">Home</a><a href="about.html">About</a><a href="events.html">Events</a><a href="next-steps.html">Get involved</a><a href="contact.html">Visit</a></nav></header>
<main></main><footer><address>12 Hill Road, Leeds</address><a href="tel:+441130000000">0113 000 0000</a><a href="mailto:hello@bethel.test">hello@bethel.test</a></footer></body></html>`;
const files = [{ path: "index.html", content: page }] as never;

test("the site's own facts are found when there is no brief, and the brief wins when there is one", () => {
  const f = siteFacts(files, "index.html");
  assert.equal(f.name, "Bethel Church"); assert.equal(f.phone, "0113 000 0000"); assert.equal(f.email, "hello@bethel.test"); assert.equal(f.address, "12 Hill Road, Leeds");
  assert.deepEqual(f.pages.map((p) => p.href), ["index.html", "about.html", "events.html", "next-steps.html", "contact.html"]);
  assert.equal(siteFacts(files, "index.html", { name: "Bethel", phone: "+44 1" }).name, "Bethel");
});

test("buttons go to the matching page and placeholders take the real facts; unknown facts stay in brackets", () => {
  const f = siteFacts(files, "index.html");
  assert.equal(routeFor("Get in touch", f.pages), "contact.html"); assert.equal(routeFor("Plan a visit", f.pages), "contact.html");
  assert.equal(routeFor("Read more", f.pages), "about.html"); assert.equal(routeFor("Start here →", f.pages), "next-steps.html"); assert.equal(routeFor("Nothing like it", f.pages), null);
  const out = fillContent(`<p>[phone number] · [email address] · [street, city] · © [year] [Name] · [opening times]</p><a href="#" class="b">Get in touch</a><a href="#">Hmm</a><a href="tel:[phone number]">x</a>`, f);
  assert.match(out, /0113 000 0000 · hello@bethel\.test · 12 Hill Road, Leeds · © \d{4} Bethel Church · \[opening times\]/);
  assert.match(out, /<a href="contact\.html" class="b">Get in touch<\/a><a href="#">Hmm<\/a>/);
  assert.match(out, /href="tel:\+441130000000"/);
  const empty = fillContent("<p>[Name] [phone number]</p>", { name: "", phone: "", email: "", address: "", pages: [] });
  assert.equal(empty, "<p>[Name] [phone number]</p>");
});

test("every library contact layout is filled from the site", () => {
  const f = siteFacts(files, "index.html");
  for (const v of SECTION_LIBRARY.find((t) => t.key === "contact")!.variants) {
    const out = fillContent(v.html, f);
    assert.ok(!/\[phone number\]|\[email address\]|\[street, city\]/.test(out), `contact/${v.id} still has a placeholder`);
  }
});
