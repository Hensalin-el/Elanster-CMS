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

/* DRAWN PICTURES FOR EMPTY FRAMES. A site with no photographs (a software product, for example) used to get grey empty boxes in every added section,
   and an empty box cannot be selected or replaced. Each empty frame now gets a small drawn picture in the site's own accent colour (a product window,
   a chart, rows, rings). It is a real file (images/art-N.svg), so it is picked in the preview and replaced like any other picture. Nothing is invented:
   the drawings show no words, numbers or names. */
const hex6 = /^#[0-9a-f]{6}$/i;
export function siteAccent(files: DraftFile[]): string {
  for (const f of files) { if (!/\.css$/i.test(f.path) || f.b64) continue; const m = f.content.match(/--(?:primary|accent|brand)[\w-]*\s*:\s*(#[0-9a-f]{6})\b/i); if (m && hex6.test(m[1])) return m[1]; }
  return "#2563eb";
}
export function artSvg(n: number, accent: string): string {
  const a = accent, t = (o: string) => `<stop offset="0" stop-color="${a}" stop-opacity="${o}"/>`;
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">${t(".22")}<stop offset="1" stop-color="${a}" stop-opacity=".06"/></linearGradient></defs><rect width="800" height="600" fill="#f4f5f8"/><rect width="800" height="600" fill="url(#g)"/>`;
  const win = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#fff"/><circle cx="${x + 24}" cy="${y + 22}" r="5" fill="#d5d9e2"/><circle cx="${x + 42}" cy="${y + 22}" r="5" fill="#d5d9e2"/><circle cx="${x + 60}" cy="${y + 22}" r="5" fill="#d5d9e2"/>`;
  const k = n % 4;
  if (k === 0) return head + win(110, 110, 580, 380) + `<rect x="130" y="150" width="110" height="320" rx="10" fill="#eef0f5"/><rect x="260" y="150" width="130" height="70" rx="10" fill="${a}" opacity=".16"/><rect x="405" y="150" width="130" height="70" rx="10" fill="#eef0f5"/><rect x="550" y="150" width="120" height="70" rx="10" fill="#eef0f5"/><path d="M260 420 L330 360 L400 385 L470 300 L540 330 L670 250" fill="none" stroke="${a}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="260" y="245" width="410" height="14" rx="7" fill="#eef0f5"/></svg>`;
  if (k === 1) return head + win(150, 120, 500, 360) + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${195 + i * 70}" y="${400 - [90, 150, 120, 210, 170, 240][i]}" width="42" height="${[90, 150, 120, 210, 170, 240][i]}" rx="8" fill="${a}" opacity="${i === 5 ? 1 : 0.35}"/>`).join("") + `<rect x="195" y="410" width="410" height="4" rx="2" fill="#e3e6ee"/></svg>`;
  if (k === 2) return head + win(130, 110, 540, 380) + [0, 1, 2, 3].map((i) => `<rect x="165" y="${160 + i * 74}" width="470" height="56" rx="12" fill="#f3f4f8"/><circle cx="200" cy="${188 + i * 74}" r="14" fill="${a}" opacity="${0.9 - i * 0.18}"/><rect x="232" y="${176 + i * 74}" width="${230 - i * 30}" height="10" rx="5" fill="#d5d9e2"/><rect x="232" y="${194 + i * 74}" width="${150 - i * 10}" height="8" rx="4" fill="#e4e7ee"/><rect x="560" y="${178 + i * 74}" width="52" height="20" rx="10" fill="${a}" opacity=".25"/>`).join("") + `</svg>`;
  return head + `<circle cx="400" cy="300" r="210" fill="none" stroke="${a}" stroke-opacity=".18" stroke-width="2"/><circle cx="400" cy="300" r="150" fill="none" stroke="${a}" stroke-opacity=".3" stroke-width="2"/><circle cx="400" cy="300" r="90" fill="${a}" fill-opacity=".85"/><circle cx="560" cy="170" r="22" fill="${a}" fill-opacity=".45"/><circle cx="230" cy="440" r="16" fill="${a}" fill-opacity=".35"/></svg>`;
}

/** Gives every empty picture frame (a `<div role="img">` with no picture and nothing inside) a drawn picture. `save` stores one drawing and returns the address to use. */
export function artFrames(html: string, accent: string, save: (svg: string, n: number) => string): string {
  let n = 0;
  return html.replace(/<div role="img" aria-label="([^"]*)" style="([^"]*)"([^>]*)><\/div>/g, (m, label: string, style: string, rest: string) => {
    if (/url\(/i.test(style)) return m;
    const url = save(artSvg(n, accent), n); n++;
    return `<div role="img" aria-label="${label.replace(/^Placeholder\s*/i, "") || "Picture"} (replace with a description)" style="${style};background:url('${url}') center/cover no-repeat"${rest}></div>`;
  });
}
