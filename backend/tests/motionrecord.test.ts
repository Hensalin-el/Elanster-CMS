import { test } from "node:test";
import assert from "node:assert/strict";
import { timelineFrom, timelineText, compareTimelines, RECORD_SAMPLER, SECTIONS_PROBE, type Rec, type Step } from "../src/lib/motionrecord";

const rec = (k: string, top: number, h: number, o: Partial<{ op: number; x: number; y: number; col: string; num: number }> = {}): Rec => [k, top, h, o.op ?? 1, o.x ?? 0, o.y ?? 0, 1, o.col ?? "c", o.num ?? -1];

/** a page 4000px tall, section 2 (900..2700) holds a 600px drawing pinned while 4 layers light up one after another */
function layerPage(): Step[] {
  const steps: Step[] = [];
  for (let y = 0; y <= 3100; y += 150) {
    const rows: Rec[] = [];
    const pinTop = y < 1000 ? 1000 - y + 100 : y < 2200 ? 100 : 2200 - y + 100;   // sticky between 1000 and 2200
    rows.push(rec("art", pinTop, 600));
    for (let n = 1; n <= 4; n++) rows.push(rec("layer" + n, pinTop + n * 100, 40, { col: y >= 1000 + (n - 1) * 300 && y < 1000 + n * 300 ? "blue" : "white" }));
    rows.push(rec("text", 1200 - y, 80)); rows.push(rec("header", 0, 80, { col: y > 300 ? "dark" : "light" }));
    steps.push({ y, a: rows, b: rows });
  }
  return steps;
}

test("a pinned drawing whose highlight follows the scroll is recorded in its own section, the header is ignored", () => {
  const t = timelineFrom(layerPage(), [], [[0, 900], [900, 1800], [2700, 1300]], 4000);
  const s = t.sections[1];
  assert.ok(s.pinned >= 1000, `pinned ${s.pinned}`); assert.equal(s.pinnedH, 600);
  assert.ok(s.switchAt >= 3, `switches at ${s.switchAt}`);
  assert.equal(t.sections[0].switchAt, 0, "the header changing colour is not a highlight");
  assert.match(timelineText(t), /section 2 .*stays pinned.*highlight that follows the scroll/);
});

test("a still pinned picture against a reference layer stack is a high gap that names data-layerstack; the same motion closes it", () => {
  const ref = timelineFrom(layerPage(), [], [[0, 900], [900, 1800], [2700, 1300]], 4000);
  const still = layerPage().map((s) => ({ ...s, a: s.a.map((r) => [...r.slice(0, 7), "same", -1] as Rec), b: s.b.map((r) => [...r.slice(0, 7), "same", -1] as Rec) }));
  const mine = timelineFrom(still, [], [[0, 900], [900, 1800], [2700, 1300]], 4000);
  const g = compareTimelines(ref, mine); const ls = g.find((x) => x.id.endsWith("layerstack"));
  assert.ok(ls && ls.severity === "high" && /data-layerstack/.test(ls.fix) && /nothing changes/.test(ls.mine));
  assert.deepEqual(compareTimelines(ref, ref), []);
});

test("scroll-tied motion, time-driven motion, loops and counters are told apart", () => {
  const steps: Step[] = []; for (let y = 0; y <= 1500; y += 150) {
    const sc = rec("para", 400, 300, { y: -y * 0.1 });                                       // moves with the scroll, still within a step
    const ent = rec("fade", 400, 60, { op: Math.min(1, y / 300) }), entB = rec("fade", 400, 60, { op: Math.min(1, y / 300 + 0.3) });   // still moving between the two samples: a timed entrance
    steps.push({ y, a: [sc, ent, rec("num", 300, 40, { num: y })], b: [sc, entB, rec("num", 300, 40, { num: y })] });
  }
  const rests = [{ y: 0, samples: [[rec("loop", 200, 60, { x: 0 })], [rec("loop", 200, 60, { x: 20 })], [rec("loop", 200, 60, { x: 40 })]] }];
  const t = timelineFrom(steps, rests, [[0, 2400]], 2400);
  assert.equal(t.sections[0].scrub, 1, "only the scroll-tied element is scrub"); assert.equal(t.sections[0].loops, 1); assert.equal(t.sections[0].counters, 1);
});

test("a fixed full-page layer is not a pinned section element, and nothing active gives no text", () => {
  const steps: Step[] = []; for (let y = 0; y <= 6000; y += 150) steps.push({ y, a: [rec("bg", 0, 900)], b: [rec("bg", 0, 900)] });
  const t = timelineFrom(steps, [], [], 6900); assert.ok(t.sections.every((s) => s.pinned === 0)); assert.equal(timelineText(t), "");
});

test("the in-page probes are plain ES5 that never write the page's text", () => {
  for (const p of [RECORD_SAMPLER, SECTIONS_PROBE]) assert.ok(!/innerHTML|eval\(|=>|\blet\b|\bconst\b|textContent\s*=/.test(p));
});
