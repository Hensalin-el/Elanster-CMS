import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeChange } from "../src/lib/aisite";

const site = [
  { path: "index.html", content: "<!doctype html><html><body>home</body></html>" },
  { path: "about.html", content: "<!doctype html><html><body>about</body></html>" },
  { path: "contact.html", content: "<!doctype html><html><body>contact</body></html>" },
  { path: "css/style.css", content: ".btn{border-radius:8px}" },
];

test("a change returns only the files it changes; every other page is kept", () => {
  const out = mergeChange(site, "=== FILE: css/style.css ===\n.btn{border-radius:999px}\n=== END FILE ===", false);
  assert.deepEqual(out.map((f) => f.path), site.map((f) => f.path), "no page is lost");
  assert.equal(out.find((f) => f.path === "css/style.css")!.content, ".btn{border-radius:999px}");
  assert.equal(out.find((f) => f.path === "contact.html")!.content, site[2].content);
});

test("a new file is added", () => {
  const out = mergeChange(site, "=== FILE: faq.html ===\n<!doctype html><html><body>faq</body></html>\n=== END FILE ===", false);
  assert.equal(out.length, 5); assert.ok(out.some((f) => f.path === "faq.html"));
});

test("a cut-off answer changes nothing (it once deleted the pages after the cut)", () => {
  const cut = "=== FILE: index.html ===\n<!doctype html><html><body>new home</body></html>\n=== END FILE ===\n\n=== FILE: about.html ===\n<!doctype html><html><bo";
  assert.throws(() => mergeChange(site, cut, true), /too big for one go, so nothing was changed/);
});

test("small edits change one line in each page and keep the rest", () => {
  const ans = ["about.html", "contact.html"].map((p) => `=== EDIT: ${p} ===\n<<<<<<< FIND\n<body>\n=======\n<body class="x">\n>>>>>>> REPLACE\n=== END EDIT ===`).join("\n\n")
    + "\n\n=== EDIT: css/style.css ===\n<<<<<<< FIND\nborder-radius:8px\n=======\nborder-radius:999px\n>>>>>>> REPLACE\n=== END EDIT ===";
  const out = mergeChange(site, ans, false);
  assert.equal(out.find((f) => f.path === "about.html")!.content, '<!doctype html><html><body class="x">about</body></html>');
  assert.equal(out.find((f) => f.path === "contact.html")!.content, '<!doctype html><html><body class="x">contact</body></html>');
  assert.equal(out.find((f) => f.path === "index.html")!.content, site[0].content, "a page not mentioned is unchanged");
  assert.equal(out.find((f) => f.path === "css/style.css")!.content, ".btn{border-radius:999px}");
});

test("an edit that does not match the current file changes nothing", () => {
  const ans = "=== EDIT: index.html ===\n<<<<<<< FIND\n<body>\n=======\n<body class=\"y\">\n>>>>>>> REPLACE\n=== END EDIT ===\n\n=== EDIT: about.html ===\n<<<<<<< FIND\n<main>\n=======\n<main class=\"z\">\n>>>>>>> REPLACE\n=== END EDIT ===";
  assert.throws(() => mergeChange(site, ans, false), /did not match the current about\.html/);
  assert.throws(() => mergeChange(site, "=== EDIT: nope.html ===\n<<<<<<< FIND\na\n=======\nb\n>>>>>>> REPLACE\n=== END EDIT ===", false), /does not exist/);
});

test("an answer without files changes nothing", () => {
  assert.throws(() => mergeChange(site, "Sure! I made the buttons round.", false), /no changes/);
});
