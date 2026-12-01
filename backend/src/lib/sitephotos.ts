/* The site's own photographs, so an added section (and its preview in the picker) shows this website's pictures instead of empty grey frames,
   the way Wix fills a new section with the site's look. Only pictures already on the site are used: nothing is fetched, invented or generated here.
   Logos, icons and tiny images are skipped. The person replaces any of them afterwards like any other picture. */
import type { DraftFile } from "@/db/schema";

const IMG = /\.(jpe?g|png|webp|avif)(\?|#|$)/i;
const SKIP = /logo|icon|favicon|sprite|avatar|badge|\.svg/i;

/** Picture addresses used by the site, best first: the page's own pictures, then the rest of the site. `absoluteOnly` keeps only full https addresses
    (a preview frame cannot resolve the site's relative paths). Relative paths are rewritten to be relative to `page`. */
export function sitePhotos(files: DraftFile[], page: string, absoluteOnly = false): string[] {
  const pages = files.filter((f) => /\.html?$/i.test(f.path) && !f.b64);
  const order = [...pages.filter((f) => f.path === page), ...pages.filter((f) => f.path !== page)];
  const depth = page.split("/").length - 1; const up = "../".repeat(depth);
  const out: string[] = [];
  for (const f of order) {
    const fdir = f.path.includes("/") ? f.path.slice(0, f.path.lastIndexOf("/") + 1) : "";
    const found = [...f.content.matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)["']/gi), ...f.content.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].map((m) => m[1].trim());
    for (const src of found) {
      if (SKIP.test(src) || !IMG.test(src) || /^data:/i.test(src)) continue;
      if (/^https:\/\//i.test(src)) { out.push(src); continue; }
      if (absoluteOnly || /^([a-z]+:|\/\/|\/)/i.test(src)) continue;
      out.push(up + normalise(fdir + src));
    }
  }
  // Photographs first: a PNG is often a graphic, a screenshot or an infographic with words in it, which looks wrong as a section's photo.
  const uniq = [...new Set(out)]; const png = (s: string) => /\.png(\?|#|$)/i.test(s);
  return [...uniq.filter((s) => !png(s)), ...uniq.filter(png)].slice(0, 24);
}

function normalise(p: string): string { const o: string[] = []; for (const s of p.split("/")) { if (s === "." || !s) continue; if (s === "..") o.pop(); else o.push(s); } return o.join("/"); }

/** Puts the photos into a block's empty picture frames (`<div role="img" aria-label="Placeholder ...">`), in turn. Frames stay frames with a
    background picture, so the layout, the aspect ratio and the label do not change. With no photos the block is returned unchanged. */
export function fillPhotos(html: string, photos: string[]): string {
  if (!photos.length) return html; let i = 0;
  return html.replace(/<div role="img" aria-label="Placeholder ([^"]*)" style="([^"]*)"/g, (_m, label: string, style: string) => {
    const url = photos[i++ % photos.length].replace(/["'()\\\s<>]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
    return `<div role="img" aria-label="${label === "portrait" ? "Portrait" : "Picture"} (replace with a description)" style="${style};background:url('${url}') center/cover no-repeat"`;
  });
}
