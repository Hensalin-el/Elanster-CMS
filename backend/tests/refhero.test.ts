import { test } from "node:test";
import assert from "node:assert/strict";
import { heroMoves, heroTimelineLines, HERO_TRACK, type HeroTrack } from "../src/lib/refhero";

/** A fake recording: element 0 slides 230px in from the left over 650 ms starting at 1000 ms, element 1 rises 60px from below at 1300 ms, element 2 never moves. */
function fake(): HeroTrack {
  const rows: HeroTrack["rows"] = [];
  const ease = (p: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  for (let t = 0; t <= 4500; t += 20) {
    const a = ease((t - 1000) / 650), b = ease((t - 1300) / 650);
    rows.push([t, [100 - 230 * (1 - a), 200, 1, 300], [100, 400 + 60 * (1 - b), 1, 300], [100, 600, 1, 300]]);
  }
  return { els: ["p.tag", "h1.title", "div.still"], rows };
}

test("the opening sequence: side, distance, start order and duration are recovered from the frames", () => {
  const m = heroMoves(fake());
  assert.equal(m.length, 2, "the element that never moves is left out");
  const [first, second] = m;
  assert.equal(first.target, "p.tag"); assert.equal(first.from, "left"); assert.equal(first.distance, 230); assert.equal(first.fade, false);
  assert.equal(second.from, "below"); assert.equal(second.distance, 60);
  assert.ok(second.startMs - first.startMs >= 250 && second.startMs - first.startMs <= 350, `stagger ~300 ms, got ${second.startMs - first.startMs}`);
  assert.ok(first.durationMs >= 450 && first.durationMs <= 800);
});

test("the sentences carry the numbers and no words of the reference", () => {
  const lines = heroTimelineLines(heroMoves(fake()));
  assert.match(lines[0], /MEASURED OPENING SEQUENCE/);
  assert.match(lines.join("\n"), /travels 230px in from the left, no fade/);
  assert.match(lines.join("\n"), /travels 60px in from the bottom/);
  assert.deepEqual(heroTimelineLines([]), []);
});

test("an empty or short recording gives nothing, and the injected script is plain ES5 without innerHTML", () => {
  assert.deepEqual(heroMoves(null), []);
  assert.deepEqual(heroMoves({ els: ["a"], rows: [[0, [0, 0, 1, 10]]] }), []);
  assert.ok(!/innerHTML|eval\(|=>|\blet\b|\bconst\b/.test(HERO_TRACK));
});
