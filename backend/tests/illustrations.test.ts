import { test } from "node:test";
import assert from "node:assert/strict";
import { Parser } from "htmlparser2";
import { ART_SIZES, ILLUSTRATION_STYLES, addArt, illustration, illustrationFile, paletteFrom, type IllustrationKind } from "../src/lib/illustrations";
import { cleanSvg } from "../src/lib/draftassets";
import { contrastRatio, parseColor } from "../src/lib/brand";

const pal = paletteFrom("#0f766e");
const base = { kind: "hero" as IllustrationKind, subject: "Workflow automation", palette: pal, width: 1600, height: 1000 };

/** Well-formed means every opened tag is closed in order (self-closing ones included). */
function wellFormed(svg: string) {
  const stack: string[] = []; let ok = true;
  const p = new Parser({ onopentag: (name) => { stack.push(name); }, onclosetag: (name) => { if (stack.pop() !== name) ok = false; }, onerror: () => { ok = false; } }, { xmlMode: true });
  p.write(svg); p.end();
  return ok && stack.length === 0;
}

test("same input gives the same picture; seed and style change it", () => {
  assert.equal(illustration(base), illustration({ ...base }));
  assert.notEqual(illustration(base), illustration({ ...base, seed: "other" }));
  const outs = ILLUSTRATION_STYLES.map((style) => illustration({ ...base, seed: "s", style }));
  assert.equal(new Set(outs).size, ILLUSTRATION_STYLES.length);
});

test("every style and kind is well-formed, safe and small", () => {
  const kinds = Object.keys(ART_SIZES) as IllustrationKind[];
  for (const style of ILLUSTRATION_STYLES) for (const kind of kinds) for (const subject of ["Workflow automation", "Our team", "Analytics report", "Secure data", "Plug-in integrations", "Cloud storage", "Clean clinic", "Kitchen menu", "Build tools", "Learn courses", "Something else"]) {
    const { width, height } = ART_SIZES[kind];
    const svg = illustration({ kind, subject, palette: pal, width, height, style });
    assert.ok(wellFormed(svg), `${style}/${kind}/${subject} is not well-formed`);
    const c = cleanSvg(svg); assert.ok(c.ok, `${style}/${kind}/${subject} fails cleanSvg`);
    assert.ok(svg.length < 40_000, `${style}/${kind}/${subject} is ${svg.length} bytes`);
    assert.doesNotMatch(svg.replace(' xmlns="http://www.w3.org/2000/svg"', ""), /<script|foreignObject|https?:|javascript:|\son[a-z]+=|<image|xlink:href/i);
    assert.match(svg, /role="img"/); assert.match(svg, /aria-label="Illustration: /);
  }
});

test("only palette colours are used", () => {
  const allowed = new Set([pal.ground, pal.ink, pal.accent, pal.soft, pal.contrast].map((c) => c!.toLowerCase()));
  for (const subject of ["Workflow automation", "Our team", "Kitchen menu", "Plug-in integrations"]) {
    const svg = illustration({ ...base, subject });
    for (const m of svg.matchAll(/#[0-9a-f]{6}\b/gi)) assert.ok(allowed.has(m[0].toLowerCase()), `${m[0]} is not in the palette`);
  }
});

test("subject words pick different motifs", () => {
  const subjects = ["Workflow automation", "Our team", "Analytics report", "Secure data", "Plug-in integrations", "Cloud storage", "Clean clinic", "Kitchen menu", "Build tools", "Learn courses", "Zzz"];
  const outs = subjects.map((subject) => illustration({ ...base, subject, seed: "same", style: "lines" }));
  assert.equal(new Set(outs).size, subjects.length);
  // Strip the label: the drawing itself must differ between motifs, not just the aria-label
  assert.equal(new Set(outs.map((s) => s.replace(/aria-label="[^"]*"/, ""))).size, subjects.length);
});

test("the subject is escaped in the label", () => {
  const svg = illustration({ ...base, subject: `Tom's "<b>&</b>" <script>x</script>` });
  assert.ok(cleanSvg(svg).ok); assert.ok(wellFormed(svg)); assert.doesNotMatch(svg, /<script/);
});

test("bad palette values fall back instead of leaking into the SVG", () => {
  const svg = illustration({ ...base, palette: { ground: "red\" onload=\"x", ink: "nope", accent: "#12", soft: "" } });
  assert.ok(cleanSvg(svg).ok); assert.doesNotMatch(svg, /onload/);
});

test("paletteFrom keeps ink readable on the ground, light and dark", () => {
  for (const brand of ["#0f766e", "#2563eb", "#facc15", "#ffffff", "#000000", "#e11d48", "nonsense"]) for (const dark of [false, true]) {
    const p = paletteFrom(brand, dark);
    assert.ok(contrastRatio(parseColor(p.ink)!, parseColor(p.ground)!) >= 4.5, `${brand} dark=${dark}`);
    for (const v of Object.values(p)) assert.match(v, /^#[0-9a-f]{6}$/);
  }
  assert.notEqual(paletteFrom("#0f766e").ground, paletteFrom("#0f766e", true).ground);
});

test("illustrationFile names the file", () => {
  const f = illustrationFile({ ...base, name: "Home Hero!" });
  assert.equal(f.path, "images/art-home-hero.svg"); assert.match(f.content, /^<svg/);
});

test("addArt is idempotent, unique and keeps other files", () => {
  const other = { path: "index.html", content: "<p>hi</p>" };
  const o = { subjects: [{ section: "hero", subject: "Workflow automation", kind: "hero" as const }, { section: "features", subject: "Our team" }, { section: "features", subject: "Our team" }], palette: pal, seed: "x" };
  const a = addArt([other], o);
  assert.equal(a.paths.length, 3); assert.equal(new Set(a.paths).size, 3);
  for (const p of a.paths) assert.match(p, /^images\/art-[a-z0-9-]+\.svg$/);
  assert.equal(a.files.length, 4); assert.ok(a.files.includes(other));
  const b = addArt(a.files, o);
  assert.deepEqual(b.paths, a.paths); assert.equal(b.files.length, 4);
  assert.deepEqual([...b.files].sort((x, y) => x.path.localeCompare(y.path)), [...a.files].sort((x, y) => x.path.localeCompare(y.path)));
  // Same two subjects get different pictures (the style rotates)
  assert.notEqual(a.files.find((f) => f.path === a.paths[1])!.content, a.files.find((f) => f.path === a.paths[2])!.content);
});
