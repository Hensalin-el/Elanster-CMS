/* Pure geometry for resizing an icon or vector with its 8 handles in the draft editor.
   Kept free of the page and of imports on purpose: DraftPreview.tsx copies this function's source into the script that runs inside
   the preview frame (`resizeBox.toString()`), and backend/tests/vectorgeometry.test.ts tests it on its own. */

export type Box = { x: number; y: number; w: number; h: number };
export type Handle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/** The box after dragging `handle` by (dx, dy). Corners keep the shape; an edge stretches one side only, unless `keep` (Shift) is on.
    The side opposite the handle stays where it is; an edge dragged with `keep` grows around the middle of the other axis. Never smaller than `min`. */
export function resizeBox(b: Box, handle: Handle, dx: number, dy: number, keep: boolean, min: number): Box {
  const fx = handle.indexOf("e") >= 0 ? 1 : handle.indexOf("w") >= 0 ? -1 : 0;
  const fy = handle.indexOf("s") >= 0 ? 1 : handle.indexOf("n") >= 0 ? -1 : 0;
  let w = b.w + fx * dx, h = b.h + fy * dy;
  if ((fx && fy) || keep) {
    // one scale for both sides: a corner follows whichever side was pulled further, an edge follows its own side
    let s = fx && fy ? (Math.abs(w / b.w - 1) > Math.abs(h / b.h - 1) ? w / b.w : h / b.h) : fx ? w / b.w : h / b.h;
    s = Math.max(s, min / b.w, min / b.h);
    w = b.w * s; h = b.h * s;
  } else { w = Math.max(min, w); h = Math.max(min, h); }
  w = Math.round(w); h = Math.round(h);
  const x = fx < 0 ? b.x + b.w - w : fx > 0 ? b.x : b.x - Math.round((w - b.w) / 2);
  const y = fy < 0 ? b.y + b.h - h : fy > 0 ? b.y : b.y - Math.round((h - b.h) / 2);
  return { x, y, w, h };
}
