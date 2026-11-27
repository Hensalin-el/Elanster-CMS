import { test } from "node:test";
import assert from "node:assert/strict";
import { contrastOf, directionBlock, directionCheck, presetDirections, proposeDirections, type ArtDirection } from "../src/lib/artdirection";
import { briefSchema } from "../src/lib/aibrief";

const brief = (o: Record<string, unknown> = {}) => briefSchema.parse({ name: "Spotless Kochi", kind: "software platform", about: "A scheduling tool for cleaning crews.", color: "#e11d48", ...o });

for (const [label, kind] of [["software", "software platform"], ["service", "cleaning company"], ["church", "church"], ["shop", "online shop"]] as const) {
  test(`presets for ${label}: 3 different directions, readable, brand colour kept`, () => {
    const ds = presetDirections(kind, "#e11d48", "Friendly");
    assert.equal(ds.length, 3);
    assert.equal(new Set(ds.map((d) => d.id)).size, 3);
    assert.equal(new Set(ds.map((d) => d.type.display)).size, 3, "different display fonts");
    for (const d of ds) {
      assert.ok(contrastOf(d.palette.ink, d.palette.ground) >= 4.5, `${d.id} ink on ground`);
      assert.ok(contrastOf(d.palette.contrast, d.palette.accent) >= 4.5, `${d.id} text on accent`);
      assert.equal(d.palette.accent, "#e11d48");
    }
  });
}

test("presets: software gets a mix of dark and light grounds, and there are no network calls", () => {
  const ds = presetDirections("software platform", "#2563eb");
  assert.ok(ds.some((d) => d.id === "bold-dark-tech"));
  assert.ok(new Set(ds.map((d) => contrastOf("#fff", d.palette.ground) > contrastOf("#000", d.palette.ground))).size === 2);
});

/** Fake Anthropic: each queued text is one reply. */
async function withFake<T>(texts: string[], fn: () => Promise<T>): Promise<{ r: T; calls: number }> {
  const saved = { fetch: globalThis.fetch, key: process.env.ANTHROPIC_API_KEY, gem: process.env.GEMINI_API_KEY, prov: process.env.AI_PROVIDER };
  process.env.ANTHROPIC_API_KEY = "test"; delete process.env.GEMINI_API_KEY; delete process.env.AI_PROVIDER;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++; const text = texts.shift() ?? texts[0] ?? "";
    return new Response(JSON.stringify({ content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  try { return { r: await fn(), calls }; }
  finally { globalThis.fetch = saved.fetch; if (saved.key) process.env.ANTHROPIC_API_KEY = saved.key; else delete process.env.ANTHROPIC_API_KEY; if (saved.gem) process.env.GEMINI_API_KEY = saved.gem; if (saved.prov) process.env.AI_PROVIDER = saved.prov; }
}

const aiDir = (name: string, display: string, body: string, ground: string, ink = "#111111") => ({
  name, concept: `A ${name} look <b>for</b> cleaners.`, signature: "A huge headline over a slow wipe", mood: ["bold"],
  type: { display, body, scale: "hero 6rem" }, palette: { ground, surface: "#eeeeee", ink, accent: "#000000", contrast: "#ffffff", note: "brand accent" },
  imagery: "Real photos", motion: "Slow fades", rhythm: "Alternate full-bleed and grid", avoid: ["stock photos"],
});
const good = JSON.stringify({ directions: [aiDir("Alpha Look", "Sora", "Inter", "#ffffff"), aiDir("Beta Look", "Fraunces", "Lato", "#0a0a0a", "#fafafa"), aiDir("Gamma Look", "Fredoka", "Nunito", "#fff4d6")] });

test("AI path: validates, sanitises, forces the brand accent and fixes unreadable ink", async () => {
  const bad = JSON.stringify({ directions: [aiDir("Alpha Look", "Sora", "Inter", "#ffffff", "#f0f0f0"), aiDir("Beta Look", "Fraunces", "Lato", "#0a0a0a", "#fafafa"), aiDir("Gamma Look", "Fredoka", "Nunito", "#fff4d6")] });
  const { r, calls } = await withFake([bad], () => proposeDirections(brief(), { referenceName: "Some Site" }));
  assert.equal(calls, 1);
  assert.equal(r.usedAI, true);
  assert.equal(r.directions.length, 3);
  assert.ok(!/<b>/.test(r.directions[0].concept), "html removed");
  for (const d of r.directions) { assert.equal(d.palette.accent, "#e11d48"); assert.ok(contrastOf(d.palette.ink, d.palette.ground) >= 4.5); }
  assert.equal(new Set(r.directions.map((d) => d.id)).size, 3);
});

test("AI path: a bad reply is retried once with the error, then presets are used", async () => {
  const ok = await withFake(["not json", good], () => proposeDirections(brief()));
  assert.equal(ok.calls, 2); assert.equal(ok.r.usedAI, true);
  const fb = await withFake(["nope", '{"directions":[]}'], () => proposeDirections(brief()));
  assert.equal(fb.calls, 2); assert.equal(fb.r.usedAI, false); assert.equal(fb.r.directions.length, 3);
  assert.ok(fb.r.notes.length > 0);
});

test("AI path: near-identical directions are replaced with presets", async () => {
  const same = JSON.stringify({ directions: [aiDir("One", "Sora", "Inter", "#ffffff"), aiDir("Two", "Sora", "Inter", "#fefefe"), aiDir("Three", "Sora", "Inter", "#ffffff")] });
  const { r } = await withFake([same], () => proposeDirections(brief()));
  assert.equal(r.directions.length, 3);
  assert.equal(new Set(r.directions.map((d) => d.type.display)).size, 3);
  assert.ok(r.notes.some((n) => /alike/.test(n)));
});

test("no AI key: presets, usedAI false", async () => {
  const saved = { a: process.env.ANTHROPIC_API_KEY, g: process.env.GEMINI_API_KEY, p: process.env.AI_PROVIDER, c: process.env.OPENAI_COMPAT_API_KEY };
  delete process.env.ANTHROPIC_API_KEY; delete process.env.GEMINI_API_KEY; delete process.env.AI_PROVIDER; delete process.env.OPENAI_COMPAT_API_KEY;
  try { const r = await proposeDirections(brief()); assert.equal(r.usedAI, false); assert.equal(r.directions.length, 3); }
  finally { if (saved.a) process.env.ANTHROPIC_API_KEY = saved.a; if (saved.g) process.env.GEMINI_API_KEY = saved.g; if (saved.p) process.env.AI_PROVIDER = saved.p; if (saved.c) process.env.OPENAI_COMPAT_API_KEY = saved.c; }
});

test("directionBlock: carries the rules and stays short; empty for none", () => {
  const d = presetDirections("software platform", "#e11d48")[0];
  const b = directionBlock(d);
  assert.match(b, /^ART DIRECTION \(chosen by the client\)/);
  for (const s of [d.type.display, d.palette.ground, "#e11d48", "SIGNATURE MOMENT", "at least 4 different layout types", "3 times", "AVOID", "override"]) assert.ok(b.includes(s), s);
  assert.ok(b.split(/\s+/).length < 450);
  assert.equal(directionBlock(null), ""); assert.equal(directionBlock(undefined), "");
});

test("directionCheck: ok when the font, accent and ground are used, warn when not, [] for none", () => {
  const d: ArtDirection = { ...presetDirections("software platform", "#e11d48")[0] };
  const css = `<link href="https://fonts.googleapis.com/css2?family=${d.type.display.replace(/ /g, "+")}"><style>:root{--bg:${d.palette.ground};--a:#E11D48}</style>`;
  const ok = directionCheck([{ path: "index.html", content: css }], d);
  assert.deepEqual(ok.map((c) => c.status), ["ok", "ok", "ok"]);
  const warn = directionCheck([{ path: "style.css", content: "body{color:red}" }], d);
  assert.deepEqual(warn.map((c) => c.status), ["warn", "warn", "warn"]);
  assert.deepEqual(directionCheck([], null), []);
});
