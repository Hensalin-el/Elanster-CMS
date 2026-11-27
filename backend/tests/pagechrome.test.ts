import test from "node:test";
import assert from "node:assert/strict";
import { chromeCheck, chromeSummary, syncChrome } from "../src/lib/pagechrome";
import type { DraftFile } from "../src/db/schema";

const LINKS: [string, string][] = [["index.html", "Home"], ["about.html", "About"], ["services.html", "Services"], ["contact.html", "Contact"]];
const header = (links = LINKS, cur = "index.html", brand = "Acme", hash = false) => `<header class="site-header">
    <a class="logo" href="index.html">${brand}</a>
    <nav aria-label="Main">
      <ul>
${links.map(([h, l]) => `        <li class="${h === cur ? "is-active" : ""}"><a href="${hash && h === "index.html" ? "#top" : h}"${h === cur ? ' aria-current="page"' : ""}>${l}</a></li>`).join("\n")}
      </ul>
    </nav>
  </header>`;
const footer = (text = "© Acme") => `<footer><p>${text}</p><a href="privacy.html">Privacy</a> <a href="https://x.com/acme">X</a></footer>`;
const page = (name: string, o: { links?: [string, string][]; head?: string; hdr?: string | null; ftr?: string | null; body?: string; brand?: string } = {}): DraftFile => ({
  path: name,
  content: `<!doctype html>
<html>
<head>
  <title>${name}</title>
  ${o.head ?? '<link rel="stylesheet" href="css/kit.css">\n  <link rel="stylesheet" href="css/theme.css">\n  <link rel="stylesheet" href="css/style.css">'}
</head>
<body>
  ${o.hdr === null ? "" : o.hdr ?? header(o.links, name, o.brand)}
  <main>${o.body ?? `<h1>${name}</h1><a href="#top">up</a>`}</main>
  ${o.ftr === null ? "" : o.ftr ?? footer()}
  <script src="js/kit.js"></script>
</body>
</html>
`,
});
const site = (over: Record<string, Parameters<typeof page>[1]> = {}): DraftFile[] =>
  ["index.html", "about.html", "services.html", "contact.html"].map((n) => page(n, over[n]));
const get = (fs: DraftFile[], p: string) => fs.find((f) => f.path === p)!.content;
const kinds = (fs: DraftFile[]) => chromeCheck(fs).issues.map((i) => `${i.page}:${i.kind}`);

test("identical pages are ok", () => {
  const r = chromeCheck(site());
  assert.equal(r.ok, true); assert.equal(r.pages, 4); assert.deepEqual(r.issues, []);
  assert.equal(chromeSummary(site()), "Shared menu and footer: same on 4 of 4 pages");
});

test("a missing menu link is flagged in plain words and fixed", () => {
  const fs = site({ "about.html": { links: LINKS.filter(([h]) => h !== "services.html") } });
  const r = chromeCheck(fs);
  assert.equal(r.ok, false);
  assert.ok(r.issues.some((i) => i.kind === "menu" && i.page === "about.html" && i.message === "about.html has no 'Services' link in its menu; index.html has one"));
  const s = syncChrome(fs);
  assert.deepEqual(s.changed, ["about.html"]);
  assert.equal(chromeCheck(s.files).ok, true);
  assert.match(get(s.files, "about.html"), /services\.html/);
  assert.match(s.notes[0], /^about\.html: menu was different from index\.html and was copied from it$/);
  assert.match(chromeSummary(fs), /same on 3 of 4 pages/);
});

test("a renamed menu label is flagged and fixed", () => {
  const renamed = LINKS.map(([h, l]) => [h, h === "services.html" ? "Our Work" : l] as [string, string]);
  const fs = site({ "contact.html": { links: renamed } });
  const r = chromeCheck(fs);
  assert.ok(r.issues.some((i) => i.kind === "menu" && /'Our Work'.*'Services'/.test(i.message)));
  const s = syncChrome(fs);
  assert.equal(chromeCheck(s.files).ok, true);
  assert.doesNotMatch(get(s.files, "contact.html"), /Our Work/);
});

test("a different footer is flagged and fixed", () => {
  const fs = site({ "about.html": { ftr: footer("© Somebody Else") } });
  assert.deepEqual(kinds(fs), ["about.html:footer"]);
  const s = syncChrome(fs);
  assert.equal(chromeCheck(s.files).ok, true);
  assert.match(get(s.files, "about.html"), /© Acme/);
  assert.match(s.notes[0], /footer was different/);
});

test("current-page highlight, aria-label, classes and a CTA are not issues", () => {
  const fs = site();
  const changedAbout = { ...fs[1], content: get(fs, "about.html").replace('aria-label="Main"', 'aria-label="Site menu"').replace('class="site-header"', 'class="top"').replace("</ul>", "</ul><a class=\"btn\" href=\"contact.html\">Book now</a><a href=\"/de/\" hreflang=\"de\">DE</a>") };
  assert.equal(chromeCheck([fs[0], changedAbout, fs[2], fs[3]]).ok, true);
  // index.html carries is-active on Home while the other pages carry it on their own link: still equal
  assert.equal(chromeCheck(fs).ok, true);
});

test("hash links on home become index.html#... on the other page after sync", () => {
  const home = { ...page("index.html"), content: page("index.html", { hdr: header(LINKS, "index.html", "Acme", true).replace('<li class="is-active"><a href="#top"', '<li class="is-active"><a href="#top"') }).content };
  const home2 = { ...home, content: home.content.replace("</ul>", '<li><a href="#faq">FAQ</a></li></ul>') };
  const fs = [home2, page("about.html", { links: LINKS.filter(([h]) => h !== "services.html") }), page("services.html"), page("contact.html")];
  const s = syncChrome(fs);
  const about = get(s.files, "about.html");
  assert.match(about, /href="index\.html#top"/);
  assert.match(about, /href="index\.html#faq"/);
  assert.doesNotMatch(about.split("<main>")[0], /href="#/);
  assert.equal(chromeCheck(s.files).issues.filter((i) => i.page === "about.html").length, 0);
});

test("sync marks the page's own menu link and clears the home highlight", () => {
  const fs = site({ "about.html": { links: LINKS.filter(([h]) => h !== "services.html") } });
  const about = get(syncChrome(fs).files, "about.html");
  assert.equal((about.match(/aria-current="page"/g) ?? []).length, 1);
  assert.match(about, /<li class="is-active"><a href="about\.html" aria-current="page">About/);
  assert.match(about, /<li><a href="index\.html">Home/);
});

test("a page that forgot css/theme.css and js/kit.js is flagged and fixed in the right order", () => {
  const fs = site({ "services.html": { head: '<link rel="stylesheet" href="css/kit.css">\n  <link rel="stylesheet" href="css/style.css">' } });
  const noKit = { ...fs[2], content: fs[2].content.replace('<script src="js/kit.js"></script>', "") };
  const all = [fs[0], fs[1], noKit, fs[3]];
  const r = chromeCheck(all);
  assert.ok(r.issues.some((i) => i.kind === "assets" && /css\/theme\.css/.test(i.message)));
  assert.ok(r.issues.some((i) => i.kind === "assets" && /js\/kit\.js/.test(i.message)));
  const s = syncChrome(all); const html = get(s.files, "services.html");
  assert.equal(chromeCheck(s.files).ok, true);
  assert.ok(html.indexOf("css/kit.css") < html.indexOf("css/theme.css") && html.indexOf("css/theme.css") < html.indexOf("css/style.css"));
  assert.ok(html.indexOf("js/kit.js") < html.indexOf("</body>") && html.indexOf("js/kit.js") > html.indexOf("</main>"));
});

test("a missing kit.css goes before theme and style, a missing style.css after theme", () => {
  const a = site({ "about.html": { head: '<link rel="stylesheet" href="css/theme.css">\n  <link rel="stylesheet" href="css/style.css">' }, "contact.html": { head: '<link rel="stylesheet" href="css/kit.css">\n  <link rel="stylesheet" href="css/theme.css">' } });
  const s = syncChrome(a);
  for (const p of ["about.html", "contact.html"]) { const h = get(s.files, p); assert.ok(h.indexOf("css/kit.css") < h.indexOf("css/theme.css") && h.indexOf("css/theme.css") < h.indexOf("css/style.css"), p); }
  assert.equal(chromeCheck(s.files).ok, true);
});

test("stylesheets in the wrong order are flagged and put back", () => {
  const fs = site({ "about.html": { head: '<link rel="stylesheet" href="css/style.css">\n  <link rel="stylesheet" href="css/theme.css">\n  <link rel="stylesheet" href="css/kit.css">' } });
  assert.match(chromeCheck(fs).issues[0].message, /wrong order/);
  const s = syncChrome(fs); const h = get(s.files, "about.html");
  assert.ok(h.indexOf("css/kit.css") < h.indexOf("css/theme.css") && h.indexOf("css/theme.css") < h.indexOf("css/style.css"));
  assert.equal(chromeCheck(s.files).ok, true);
});

test("an asset only the home page loads is not flagged", () => {
  const fs = site({ "index.html": { head: '<link rel="stylesheet" href="css/kit.css">\n  <link rel="stylesheet" href="css/theme.css">\n  <link rel="stylesheet" href="css/style.css">\n  <link rel="stylesheet" href="css/extra.css">\n  <link rel="stylesheet" href="css/pages/home.css">' } });
  assert.equal(chromeCheck(fs).ok, true);
});

test("a planned page that does not exist is reported once", () => {
  const fs = site().filter((f) => f.path !== "services.html");
  const r = chromeCheck(fs);
  const miss = r.issues.filter((i) => i.kind === "missing");
  assert.equal(miss.length, 1); assert.equal(miss[0].page, "services.html");
  assert.match(miss[0].message, /links to services\.html, but there is no such page/);
  assert.equal(r.pages, 3);
  const s = syncChrome(fs);
  assert.ok(s.notes.some((n) => /services\.html is in the menu/.test(n)));
  assert.deepEqual(s.changed, []);
});

test("sync is idempotent and the output passes the check", () => {
  const fs = site({
    "about.html": { links: LINKS.slice(0, 2), ftr: footer("Other"), head: '<link rel="stylesheet" href="css/style.css">' },
    "contact.html": { hdr: null, ftr: null },
  });
  const one = syncChrome(fs);
  assert.deepEqual([...one.changed].sort(), ["about.html", "contact.html"]);
  assert.equal(chromeCheck(one.files).ok, true);
  const two = syncChrome(one.files);
  assert.deepEqual(two.changed, []);
  assert.deepEqual(two.files, one.files);
});

test("files that are not pages are ignored", () => {
  const fs = [...site(), { path: "css/style.css", content: "body{}" }, { path: "js/kit.js", content: "x" }, { path: "img/a.png", content: "AAAA", b64: true },
    { path: "_header.html", content: "<header><a href='x.html'>X</a></header>" }, { path: "snippet.html", content: "<p>just a fragment</p>" }, { path: "blog/post.html", content: "<html><body>no chrome</body></html>" }];
  const r = chromeCheck(fs);
  assert.equal(r.ok, true); assert.equal(r.pages, 4);
  assert.deepEqual(syncChrome(fs).changed, []);
});

test("a page with no header is flagged and gets the header", () => {
  const fs = site({ "about.html": { hdr: null } });
  assert.deepEqual(kinds(fs), ["about.html:header"]);
  const s = syncChrome(fs);
  assert.equal(chromeCheck(s.files).ok, true);
  assert.ok(get(s.files, "about.html").indexOf("<header") < get(s.files, "about.html").indexOf("<main>"));
  assert.match(s.notes[0], /about\.html: had no header/);
});

test("a page with no footer is flagged and the footer goes before the closing scripts", () => {
  const fs = site({ "about.html": { ftr: null } });
  assert.deepEqual(kinds(fs), ["about.html:footer"]);
  const h = get(syncChrome(fs).files, "about.html");
  assert.ok(h.indexOf("</main>") < h.indexOf("<footer") && h.indexOf("<footer") < h.indexOf("js/kit.js"));
});

test("a different logo or site name is a header issue", () => {
  const fs = site({ "about.html": { brand: "Acme Ltd" } });
  assert.deepEqual(kinds(fs), ["about.html:header"]);
  assert.equal(chromeCheck(syncChrome(fs).files).ok, true);
});

test("a page that is already correct is byte-identical after sync", () => {
  const fs = site({ "about.html": { links: LINKS.slice(0, 2) } });
  const s = syncChrome(fs);
  for (const p of ["index.html", "services.html", "contact.html"]) assert.equal(get(s.files, p), get(fs, p));
  assert.equal(s.files[0], fs[0]); assert.equal(s.files[2], fs[2]);
  assert.deepEqual(s.changed, ["about.html"]);
  // the rest of the repaired page is untouched
  const before = get(fs, "about.html"), after = get(s.files, "about.html");
  assert.equal(after.split("</header>")[1], before.split("</header>")[1]);
  assert.equal(after.split("<header")[0], before.split("<header")[0]);
});

test("CRLF pages keep their line endings", () => {
  const fs = site({ "about.html": { links: LINKS.slice(0, 2) } }).map((f) => ({ ...f, content: f.content.replace(/\n/g, "\r\n") }));
  const html = get(syncChrome(fs).files, "about.html");
  assert.equal(/[^\r]\n/.test(html), false);
});

test("a single-page site is ok with pages=1", () => {
  const r = chromeCheck([page("index.html")]);
  assert.deepEqual(r, { ok: true, issues: [], pages: 1 });
  assert.equal(chromeSummary([page("index.html")]), "Shared menu and footer: only one page, nothing to compare");
  assert.deepEqual(syncChrome([page("index.html")]).changed, []);
});

test("when the home page has no header or footer nothing is changed and a note says why", () => {
  const fs = site({ "index.html": { hdr: null, ftr: null }, "about.html": { ftr: footer("Other") } });
  assert.equal(chromeCheck(fs).ok, true);
  const s = syncChrome(fs);
  assert.deepEqual(s.changed, []);
  assert.ok(s.notes.some((n) => /no header or menu/.test(n)) && s.notes.some((n) => /no footer/.test(n)));
});

test("summary lists the first issues", () => {
  const fs = site({ "about.html": { links: LINKS.slice(0, 2) } });
  assert.match(chromeSummary(fs), /^Shared menu and footer: same on 3 of 4 pages\. about\.html has no 'Services' link/);
});
