import type { DraftFile } from "@/db/schema";

/* CONTINUOUS SIDE LINES. A framed look (a thin line on the left and right edge of the content column, running the whole page) breaks when the lines are drawn as
   a border on each section's inner box: every section's padding leaves a gap, and the lines start halfway down the hero and stop at the footer. This repair, by
   code, moves such a border off the wrapper (.wrap / .container) and draws it ONCE on the page: a full-height line pair centred on the page with the same width,
   colour and style, on top of every section, the header and the footer. No AI, safe to run twice. */

const MARK = "/* rails:continuous */";
const RULE = /(^|\})\s*((?:[^{}]*,\s*)?(?:\.wrap|\.container|\.wrapper)(?:\s*,[^{}]*)?)\s*\{([^{}]*)\}/g;

export function repairRails(files: DraftFile[]): { files: DraftFile[]; fixed: boolean } {
  const i = files.findIndex((f) => !f.b64 && f.path === "css/style.css");
  if (i < 0 || files[i].content.includes(MARK)) return { files, fixed: false };
  let css = files[i].content; let border = ""; let max = "";
  css = css.replace(RULE, (whole, pre: string, sel: string, body: string) => {
    const m = body.match(/(?:^|;)\s*border-inline\s*:\s*([^;}]+)/i); if (!m) return whole;
    if (!/^\s*(?:\.wrap|\.container|\.wrapper)\s*$/.test(sel)) return whole;   // only the plain wrapper rule
    border = m[1].trim(); const mw = body.match(/max-width\s*:\s*([^;}]+)/i); if (mw) max = mw[1].trim();
    return `${pre}${sel}{${body.replace(/(^|;)\s*border-inline\s*:\s*[^;}]+;?/i, "$1")}}`;
  });
  if (!border) return { files, fixed: false };
  css += `\n${MARK}\nbody{position:relative}\nbody::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:min(${max || "1312px"},100%);transform:translateX(-50%);border-inline:${border};pointer-events:none;z-index:60}\n@media (max-width:700px){body::before{display:none}}\n`;
  const out = files.slice(); out[i] = { ...files[i], content: css };
  return { files: out, fixed: true };
}
