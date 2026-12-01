import type { DraftFile } from "@/db/schema";

/* ONE PICTURE, ONE PLACE. A website where the same photo appears on the home page, the menu page and again in the footer band looks
   cheap and machine-made. After the pages are assembled, every <img> whose picture was already shown earlier on the site (home page
   first, then the menu order) is given a picture that no page uses yet. Logos, icons and favicons may repeat (they are meant to). When
   the site has no unused picture left, the repeat stays and is reported, so the check and the person can see it. Code only, no AI. */

const PHOTO = /\.(jpe?g|png|webp|avif)$/i;
const isBrandMark = (p: string) => /(^|\/)(logo|icon|favicon|brand|mark)[\w.-]*$/i.test(p) || /logo|favicon/i.test(p);
const srcRe = /(<img\b[^>]*?\ssrc\s*=\s*)(["'])([^"']+)\2/gi;

export function pictureUses(files: DraftFile[]): Map<string, string[]> {
  const uses = new Map<string, string[]>();
  for (const f of files) {
    if (f.b64 || !/\.html?$/i.test(f.path)) continue;
    for (const m of f.content.matchAll(srcRe)) { const p = m[3].replace(/^\.?\//, ""); if (!PHOTO.test(p) || isBrandMark(p)) continue; uses.set(p, [...(uses.get(p) ?? []), f.path]); }
  }
  return uses;
}

export function uniquePictures(files: DraftFile[], order: string[] = []): { files: DraftFile[]; swapped: number; repeatsLeft: number } {
  const pages = files.filter((f) => !f.b64 && /\.html?$/i.test(f.path));
  const rank = (p: string) => { const i = order.indexOf(p); return i < 0 ? (p === "index.html" ? -1 : 999) : i; };
  pages.sort((a, b) => rank(a.path) - rank(b.path));
  const everything = files.filter((f) => !f.b64 && /\.(html?|css)$/i.test(f.path)).map((f) => f.content).join("\n");
  const pool = files.filter((f) => f.b64 && PHOTO.test(f.path) && !isBrandMark(f.path) && !everything.includes(f.path)).map((f) => f.path);
  const seen = new Set<string>(); let swapped = 0, repeatsLeft = 0;
  const out = new Map<string, string>();
  for (const f of pages) {
    const html = f.content.replace(srcRe, (whole, pre: string, q: string, src: string) => {
      const p = src.replace(/^\.?\//, "");
      if (!PHOTO.test(p) || isBrandMark(p)) return whole;
      if (!seen.has(p)) { seen.add(p); return whole; }
      const fresh = pool.shift();
      if (!fresh) { repeatsLeft++; return whole; }
      seen.add(fresh); swapped++;
      return `${pre}${q}${src.startsWith("./") ? "./" : ""}${fresh}${q}`;
    });
    if (html !== f.content) out.set(f.path, html);
  }
  return { files: out.size ? files.map((f) => (out.has(f.path) ? { ...f, content: out.get(f.path)! } : f)) : files, swapped, repeatsLeft };
}
