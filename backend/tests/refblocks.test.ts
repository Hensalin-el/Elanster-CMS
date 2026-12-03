import { test } from "node:test";
import assert from "node:assert/strict";

test("a page with clearly more sections than the reference is flagged", async () => {
  const { compareBlocks } = await import("../src/lib/refblocks");
  const b = (y: number) => ({ y, h: 800, bg: "#fff", dark: false, headings: 1, buttons: 0, images: 1, svgs: 0, canvases: 0, videos: 0, cols: 1, sticky: false });
  const ref = { blocks: Array.from({ length: 10 }, (_, i) => b(i * 800)), pageH: 8000 }, mine = { blocks: Array.from({ length: 13 }, (_, i) => b(i * 800)), pageH: 10400 };
  assert.ok(compareBlocks(ref as never, mine as never).some((g) => g.id === "compare-section-count-extra"));
});
