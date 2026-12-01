import type { DraftFile } from "@/db/schema";

/* A new website should tell search engines what it has. When the files going live have no sitemap.xml or robots.txt, they are made
   here from the live HTML pages. A sitemap may only hold full addresses (https://site.com/about.html), so without the website's
   address there is no sitemap, and the note says why. Git publishing later adds the CMS articles between its own two comments
   (gitpublish.ts), which needs the closing </urlset> this file ends with. */

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
/** index.html → "", blog/index.html → "blog/", about.html → "about.html". */
const urlPath = (p: string) => p.replace(/(^|\/)index\.html?$/i, "$1");

/** The pages a visitor should find: every live HTML page except the error page and pages that ask not to be indexed. */
export function indexablePages(files: DraftFile[]): string[] {
  return files.filter((f) => !f.b64 && /\.html?$/i.test(f.path) && !/(^|\/)(404|500)\.html?$/i.test(f.path)
    && !/<meta\b[^>]*name\s*=\s*["']robots["'][^>]*content\s*=\s*["'][^"']*noindex/i.test(f.content)
    && !/<meta\b[^>]*content\s*=\s*["'][^"']*noindex[^"']*["'][^>]*name\s*=\s*["']robots["']/i.test(f.content))
    .map((f) => f.path).sort((a, b) => (urlPath(a) === "" ? -1 : urlPath(b) === "" ? 1 : a.localeCompare(b)));
}

/** Adds sitemap.xml and robots.txt when they are missing. `domain` is the normalised address (https://site.com) or "". Existing files are never replaced. */
export function withSeoFiles(files: DraftFile[], domain: string): { files: DraftFile[]; notes: string[] } {
  const notes: string[] = []; const have = new Set(files.map((f) => f.path)); const add: DraftFile[] = [];
  const base = /^https?:\/\/[^/\s]+/i.test(domain) ? domain.replace(/\/+$/, "") : "";
  if (!have.has("sitemap.xml")) {
    if (base) {
      const urls = indexablePages(files).map((p) => `  <url><loc>${xmlEsc(`${base}/${urlPath(p)}`)}</loc></url>`).join("\n");
      add.push({ path: "sitemap.xml", content: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      notes.push("Added sitemap.xml listing every page.");
    } else notes.push("No sitemap.xml was added: a sitemap needs the website's full address, and none was given. Add the domain and publish again to get one.");
  }
  if (!have.has("robots.txt")) {
    add.push({ path: "robots.txt", content: `User-agent: *\nAllow: /\n${base && (have.has("sitemap.xml") || add.some((f) => f.path === "sitemap.xml")) ? `\nSitemap: ${base}/sitemap.xml\n` : ""}` });
    notes.push("Added robots.txt so search engines may read every page.");
  }
  return { files: add.length ? [...files, ...add] : files, notes };
}
