import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFields, formKey, inboxForm, readFormKey, wireForms } from "../src/lib/forminbox";
import { ownMapSearch, strayContacts } from "../src/lib/contactbind";
import { buildKit, pickKit } from "../src/lib/motionkit";

/* The pipeline gaps found by rebuilding the Artora reference with the AI answered in queue mode. */

test("form key: signed, and a changed id or signature is refused", () => {
  const k = formKey("abc123def456");
  assert.equal(readFormKey(k), "abc123def456");
  assert.equal(readFormKey(k.replace("abc123", "zzz123")), null);
  assert.equal(readFormKey(k.slice(0, -1) + (k.endsWith("A") ? "B" : "A")), null);
  assert.equal(readFormKey("nonsense"), null);
});

test("wireForms: mailto and nowhere forms go to the inbox; search and outside services stay", () => {
  const ep = "https://cms.example/api/v1/forms/x.y";
  const html = `<form action="mailto:hi@studio.art" method="post" enctype="text/plain"><input name="name"></form>
<form action="#"><input name="email"></form>
<form role="search" action="/search"><input name="q"></form>
<form action="https://book.example.com/x" method="post"></form>`;
  const r = wireForms([{ path: "contact.html", content: html }, { path: "a.png", content: "x", b64: true }], ep);
  assert.equal(r.wired, 2);
  const out = r.files[0].content;
  assert.equal(out.split(`action="${ep}"`).length - 1, 2);
  assert.ok(!/enctype/.test(out), "the text/plain encoding of a mail form is removed");
  assert.ok(out.includes('data-mailto="hi@studio.art"'));
  assert.ok(out.includes('name="_gotcha"'), "a hidden field catches bots");
  assert.ok(out.includes('action="/search"') && out.includes('action="https://book.example.com/x"'));
  // wiring twice changes nothing
  assert.equal(wireForms(r.files, ep).wired, 0);
  assert.equal(inboxForm(`<form method="get" action="/results">`, ep), false);
});

test("cleanFields: honeypot marks spam, private and oversized fields are trimmed", () => {
  assert.equal(cleanFields([["_gotcha", "http://spam"], ["name", "Bot"]]).spam, true);
  const { fields, spam } = cleanFields([["name", "Ana"], ["_gotcha", ""], ["_next", "x"], ["msg", "a".repeat(6000)], ["file", {} as unknown]]);
  assert.equal(spam, false);
  assert.deepEqual(Object.keys(fields), ["name", "msg"]);
  assert.equal(fields.msg.length, 5000);
});

test("contact check: a map search for the client's own name or address is not the reference's contact", () => {
  const brief = { name: "Artora Studio", address: "12 Canal Street, Leeds" };
  assert.equal(ownMapSearch("https://www.google.com/maps/search/?api=1&query=Artora+Studio+Leeds", brief), true);
  assert.equal(ownMapSearch("https://www.google.com/maps/search/Other+Gallery+Paris", brief), false);
  const files = [{ path: "index.html", content: `<a href="https://www.google.com/maps/search/?api=1&query=Artora%20Studio%20Leeds">Map</a>` }];
  assert.equal(strayContacts(files, brief).length, 0);
});

test("motion kit: reveal and parallax use translate/scale, so a page's own transform is kept", () => {
  const k = buildKit(pickKit(["reveal", "parallax"]));
  const css = k.files.find((f) => f.path.endsWith(".css"))!.content;
  const js = k.files.find((f) => f.path.endsWith(".js"))!.content;
  assert.ok(/\[data-reveal=rise\]\{translate:/.test(css));
  assert.ok(!/\[data-reveal[^{]*\{[^}]*transform:/.test(css), "reveal never sets transform");
  assert.ok(/style\.translate\s*=/.test(js) && !/style\.transform\s*=/.test(js));
});
