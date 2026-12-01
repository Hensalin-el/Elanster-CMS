import test from "node:test";
import assert from "node:assert/strict";
import { pageBrief, pageChecks, pageSummary, requestPages } from "../src/lib/pagechecks";
import type { DraftFile } from "../src/db/schema";

// Distinct filler per page so two pages never look alike by accident: "about1 about2 ...".
const prose = (seed: string, n = 100) => Array.from({ length: n }, (_, i) => `${seed}${i}`).join(" ");

type Opt = { title?: string | null; desc?: string | null; body?: string; head?: string; lang?: boolean; viewport?: boolean; main?: boolean };
const page = (path: string, name: string, o: Opt = {}): DraftFile => {
  const title = o.title === undefined ? `${name} - Grace Community Church` : o.title;
  const desc = o.desc === undefined ? `${name}: ${prose(name.toLowerCase() + "d", 9)} for visitors to read.` : o.desc;
  const body = o.body ?? `<h1>${name} heading</h1><h2>More</h2><p>${prose(name.toLowerCase())}</p>`;
  return {
    path,
    content: `<!doctype html><html${o.lang === false ? "" : ' lang="en"'}><head>${title === null ? "" : `<title>${title}</title>`}${desc === null ? "" : `<meta name="description" content="${desc}">`}${o.viewport === false ? "" : '<meta name="viewport" content="width=device-width, initial-scale=1">'}${o.head ?? ""}</head><body><header><nav><a href="index.html">Home</a><a href="about.html">About</a></nav></header>${o.main === false ? body : `<main>${body}</main>`}<footer>Footer words that never count</footer></body></html>`,
  };
};
const clean = (): DraftFile[] => [
  page("index.html", "Welcome"),
  page("about.html", "About"),
  page("services.html", "Services"),
  { path: "css/style.css", content: "body{}" },
];
const of = (files: DraftFile[], file: string, planned?: { file: string; title: string }[]) => pageChecks(files, planned).find((r) => r.file === file)!;
const ids = (r: { issues: { id: string }[] }) => r.issues.map((i) => i.id);
const withPage = (path: string, o: Opt): DraftFile[] => clean().map((f) => (f.path === path ? page(path, path.replace(".html", "").replace(/^./, (c) => c.toUpperCase()), o) : f));

test("a clean three page site passes with no issues", () => {
  const r = pageChecks(clean());
  assert.equal(r.length, 3);
  for (const p of r) assert.deepEqual(p.issues, [], p.file);
  assert.deepEqual(pageSummary(r), { pages: 3, ok: 3, warnings: 0 });
  assert.equal(pageBrief(r), "");
  assert.ok(r[0].words >= 100);
});

test("a single page site is checked and never called thin", () => {
  // The shared menu links to about.html, which a one page site does not have, so the menu is dropped here.
  const one = page("index.html", "Welcome", { body: `<h1>Hi</h1><p>${prose("w", 40)}</p>` });
  const r = pageChecks([{ ...one, content: one.content.replace(/<nav>.*<\/nav>/, "") }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].ok, true);
  assert.deepEqual(ids(r[0]), []);
});

test("results are ordered: index first, then the plan, then A to Z", () => {
  const files = [page("zebra.html", "Zebra"), page("about.html", "About"), page("index.html", "Welcome"), page("blog.html", "Blog"), page("contact.html", "Contact")];
  const r = pageChecks(files, [{ file: "contact.html", title: "Contact" }, { file: "services.html", title: "Services" }]);
  assert.deepEqual(r.map((x) => x.file), ["index.html", "contact.html", "services.html", "about.html", "blog.html", "zebra.html"]);
});

test("pages in sub folders are not pages", () => {
  const r = pageChecks([...clean(), { path: "blog/post.html", content: "<p>x</p>" }]);
  assert.equal(r.length, 3);
});

test("a planned page nobody wrote fails with a plain message", () => {
  const r = of(clean(), "contact.html", [{ file: "contact.html", title: "Contact" }]);
  assert.equal(r.ok, false);
  assert.equal(r.title, "Contact");
  assert.deepEqual(r.issues, [{ id: "missing-file", severity: "fail", message: "contact.html was planned but the AI never wrote it" }]);
});

test("title: missing, length, template words and uniqueness", () => {
  assert.deepEqual(ids(of(withPage("about.html", { title: null }), "about.html")).filter((x) => x.startsWith("title")), ["title"]);
  assert.equal(of(withPage("about.html", { title: null }), "about.html").ok, false);
  assert.equal(of(withPage("about.html", { title: "" }), "about.html").issues[0].id, "title");
  const short = of(withPage("about.html", { title: "About" }), "about.html");
  assert.ok(ids(short).includes("title-length")); assert.equal(short.ok, true);
  assert.ok(ids(of(withPage("about.html", { title: "A".repeat(71) }), "about.html")).includes("title-length"));
  for (const t of ["Lorem ipsum dolor sit amet here", "Untitled page for the church", "TODO write the title later", "[Church name] - About us page", "Document", "Home page"]) {
    const r = of(withPage("about.html", { title: t }), "about.html");
    assert.ok(ids(r).includes("title-template"), t); assert.equal(r.ok, false, t);
  }
  // "Document" inside a longer, real title is fine.
  assert.ok(!ids(of(withPage("about.html", { title: "Legal document help - Grace Church" }), "about.html")).includes("title-template"));
  const dup = of(withPage("about.html", { title: "Welcome - Grace Community Church" }), "about.html");
  assert.ok(dup.issues.some((i) => i.id === "title-unique" && i.message === "about.html has the same <title> as index.html" && i.severity === "fail"));
  assert.ok(!ids(of(withPage("about.html", { title: "Welcome - Grace Community Church" }), "index.html")).includes("title-unique"));
});

test("description: missing, length and uniqueness", () => {
  assert.ok(of(withPage("about.html", { desc: null }), "about.html").issues.some((i) => i.id === "description" && i.severity === "fail"));
  assert.ok(of(withPage("about.html", { desc: "" }), "about.html").issues.some((i) => i.id === "description"));
  assert.ok(ids(of(withPage("about.html", { desc: "Too short." }), "about.html")).includes("description-length"));
  assert.ok(ids(of(withPage("about.html", { desc: "x ".repeat(100) }), "about.html")).includes("description-length"));
  const same = clean(); const d = same[0].content.match(/name="description" content="([^"]*)"/)![1];
  same[1] = page("about.html", "About", { desc: d });
  assert.ok(of(same, "about.html").issues.some((i) => i.id === "description-unique" && i.severity === "fail" && /index\.html/.test(i.message)));
});

test("h1: none, two, empty, repeated and skipped levels", () => {
  assert.ok(of(withPage("about.html", { body: `<h2>Only</h2><p>${prose("a")}</p>` }), "about.html").issues.some((i) => i.id === "h1" && i.severity === "fail"));
  assert.ok(of(withPage("about.html", { body: `<h1></h1><p>${prose("a")}</p>` }), "about.html").issues.some((i) => i.id === "h1"));
  const two = of(withPage("about.html", { body: `<h1>A</h1><h1>B</h1><p>${prose("a")}</p>` }), "about.html");
  assert.ok(two.issues.some((i) => i.id === "h1" && /2 h1/.test(i.message)));
  const rep = of(withPage("about.html", { body: `<h1>Welcome heading</h1><p>${prose("a")}</p>` }), "about.html");
  assert.ok(rep.issues.some((i) => i.id === "h1-unique" && i.severity === "warn")); assert.equal(rep.ok, true);
  const skip = of(withPage("about.html", { body: `<h1>About</h1><h2>x</h2><h4>y</h4><p>${prose("a")}</p>` }), "about.html");
  assert.ok(skip.issues.some((i) => i.id === "heading-order" && i.severity === "warn"));
  // Going back up (h4 then h2) is fine.
  assert.ok(!ids(of(withPage("about.html", { body: `<h1>About</h1><h2>x</h2><h3>y</h3><h2>z</h2><p>${prose("a")}</p>` }), "about.html")).includes("heading-order"));
});

test("lang is a warning and the viewport tag is a failure", () => {
  const l = of(withPage("about.html", { lang: false }), "about.html");
  assert.ok(l.issues.some((i) => i.id === "lang" && i.severity === "warn")); assert.equal(l.ok, true);
  const v = of(withPage("about.html", { viewport: false }), "about.html");
  assert.ok(v.issues.some((i) => i.id === "viewport" && i.severity === "fail")); assert.equal(v.ok, false);
});

test("content: thin pages warn, near-empty pages fail, the home page is allowed to be short", () => {
  const thin = of(withPage("about.html", { body: `<h1>About</h1><p>${prose("t", 50)}</p>` }), "about.html");
  assert.ok(thin.issues.some((i) => i.id === "content-thin" && i.severity === "warn" && /thin page/.test(i.message))); assert.equal(thin.ok, true);
  const empty = of(withPage("about.html", { body: `<h1>About</h1><p>${prose("t", 10)}</p>` }), "about.html");
  assert.ok(empty.issues.some((i) => i.id === "content-empty" && i.severity === "fail" && /almost empty/.test(i.message)));
  const home = of(withPage("index.html", { body: `<h1>Welcome</h1><p>${prose("t", 50)}</p>` }), "index.html");
  assert.ok(!ids(home).includes("content-thin"));
  assert.ok(of(withPage("index.html", { body: `<h1>Welcome</h1><p>${prose("t", 10)}</p>` }), "index.html").issues.some((i) => i.id === "content-empty"));
});

test("content: menu, footer and scripts do not count as words", () => {
  const noMain = of(withPage("about.html", { main: false, body: `<h1>About</h1><p>${prose("t", 10)}</p><script>${prose("s", 200)}</script>` }), "about.html");
  assert.ok(noMain.words < 25); assert.ok(ids(noMain).includes("content-empty"));
  const inMain = of(clean(), "about.html");
  assert.ok(inMain.words >= 100 && inMain.words < 110);
});

test("content: a page that repeats another fails, a different one does not", () => {
  const files = clean();
  files[1] = page("about.html", "About", { body: `<h1>About heading</h1><h2>More</h2><p>${prose("welcome")}</p>` });
  const r = of(files, "about.html");
  assert.ok(r.issues.some((i) => i.id === "content-duplicate" && i.severity === "fail" && i.message.startsWith("about.html repeats index.html")));
  assert.ok(!ids(of(files, "index.html")).includes("content-duplicate"));
  assert.ok(!ids(of(clean(), "about.html")).includes("content-duplicate"));
});

test("placeholders are counted but never reported", () => {
  const r = of(withPage("about.html", { body: `<h1>About</h1><p>Call [Your phone number] or write to [Your email address] today. ${prose("p", 90)}</p>` }), "about.html");
  assert.equal(r.placeholders, 2); assert.deepEqual(r.issues, []);
  assert.equal(of(clean(), "about.html").placeholders, 0);
});

test("links: good ones pass, with and without .html, folders, queries and outside links", () => {
  const body = `<h1>About</h1><p>${prose("a")}</p><a href="index.html">a</a><a href="./services.html?x=1">b</a><a href="/about">c</a><a href="services">d</a><a href="css/style.css">e</a><a href="https://example.com/x">f</a><a href="mailto:a@b.c">g</a><a href="tel:+1555">h</a><a href="#">i</a><a href="#top">j</a>`;
  assert.deepEqual(of(withPage("about.html", { body }), "about.html").issues, []);
});

test("links: a missing page or file names the exact link and where it is", () => {
  const r = of(withPage("about.html", { body: `<h1>About</h1><p>${prose("a")}</p><a href="team.html">Meet the team</a><a href="docs/guide.pdf">Guide</a>` }), "about.html");
  const broken = r.issues.filter((i) => i.id === "link-broken");
  assert.equal(broken.length, 2); assert.equal(r.ok, false);
  assert.match(broken[0].message, /about\.html/); assert.match(broken[0].message, /"team\.html"/); assert.match(broken[0].message, /Meet the team/);
  assert.match(broken[1].message, /guide\.pdf/);
});

test("links: anchors on the same page and on other pages must exist", () => {
  const files = clean();
  files[0] = page("index.html", "Welcome", { body: `<h1>Welcome</h1><p>${prose("welcome")}</p><section id="top-block"></section><a href="#top-block">ok</a><a href="#nowhere">bad</a>` });
  files[1] = page("about.html", "About", { body: `<h1>About</h1><p>${prose("about")}</p><h2 id="team">Team</h2><a name="old"></a>` });
  files[2] = page("services.html", "Services", { body: `<h1>Services</h1><p>${prose("services")}</p><a href="about.html#team">ok</a><a href="about#old">ok</a><a href="about.html#staff">bad</a><a href="index.html#top-block">ok</a>` });
  const home = of(files, "index.html").issues.filter((i) => i.id === "link-broken");
  assert.equal(home.length, 1); assert.match(home[0].message, /"#nowhere"/); assert.match(home[0].message, /not on this page/);
  const svc = of(files, "services.html").issues.filter((i) => i.id === "link-broken");
  assert.equal(svc.length, 1); assert.match(svc[0].message, /"about\.html#staff"/); assert.match(svc[0].message, /not on about\.html/);
});

test("links: a link to a planned but missing page fails and says so", () => {
  const files = withPage("about.html", { body: `<h1>About</h1><p>${prose("a")}</p><a href="contact.html">Contact</a>` });
  const r = pageChecks(files, [{ file: "contact.html", title: "Contact" }]);
  const about = r.find((p) => p.file === "about.html")!;
  assert.ok(about.issues.some((i) => i.id === "link-broken" && /planned but never written/.test(i.message)));
  assert.equal(about.ok, false);
});

test("links: a flood of broken links is capped", () => {
  const many = Array.from({ length: 12 }, (_, i) => `<a href="gone${i}.html">x</a>`).join("");
  const r = of(withPage("about.html", { body: `<h1>About</h1><p>${prose("a")}</p>${many}` }), "about.html");
  assert.equal(r.issues.filter((i) => i.id === "link-broken").length, 7);
});

test("images: missing alt warns, empty alt is fine, a missing local file fails", () => {
  const base = `<h1>About</h1><p>${prose("a")}</p>`;
  const files = (img: string) => [...withPage("about.html", { body: base + img }), { path: "img/team.jpg", content: "AAAA", b64: true }];
  const noAlt = of(files(`<img src="img/team.jpg">`), "about.html");
  assert.ok(noAlt.issues.some((i) => i.id === "image-alt" && i.severity === "warn")); assert.equal(noAlt.ok, true);
  assert.deepEqual(of(files(`<img src="img/team.jpg" alt="">`), "about.html").issues, []);
  assert.deepEqual(of(files(`<img src="img/team.jpg" alt="The team">`), "about.html").issues, []);
  const gone = of(files(`<img src="img/nope.jpg" alt="x"><img src="https://cdn.example.com/a.jpg" alt="y"><img src="data:image/png;base64,AA" alt="z">`), "about.html");
  const m = gone.issues.filter((i) => i.id === "image-missing");
  assert.equal(m.length, 1); assert.equal(m[0].severity, "fail"); assert.match(m[0].message, /nope\.jpg/); assert.doesNotMatch(m[0].message, /cdn\.example/);
});

test("pageBrief lists only failures, names each page and is capped", () => {
  const files = withPage("about.html", { title: null, lang: false });
  const r = pageChecks(files);
  const b = pageBrief(r);
  assert.match(b, /^PAGE CHECK: about\.html: about\.html has no <title>/);
  assert.doesNotMatch(b, /language/); assert.doesNotMatch(b, /index\.html/);
  const huge = Array.from({ length: 80 }, (_, i) => `<a href="gone${i}.html">${"label ".repeat(5)}</a>`).join("");
  const many = Array.from({ length: 30 }, (_, i) => page(`p${i}.html`, `Page${i}`, { body: `<h1>P</h1><p>${prose("q" + i)}</p>${huge}`, title: null }));
  const big = pageBrief(pageChecks(many));
  assert.ok(big.length <= 2500 && big.length > 2000); assert.ok(big.startsWith("PAGE CHECK: "));
  assert.equal(pageBrief([]), "");
});

test("pageSummary counts pages, passing pages and warnings", () => {
  const files = clean();
  files[1] = page("about.html", "About", { lang: false, title: "About" }); // two warnings, still passes
  files[2] = page("services.html", "Services", { viewport: false }); // a failure
  assert.deepEqual(pageSummary(pageChecks(files)), { pages: 3, ok: 2, warnings: 2 });
});

const SITE = ["index.html", "about.html", "services.html", "contact.html", "our-team.html", "css/style.css", "blog/post.html"];
test("requestPages: file names, page words, home words and whole-site words", () => {
  assert.deepEqual(requestPages({ request: "x", where: "about.html" }, SITE), ["about.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "On the About page" }, SITE), ["about.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "the About Us page" }, SITE), ["about.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "the services page" }, SITE), ["services.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "service page" }, SITE), ["services.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "our team page" }, SITE), ["our-team.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "Home page" }, SITE), ["index.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "the hero" }, SITE), ["index.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "header" }, SITE), ["index.html"]);
  assert.deepEqual(requestPages({ request: "x", where: "contact.html and the About page" }, SITE), ["about.html", "contact.html"]);
  const all = ["index.html", "about.html", "services.html", "contact.html", "our-team.html"];
  for (const w of ["every page", "All pages", "site-wide", "the menu", "footer", "navigation"]) assert.deepEqual(requestPages({ request: "x", where: w }, SITE), all, w);
  assert.deepEqual(requestPages({ request: "x", where: "somewhere" }, SITE), []);
  assert.deepEqual(requestPages({ request: "x", where: "" }, SITE), []);
  assert.deepEqual(requestPages({ request: "x", where: "pricing page" }, SITE), []);
  assert.deepEqual(requestPages({ request: "x", where: "Home page" }, ["about.html"]), ["about.html"]);
});
