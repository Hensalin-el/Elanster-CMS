import type { DraftFile } from "@/db/schema";
import { addKitModules } from "./motionkit";

/* MORE OF THE PAGE RESPONDS TO SCROLL. A model writes motion on the headline and the cards and forgets the rest, so a rebuilt page often moves a
   tenth of what its reference moves (39 moving elements against 279). These are the plain content blocks that never need to stand still: they
   get the kit's own reveal, unless they (or the block around them) already move. No AI is used and no wording is touched. */

const BLOCK = /<(p|div|figure|details|article|blockquote)(\s[^>]*?)?\sclass="([^"]*)"([^>]*)>/gi;
// class words of blocks that make sense to fade or rise in; cards inside a data-stagger list are left to the list
const DRIFT = /<(div|figure|article|aside)(?=[\s>])[^>]*?\sclass="([^"]*)"[^>]*>/gi;
const DRIFTY = /(^|\s)(ui-window|ui-phone|mini|jpic|hero-panel)(\s|$)/;
const FACTORS = ["0.06", "-0.04", "0.08"];
const WORTHY = /(^|\s)(lead|cta-card|plan-note|frow|quote|sec-head|jcard|plan|callout|stat|logo-row|checks)(\s|$)/;

/** Where the data-stagger containers open and close (a simple depth walk), as a test for "is this position inside one". Those children move already. */
function staggerRanges(content: string): (i: number) => boolean {
  const skip: [number, number][] = [];
  const re = /<(div|ul|ol|section)(s[^>]*)?sdata-stagger[^>]*>/gi;
  for (let m; (m = re.exec(content)); ) {
    const tag = m[1].toLowerCase(); let depth = 1; const tagRe = new RegExp("<(/?)" + tag + "(?=[\s>])", "gi"); tagRe.lastIndex = m.index + m[0].length;
    for (let t; (t = tagRe.exec(content)); ) { depth += t[1] ? -1 : 1; if (!depth) { skip.push([m.index, t.index]); break; } }
  }
  return (i) => skip.some(([x, y]) => i > x && i < y);
}

export function boostScroll(files: DraftFile[]): { files: DraftFile[]; added: number } {
  let added = 0;
  const out = files.map((f) => {
    if (f.b64 || !/\.html?$/i.test(f.path)) return f;
    let content = f.content;
    const inStagger = staggerRanges(content);
    const next = content.replace(BLOCK, (m, _tag: string, _a: string, cls: string, _b: string, offset: number) => {
      if (/data-(reveal|stagger|draw|words|marquee|carousel)/.test(m) || !WORTHY.test(cls) || inStagger(offset)) return m;
      added++;
      return m.replace(/>$/, ' data-reveal="' + (/sec-head|lead/.test(cls) ? "rise" : "fade") + '">');
    });
    // a big picture fades in (never the first one on the page, which is the opening screen)
    let seen = 0;
    const inStagger2 = staggerRanges(next);
    const withImgs = next.replace(/<img\b[^>]*>/gi, (m, offset: number) => { if (++seen === 1 || /data-reveal|data-parallax|data-mask/.test(m) || inStagger2(offset)) return m; added++; return m.replace(/\s*\/?>$/, ' data-reveal="fade">'); });
    // mock-ups, cards and pictures also glide against the page (scroll-linked depth); neighbours at different speeds and directions
    let k = 0;
    content = withImgs.replace(DRIFT, (m, _t: string, cls: string) => { if (/data-drift|data-parallax/.test(m) || !DRIFTY.test(cls)) return m; added++; return m.replace(/>$/, ' data-drift="' + FACTORS[k++ % FACTORS.length] + '">'); });
    return content === f.content ? f : { ...f, content };
  });
  return { files: added ? addKitModules(out, ["reveal", "drift"]) : out, added };
}
