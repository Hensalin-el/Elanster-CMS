import { test } from "node:test";
import assert from "node:assert/strict";
import { designBrief, measurePage, scoreChecks, scoreMeasurements, scoreSite, type Measurements, type SectionMeasure } from "../src/lib/designscore";

const sec = (o: Partial<SectionMeasure> = {}): SectionMeasure => ({ height: 600, ground: "light", columns: 3, cards: 3, mediaCount: 0, mediaShare: 0, headingPx: 36, hasLargeVisual: false, textChars: 300, alignment: "centre", ...o });
const page = (sections: SectionMeasure[], o: Partial<Measurements> = {}): Measurements => ({
  sections, h1Px: 40, bodyPx: 16, heroHeightShare: 0.5, heroHasVisualInFirstViewport: false, distinctFontFamilies: 1, distinctAccentHues: 1, animatedElements: 6, motionKinds: ["reveal"], pageHeight: 3600, ...o,
});

const boring = () => page(Array.from({ length: 6 }, () => sec()));
const solid = () => page([
  sec({ columns: 2, cards: 0, mediaCount: 1, mediaShare: 0.5, hasLargeVisual: true, headingPx: 64, alignment: "split" }),
  sec(), sec({ ground: "dark", columns: 1, cards: 0, alignment: "centre", headingPx: 48 }),
  sec({ columns: 2, cards: 0, mediaCount: 1, mediaShare: 0.2, alignment: "split", headingPx: 44 }),
  sec({ headingPx: 40 }), sec({ columns: 1, cards: 0, alignment: "left", headingPx: 52 }),
], { h1Px: 52, bodyPx: 16, heroHeightShare: 0.7, heroHasVisualInFirstViewport: true, distinctAccentHues: 1, animatedElements: 8, motionKinds: ["reveal", "hover"] });
const bold = () => page([
  sec({ columns: 2, cards: 0, mediaCount: 1, mediaShare: 0.7, hasLargeVisual: true, headingPx: 96, alignment: "split", ground: "dark" }),
  sec({ columns: 1, cards: 0, alignment: "centre", headingPx: 72, ground: "colour" }),
  sec({ columns: 2, cards: 0, mediaCount: 1, mediaShare: 0.5, hasLargeVisual: true, alignment: "split", headingPx: 48 }),
  sec({ columns: 3, cards: 3, headingPx: 36, ground: "dark" }),
  sec({ columns: 1, cards: 0, mediaCount: 1, mediaShare: 0.9, hasLargeVisual: true, alignment: "left", headingPx: 80 }),
  sec({ columns: 2, cards: 0, alignment: "split", ground: "colour", headingPx: 56 }),
], { h1Px: 110, bodyPx: 17, heroHeightShare: 1, heroHasVisualInFirstViewport: true, distinctAccentHues: 3, animatedElements: 30, motionKinds: ["reveal", "marquee", "sticky", "hover"], distinctFontFamilies: 2 });

test("design score: boring, solid and bold pages come out in order", () => {
  const b = scoreMeasurements(boring()), s = scoreMeasurements(solid()), o = scoreMeasurements(bold());
  assert.equal(b.verdict, "plain"); assert.equal(s.verdict, "solid"); assert.equal(o.verdict, "bold");
  assert.ok(b.total < s.total && s.total < o.total, `${b.total} < ${s.total} < ${o.total}`);
});

test("design score: a boring page says why in plain English and what to change", () => {
  const b = scoreMeasurements(boring());
  const boringText = b.boring.join(" "); const changeText = b.changes.join(" ");
  assert.match(boringText, /No section has a large visual/);
  assert.match(boringText, /6 sections in a row use the same layout/);
  assert.match(boringText, /heading plus a row of cards/);
  assert.match(boringText, /headline is only 2.5x the body text/);
  assert.match(boringText, /same background/);
  assert.match(changeText, /second card row into a split layout with a large image/);
  assert.match(changeText, /full-width dark or accent band/);
  assert.match(changeText, /hero visual fill at least half the first screen/);
  assert.match(changeText, /3\.2 times the body/);
  assert.ok(b.parts.length === 6 && b.parts.reduce((a, p) => a + p.weight, 0) === 100);
});

test("design score: adding a large visual or more variety never lowers the score", () => {
  const base = boring(); const s0 = scoreMeasurements(base).total;
  let prev = s0;
  for (let i = 0; i < 6; i++) {
    const m = boring(); for (let j = 0; j <= i; j++) m.sections[j] = sec({ columns: (j % 2) + 1, cards: 0, alignment: (["split", "left", "centre"] as const)[j % 3], mediaCount: 1, mediaShare: 0.6, hasLargeVisual: true });
    const t = scoreMeasurements(m).total; assert.ok(t >= prev, `visual step ${i}: ${t} < ${prev}`); prev = t;
  }
  prev = s0;
  const grounds: SectionMeasure["ground"][] = ["dark", "colour", "dark", "colour", "dark"];
  for (let i = 0; i < 5; i++) {
    const m = boring();
    for (let j = 0; j <= i; j++) m.sections[j + 1] = sec({ columns: (j % 2) + 1, cards: 0, alignment: j % 2 ? "left" : "split", ground: grounds[j] });
    const t = scoreMeasurements(m).total; assert.ok(t >= prev, `variety step ${i}: ${t} < ${prev}`); prev = t;
  }
});

test("design score: the brief is empty unless the page is plain, and short", () => {
  assert.equal(designBrief(scoreMeasurements(bold())), "");
  assert.equal(designBrief(scoreMeasurements(solid())), "");
  const brief = designBrief(scoreMeasurements(boring()));
  assert.ok(brief.length > 100 && brief.length <= 900, `length ${brief.length}`);
  assert.match(brief, /large visual/);
});

test("design score: checks only ever say ok or warn", () => {
  const plain = scoreChecks(scoreMeasurements(boring()));
  assert.ok(plain.every((c) => c.status === "ok" || c.status === "warn"));
  assert.equal(plain.find((c) => c.id === "design-score")?.status, "warn");
  assert.equal(plain.find((c) => c.id === "design-visual")?.status, "warn");
  const good = scoreChecks(scoreMeasurements(bold()));
  assert.ok(good.every((c) => c.status === "ok"), JSON.stringify(good.filter((c) => c.status !== "ok")));
  const sc = scoreMeasurements(solid());
  for (const c of scoreChecks(sc).filter((x) => x.id !== "design-score")) assert.equal(c.status, (sc.parts.find((p) => `design-${p.id}` === c.id)!.score < 50) ? "warn" : "ok");
});

test("design score: the same measurements always give the same score", () => {
  assert.deepEqual(scoreMeasurements(solid()), scoreMeasurements(solid()));
  assert.deepEqual(scoreMeasurements(page([])).parts.length, 6);
});

// ---- real browser ----
const svg = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#e0561b"/><circle cx="400" cy="300" r="200" fill="#111"/></svg>')}`;
const card = (i: number) => `<div class="c"><h3>Card ${i}</h3><p>Some short description for card number ${i} that fills the card.</p></div>`;
const plainSection = (i: number) => `<section><h2>Section ${i} heading</h2><div class="row">${card(1)}${card(2)}${card(3)}</div></section>`;
const plainHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Plain</title><style>body{margin:0;font:16px Arial;color:#222;background:#fff}section{padding:60px 40px;text-align:center}h1{font-size:40px;margin:0}h2{font-size:32px}.row{display:flex;gap:20px}.c{flex:1;border:1px solid #ddd;padding:20px}</style></head><body><section><h1>Plain site</h1><p>A plain intro paragraph that is long enough to count as body text for the measurement.</p><div class="row">${card(1)}${card(2)}${card(3)}</div></section>${[1, 2, 3, 4, 5].map(plainSection).join("")}</body></html>`;
const boldHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Bold</title><style>
body{margin:0;font:17px Georgia;color:#111;background:#fff}
.hero{min-height:100vh;display:grid;grid-template-columns:1fr 1fr;align-items:center;background:#0d0d12;color:#fff}.hero h1{font-size:112px;line-height:.95;margin:0 40px}.hero img{width:100%;height:100vh;object-fit:cover}
.band{padding:120px 40px;background:#e0561b;color:#fff}.band h2{font-size:84px;margin:0}
.split{display:grid;grid-template-columns:1fr 1fr;min-height:560px}.split img{width:100%;height:100%;object-fit:cover}.split div{padding:60px;align-self:center}.split h2{font-size:48px}
.dark{background:#111;color:#fff;padding:100px 40px}.dark h2{font-size:64px}
.marq{overflow:hidden;white-space:nowrap;background:#f4efe6;padding:30px 0}.marq div{display:inline-block;font-size:40px;animation:m 12s linear infinite}@keyframes m{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.lift{padding:80px 40px;display:flex;gap:20px}.lift div{flex:1;padding:30px;background:#eee;transition:transform .3s}.lift div:hover{transform:translateY(-8px);box-shadow:0 8px 20px #0003}
.stick{position:sticky;top:0;height:200px;background:#2a6;color:#fff;padding:40px}
.reveal{opacity:1;transition:opacity .6s}
</style></head><body>
<section class="hero"><h1 class="reveal">Make it unforgettable</h1><img src="${svg}" alt="art"></section>
<section class="marq"><div>One thing - another thing - a third thing - one thing - another thing - a third thing - one thing - another thing - a third thing - one thing - another thing - a third thing</div></section>
<section class="band"><h2>Bold statement in colour</h2><p>Short supporting line that explains the statement in a few words for the visitor.</p></section>
<section class="split"><img src="${svg}" alt="art"><div><h2>Split layout</h2><p>Text beside a large picture, with enough words here to count as a proper paragraph of body copy.</p></div></section>
<section class="dark"><h2>A dark moment</h2><p>Another paragraph of body copy that is long enough to count in the measurement of the page.</p></section>
<section class="split"><div><h2>Flipped split</h2><p>Text first this time and the picture on the other side, with another long paragraph of copy.</p></div><img src="${svg}" alt="art"></section>
<section class="lift"><div>One</div><div>Two</div><div>Three</div></section>
<div class="stick">Pinned note</div><section style="height:500px;padding:40px"><h2 style="font-size:56px">The end</h2></section>
</body></html>`;

test("design score: a real browser tells a plain six-section page from a bold one", async (t) => {
  const plain = await measurePage([{ path: "index.html", content: plainHtml }]);
  if (!plain.available) return t.skip("no Chrome or Edge on this machine");
  assert.ok(plain.measurements, plain.error);
  const bold = await measurePage([{ path: "index.html", content: boldHtml }]);
  assert.ok(bold.measurements, bold.error);
  const sp = scoreMeasurements(plain.measurements!), sb = scoreMeasurements(bold.measurements!);
  assert.equal(plain.measurements!.sections.length, 6);
  assert.ok(plain.measurements!.sections.every((s) => s.cards >= 3), JSON.stringify(plain.measurements!.sections));
  assert.ok(bold.measurements!.sections.some((s) => s.hasLargeVisual));
  assert.equal(sp.verdict, "plain", JSON.stringify(sp));
  assert.ok(sb.total - sp.total >= 30, `bold ${sb.total} vs plain ${sp.total}: ${JSON.stringify(bold.measurements)}`);
  console.log(`designscore fixtures: plain ${sp.total} (${sp.verdict}), bold ${sb.total} (${sb.verdict})`);
  const site = await scoreSite([{ path: "index.html", content: boldHtml }, { path: "about.html", content: plainHtml }], ["about.html"]);
  assert.equal(site.pages.length, 2); assert.match(site.text, /DESIGN SCORE \d+\/100/);
});
