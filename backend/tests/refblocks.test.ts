import { test } from "node:test";
import assert from "node:assert/strict";

test("a page with clearly more sections than the reference is flagged", async () => {
  const { compareBlocks } = await import("../src/lib/refblocks");
  const b = (y: number) => ({ y, h: 800, bg: "#fff", dark: false, headings: 1, buttons: 0, images: 1, svgs: 0, canvases: 0, videos: 0, cols: 1, sticky: false });
  const ref = { blocks: Array.from({ length: 10 }, (_, i) => b(i * 800)), pageH: 8000 }, mine = { blocks: Array.from({ length: 13 }, (_, i) => b(i * 800)), pageH: 10400 };
  assert.ok(compareBlocks(ref as never, mine as never).some((g) => g.id === "compare-section-count-extra"));
});

test("sections are paired in order even when the built page is much shorter than the reference", async () => {
  const { alignBlocks } = await import("../src/lib/refblocks");
  const mk = (dark: boolean, cols: number, h: number, imgs = 1) => ({ y: 0, h, bg: "#000", dark, headings: 1, buttons: 0, images: imgs, svgs: 0, canvases: 0, videos: 0, cols, sticky: 0 });
  const ref = [mk(true, 5, 900), mk(false, 1, 920, 12), mk(true, 1, 900, 0), mk(false, 2, 987, 24), mk(false, 1, 900, 31), mk(true, 2, 247)];
  const mine = [mk(true, 1, 1150), mk(false, 1, 807, 5), mk(true, 3, 828, 1), mk(false, 1, 890, 2), mk(false, 3, 898, 2), mk(true, 1, 250, 0)];
  assert.deepEqual(alignBlocks(ref as never, mine as never), [0, 1, 2, 3, 4, 5]);
});
