import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { fillPictureGaps, findPlaceholders, imageRules, pictureNeed, picturePlan, placeholderSvg, subjectQueries } from "../src/lib/imageplan";
import { cleanSvg } from "../src/lib/draftassets";
import { photoOkFor } from "../src/lib/stockphotos";

const page = (body: string, path = "index.html"): DraftFile => ({ path, content: `<!doctype html><html><body>${body}</body></html>` });
const b64 = (path: string): DraftFile => ({ path, content: "AAAA", b64: true });

test("need by kind: software none, shop things, services service", () => {
  assert.equal(pictureNeed("SaaS app"), "none");
  assert.equal(pictureNeed("software platform for invoicing"), "none");
  assert.equal(pictureNeed("cleaning company"), "service");
  assert.equal(pictureNeed("dental clinic"), "service");
  assert.equal(pictureNeed("cooking store"), "things");
  assert.equal(pictureNeed("church"), "service");
  assert.equal(pictureNeed("cleaning software"), "none");
  assert.equal(pictureNeed("", ["Dashboard", "Integrations"]), "none");
  assert.equal(pictureNeed("something unusual"), "service");
});

test("imageRules differ by need and stay short", () => {
  assert.match(imageRules("none"), /NO photographs/);
  const s = imageRules("service");
  assert.match(s, /data-cms-placeholder="true"/); assert.match(s, /find_photos/);
  assert.ok(s.split(/\s+/).length < 350);
  assert.match(imageRules("things"), /shop or store/);
});

test("subjectQueries strips people words and is deterministic", () => {
  const q = subjectQueries("Meet our friendly team of cleaners", "cleaning company");
  assert.ok(q.length >= 1 && q.length <= 3);
  for (const x of q) assert.doesNotMatch(x, /team|cleaners|friendly? people|meet/i);
  assert.deepEqual(subjectQueries("Kitchen deep clean", "cleaning company"), subjectQueries("Kitchen deep clean", "cleaning company"));
  assert.equal(subjectQueries("Kitchen deep clean", "cleaning company")[0], "kitchen deep clean");
  assert.ok(subjectQueries("Our patients", "dental clinic").every((x) => !/patient/i.test(x)));
});

test("placeholderSvg is valid, safe, deterministic and says what it is", () => {
  const a = placeholderSvg({ label: "Clean kitchen <script>alert(1)</script>", width: 1200, height: 800, color: "#0a7d5a" });
  assert.equal(a, placeholderSvg({ label: "Clean kitchen <script>alert(1)</script>", width: 1200, height: 800, color: "#0a7d5a" }));
  assert.equal(cleanSvg(a).ok, true);
  assert.doesNotMatch(a, /<script|\son[a-z]+=|javascript:/i);
  assert.match(a, /Your photo here/);
  assert.match(a, /viewBox="0 0 1200 800"/);
  assert.notEqual(a, placeholderSvg({ label: "Hand tools", width: 1200, height: 800 }));
  assert.equal(cleanSvg(placeholderSvg({ label: "", width: 10, height: 10, color: "nonsense" })).ok, true);
});

test("findPlaceholders lists marked, stock and placeholder pictures but not own photos", () => {
  const files = [
    page(`<img src="images/photo-1.jpg" alt="Us"><img src="images/logo.png" alt="Logo" data-cms-placeholder="true"><img src="images/a.jpg" alt="A" data-cms-placeholder="true">
      <img src="images/stock-1.jpg" alt="Pot"><img src="images/placeholder-2.svg" alt="P"><img src="images/b.jpg" alt="B">`),
  ];
  assert.deepEqual(findPlaceholders(files).map((p) => p.src), ["images/a.jpg", "images/stock-1.jpg", "images/placeholder-2.svg"]);
});

test("fillPictureGaps fills missing and empty pictures with marked placeholders", () => {
  const files: DraftFile[] = [
    page(`<h2>Our kitchens</h2><img src="images/gone.jpg" width="600" height="400" alt="">
      <img alt="Empty one" src=""><img src="images/empty.png" alt="Empty file"><img src="images/ok.jpg" alt="Fine"><img src="https://x.test/a.jpg" alt="Remote">`),
    page(`<img src="../images/gone.jpg" alt="Again">`, "sub/about.html"),
    b64("images/ok.jpg"), { path: "images/empty.png", content: "", b64: true },
  ];
  const r = fillPictureGaps(files, { need: "service", color: "#336699" });
  assert.equal(r.filled, 4);
  const ph = r.files.filter((f) => /^images\/placeholder-\d+\.svg$/.test(f.path));
  assert.equal(ph.length, 3);   // the two uses of gone.jpg share one placeholder
  for (const f of ph) assert.equal(cleanSvg(f.content).ok, true);
  const html = r.files[0].content;
  assert.match(html, /<img src="images\/placeholder-1\.svg"[^>]*data-cms-placeholder="true"/);
  assert.match(html, /width="600" height="400"/);
  assert.match(html, /alt="Our kitchens"/);
  assert.match(ph.find((f) => f.path === "images/placeholder-1.svg")!.content, /viewBox="0 0 600 400"/);
  assert.match(html, /src="images\/ok\.jpg" alt="Fine"/);
  assert.doesNotMatch(html.match(/<img src="images\/ok\.jpg"[^>]*>/)![0], /data-cms-placeholder/);
  assert.match(html, /src="https:\/\/x\.test\/a\.jpg"/);
  assert.match(r.files[1].content, /src="..\/images\/placeholder-1\.svg"/);
  assert.equal(r.notes.length, 3);
  assert.equal(findPlaceholders(r.files).length, 4);
});

test("fillPictureGaps is idempotent and leaves own photos and the logo alone", () => {
  const files: DraftFile[] = [page(`<img src="images/missing.jpg" alt="Gap"><img src="images/photo-3.jpg" alt="Own, missing"><img src="images/logo.svg" alt="Logo">`), { path: "images/logo.svg", content: "<svg/>" }];
  const once = fillPictureGaps(files, { need: "service" });
  assert.equal(once.filled, 1);
  const twice = fillPictureGaps(once.files, { need: "service" });
  assert.equal(twice.filled, 0);
  assert.deepEqual(twice.files, once.files);
  assert.match(once.files[0].content, /src="images\/photo-3\.jpg" alt="Own, missing"/);
  assert.doesNotMatch(once.files[0].content, /logo\.svg"[^>]*data-cms/);
});

test("fillPictureGaps does nothing for software", () => {
  const files = [page(`<img src="images/gone.jpg" alt="x">`)];
  const r = fillPictureGaps(files, { need: "none" });
  assert.equal(r.filled, 0); assert.equal(r.files, files);
});

test("the photo safety filter: church rules only for church, distress refused everywhere", () => {
  assert.equal(photoOkFor("clean kitchen", { title: "Bright kitchen", tags: [{ name: "kitchen" }] }), true);
  assert.equal(photoOkFor("clean kitchen", { title: "Chef knife on a board" }), true);
  assert.equal(photoOkFor("treatment room", { title: "Patient in pain", tags: [{ name: "hospital" }] }), false);
  assert.equal(photoOkFor("room", { title: "Crying woman" }), false);
  assert.equal(photoOkFor("x", { title: "Nude beach" }), false);
  assert.equal(photoOkFor("wine shop shelves", { title: "Wine bottles on shelves" }), true);
  assert.equal(photoOkFor("village church", { title: "Wine bottles on shelves" }), false);
  assert.equal(photoOkFor("village church", { title: "Old stone church interior" }), true);
  assert.equal(photoOkFor("village church", { title: "Sunset over a field" }), false);
  assert.equal(photoOkFor("hall", { title: "Plain hall" }, "Church"), false);
});

const secs = ["Hero", "Features", "How it works", "Pricing", "Team", "Contact", "FAQ"].map((h, i) => ({ id: `s${i}`, heading: h }));

test("picturePlan: hero art always, a visual at least every second section", () => {
  for (const need of ["none", "service", "things"] as const) for (const hasOwnPhotos of [false, true]) {
    const plan = picturePlan(secs, { need, kind: "cleaning company", hasOwnPhotos });
    assert.equal(plan[0].source, "art"); assert.equal(plan[0].kind, "hero"); assert.equal(plan[0].section, "s0");
    assert.ok(plan.length >= Math.floor(secs.length / 2) + 1);
    for (const s of plan) { assert.ok(s.width > 0 && s.height > 0); assert.ok(s.subject.length > 0); }
    for (let i = 0; i < secs.length - 1; i += 2) assert.ok(plan.some((p) => p.section === secs[i + 1].id), `section ${i + 1} has a visual`);
  }
  assert.equal(picturePlan([], { need: "none", kind: "x", hasOwnPhotos: false }).length, 1);
});

test("picturePlan: software is all art; services alternate and never repeat a source back to back", () => {
  assert.ok(picturePlan(secs, { need: "none", kind: "SaaS app", hasOwnPhotos: true }).every((s) => s.source === "art"));
  const svc = picturePlan(secs, { need: "service", kind: "cleaning company", hasOwnPhotos: false });
  assert.ok(svc.some((s) => s.source === "stock")); assert.ok(svc.some((s) => s.source === "art"));
  svc.forEach((s, i) => { if (i) assert.notEqual(s.source, svc[i - 1].source); });
  const own = picturePlan(secs, { need: "service", kind: "cleaning company", hasOwnPhotos: true });
  assert.equal(own[1].source, "own"); assert.equal(own.filter((s) => s.source === "own").length, 1);
  own.forEach((s, i) => { if (i) assert.notEqual(s.source, own[i - 1].source); });
});

test("imageRules mentions the art tool for every need and stays short", () => {
  for (const need of ["none", "service", "things"]) { const s = imageRules(need); assert.match(s, /add_illustration/); assert.match(s, /full-bleed or oversized/); assert.ok(s.split(/\s+/).length < 420); }
});

test("fillPictureGaps with art: marked empty slots get an illustration, once", () => {
  const html = page(`<h2>Product tour</h2><img data-cms-art="true" width="1200" height="800" alt=""><img src="images/logo.svg" alt="Logo">`);
  const files = [html, { path: "images/logo.svg", content: "<svg/>" }];
  const none = fillPictureGaps(files, { need: "none" });
  assert.equal(none.filled, 0); assert.equal(none.files, files);
  const r = fillPictureGaps(files, { need: "none", color: "#0f766e", art: true });
  assert.equal(r.filled, 1);
  const art = r.files.find((f) => /^images\/art-/.test(f.path))!;
  assert.ok(art && cleanSvg(art.content).ok);
  const img = r.files[0].content.match(/<img[^>]*data-cms-art[^>]*>/)![0];
  assert.match(img, /src="images\/art-1\.svg"/); assert.match(img, /alt="Product tour"/); assert.doesNotMatch(img, /data-cms-placeholder/);
  const again = fillPictureGaps(r.files, { need: "none", color: "#0f766e", art: true });
  assert.equal(again.filled, 0); assert.equal(again.files.length, r.files.length);
  // On a service site the same slot gets art too, and ordinary gaps still get the placeholder
  const svc = fillPictureGaps([page(`<img data-cms-art="true"><img src="images/x.jpg" alt="x">`)], { need: "service", art: true });
  assert.equal(svc.filled, 2); assert.equal(svc.files.filter((f) => /^images\/art-/.test(f.path)).length, 1); assert.equal(svc.files.filter((f) => /^images\/placeholder-/.test(f.path)).length, 1);
});
