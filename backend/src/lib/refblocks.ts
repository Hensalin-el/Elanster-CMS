import type { Scan } from "./refscan";

/* SECTION-BY-SECTION COMPARE. Each section of the reference (its blocks, measured in a real browser) is paired with the section of the built page in order (the best alignment of the two lists), and the two are compared on what makes a layout: a pinned (sticky) part, the number of columns,
   whether it has a picture, drawing or canvas, whether it is dark or light, how many headings it has and how tall it is. Every difference is a gap with the plain
   instruction to close it. Structure only: never the reference's words, files or pictures. */

export type BlockGap = { id: string; severity: "high" | "medium" | "low"; what: string; ref: string; mine: string; fix: string; at: number };
type B = Scan["blocks"][number];
const visual = (b: B) => b.images + b.svgs + b.canvases + b.videos;

/** How alike two sections are on what makes a layout (ground, columns, pictures, pinned, height); higher is more alike. */
const alike = (r: B, m: B) => (r.dark === m.dark ? 3 : -2) + ((r.cols >= 2) === (m.cols >= 2) ? 1 : -0.5) + ((visual(r) > 0) === (visual(m) > 0) ? 1 : -0.5) + ((r.sticky > 0) === (m.sticky > 0) ? 0.5 : 0) + (m.h / Math.max(1, r.h) > 0.6 && m.h / Math.max(1, r.h) < 1.7 ? 1 : 0);
/** Pair the sections IN ORDER (the best alignment of the two lists, like comparing two texts): a page much shorter or longer than the reference (long scroll zones, spacers)
    puts the same section at a different share of the page height, and pairing by position matched the wrong sections. Returns, for every reference section, the index of its partner or -1. */
export function alignBlocks(r: B[], m: B[]): number[] {
  const G = -1.5, n = r.length, k = m.length; const sc = Array.from({ length: n + 1 }, () => new Array<number>(k + 1).fill(0)); const bt = Array.from({ length: n + 1 }, () => new Array<number>(k + 1).fill(0));
  for (let i = 1; i <= n; i++) { sc[i][0] = i * G; bt[i][0] = 1; } for (let j = 1; j <= k; j++) { sc[0][j] = j * G; bt[0][j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) {
    const d = sc[i - 1][j - 1] + alike(r[i - 1], m[j - 1]), u = sc[i - 1][j] + G, l = sc[i][j - 1] + G;
    if (d >= u && d >= l) { sc[i][j] = d; bt[i][j] = 0; } else if (u >= l) { sc[i][j] = u; bt[i][j] = 1; } else { sc[i][j] = l; bt[i][j] = 2; }
  }
  const out = new Array<number>(n).fill(-1); let i = n, j = k;
  while (i > 0 || j > 0) { const t = bt[i][j]; if (i > 0 && j > 0 && t === 0) { out[i - 1] = j - 1; i--; j--; } else if (i > 0 && (j === 0 || t === 1)) i--; else j--; }
  return out;
}

export function compareBlocks(ref: Scan, mine: Scan): BlockGap[] {
  const out: BlockGap[] = [];
  if (!ref.blocks?.length || !mine.blocks?.length) return out;
  const pair = alignBlocks(ref.blocks, mine.blocks), rH = Math.max(1, ref.height);
  ref.blocks.forEach((rb, i) => {
    const centre = (rb.y + rb.h / 2) / rH;
    const best: B | null = pair[i] >= 0 ? mine.blocks[pair[i]] : null;
    if (!best) return;
    const n = i + 1; const where = `Section ${n} (${Math.round(centre * 100)}% down the page)`;
    const push = (key: string, severity: BlockGap["severity"], what: string, r: string, m: string, fix: string) => out.push({ id: `compare-section-${n}-${key}`, severity, what: `${where}: ${what}`, ref: r, mine: m, fix, at: n });
    if (rb.sticky > 0 && best.sticky === 0) push("sticky", "high", "a part stays pinned while the other part scrolls", "pinned", "not pinned", "Make one column position:sticky (top about 96px) so the picture or heading stays while the other column scrolls, as in the reference.");
    if (visual(rb) > 0 && visual(best) === 0) push("visual", "high", "has a picture, drawing or canvas", `${visual(rb)} picture/drawing(s)`, "none", "Put the section's picture or drawn illustration where the reference has it (use our own drawn art or the client's photo, never the reference's).");
    if (rb.dark !== best.dark) push("ground", "high", rb.dark ? "has a dark ground" : "has a light ground", rb.dark ? "dark" : "light", best.dark ? "dark" : "light", `Give this section a ${rb.dark ? "solid dark" : "light"} ground like the reference.`);
    if ((rb.cols >= 2) !== (best.cols >= 2)) push("columns", "medium", rb.cols >= 2 ? "is laid out in columns" : "is a single column", `${rb.cols} column(s)`, `${best.cols} column(s)`, rb.cols >= 2 ? "Lay the section out in the same number of columns as the reference." : "Stack the section in one column like the reference.");
    if (Math.abs(rb.headings - best.headings) >= 2) push("headings", "low", "has a different number of headings", `${rb.headings}`, `${best.headings}`, "Match the number of headings in this section.");
    const ratio = best.h / Math.max(1, rb.h);
    if (ratio < 0.6 || ratio > 1.7) push("height", "low", ratio < 0.6 ? "is much shorter" : "is much taller", `${rb.h}px`, `${best.h}px`, ratio < 0.6 ? "Give the section more room: larger picture, more padding, as tall as the reference." : "Tighten the section: less padding, smaller picture, closer to the reference's height.");
  });
  const total = mine.blocks.length / ref.blocks.length;
  if (total < 0.85) out.push({ id: "compare-section-count", severity: "high", what: "The page has fewer sections than the reference", ref: `${ref.blocks.length}`, mine: `${mine.blocks.length}`, fix: "Build every section of the reference; fill missing content with marked sample content.", at: 0 });
  if (total > 1.2 && mine.blocks.length - ref.blocks.length >= 2) out.push({ id: "compare-section-count-extra", severity: "medium", what: "The page has more sections than the reference", ref: `${ref.blocks.length}`, mine: `${mine.blocks.length}`, fix: "Merge or move the extra sections so the home page has the reference's sections in the reference's order: extra material belongs on the inner pages. Extra sections push every later section to a different place on the page.", at: 0 });
  return out;
}
