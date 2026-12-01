/* A new section speaks for THIS website: its placeholder facts ([Name], [phone number], [email address], [street, city], [year]) are filled
   from the client's brief, or else from what the site already shows (its logo text, tel: and mailto: links, its address), and its buttons
   point to the site's real pages (a "Get in touch" button goes to the contact page) instead of "#". Only facts the site already has are used;
   a placeholder with no known fact stays in [brackets] so the person sees what to write. Nothing is invented. */
import type { DraftFile } from "@/db/schema";

export type SiteFacts = { name: string; phone: string; phoneLink?: string; email: string; address: string; pages: { href: string; label: string }[] };
type Brief = { name?: string; phone?: string; email?: string; address?: string } | undefined;

const strip = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function siteFacts(files: DraftFile[], page: string, brief?: Brief): SiteFacts {
  const pages = files.filter((f) => /\.html?$/i.test(f.path) && !f.b64);
  const cur = pages.find((f) => f.path === page)?.content ?? pages[0]?.content ?? "";
  const all = pages.map((f) => f.content).join("\n");
  const header = /<header\b[\s\S]*?<\/header>/i.exec(cur)?.[0] ?? /<nav\b[\s\S]*?<\/nav>/i.exec(cur)?.[0] ?? "";
  const logo = strip(/<a\b[^>]*class=["'][^"']*(?:logo|brand)[^"']*["'][^>]*>([\s\S]*?)<\/a>/i.exec(header)?.[1] ?? "");
  const title = strip(/<title>([^<]*)<\/title>/i.exec(cur)?.[1] ?? "").split(/\s[|–—-]\s/).pop() ?? "";
  const tel = /href=["']tel:([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i.exec(all);
  const mail = /href=["']mailto:([^"'?]+)/i.exec(all)?.[1] ?? "";
  const addr = strip(/<address\b[^>]*>([\s\S]*?)<\/address>/i.exec(all)?.[1] ?? "").replace(/\s*(?:\+?\d[\d\s().-]{6,}|\S+@\S+).*$/, "");
  const navLinks = [...header.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*\.html?(?:#[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1], label: strip(m[2]) })).filter((l) => l.label);
  return {
    name: (brief?.name || logo || title).slice(0, 80),
    phone: (brief?.phone || (tel ? strip(tel[2]) || tel[1] : "")).slice(0, 40),
    phoneLink: brief?.phone ? undefined : tel?.[1].trim(),
    email: (brief?.email || mail).slice(0, 120),
    address: (brief?.address || addr).slice(0, 160),
    pages: [...new Map(navLinks.map((l) => [l.href, l])).values()],
  };
}

/** Which of the site's pages a button or link with these words should open. */
const ROUTES: [RegExp, RegExp][] = [
  [/contact|touch|hello|enquir|call us|message us|book|visit|plan|directions|find us/i, /contact|visit|location|find/i],
  [/event|what.?s on|calendar|coming up|sign.?up/i, /event|calendar/i],
  [/talk|sermon|listen|watch|message|podcast/i, /sermon|talk|media|watch|message/i],
  [/news|update|blog|stor(y|ies)|read the/i, /news|blog|stor/i],
  [/servic|group|ministr|involved|join|serve|path|start here|program/i, /servic|ministr|group|program|involved|connect|next/i],
  [/give|donat/i, /give|donat/i],
  [/about|who we are|our story|read more|meet/i, /about|story|who/i],
  [/pric|plan|package/i, /pric|plan/i],
];
export function routeFor(label: string, pages: SiteFacts["pages"]): string | null {
  for (const [want, page] of ROUTES) if (want.test(label)) { const p = pages.find((x) => page.test(x.href) || page.test(x.label)); if (p) return p.href; }
  return null;
}

export function fillContent(html: string, f: SiteFacts): string {
  const put = (s: string, k: string, v: string) => (v ? s.split(k).join(esc(v)) : s);
  let out = html;
  out = put(out, "[Name]", f.name); out = put(out, "[phone number]", f.phone); out = put(out, "[email address]", f.email);
  out = put(out, "[street, city]", f.address); out = out.split("[year]").join(String(new Date().getFullYear()));
  // the contact links follow the filled-in facts
  if (f.phone) out = out.replace(/href=["']tel:[^"']*["']/gi, `href="tel:${esc(f.phoneLink || f.phone.replace(/[^\d+]/g, ""))}"`);
  if (f.email) out = out.replace(/href=["']mailto:(?:\[[^\]]*\]|)["']/gi, `href="mailto:${esc(f.email)}"`);
  // a form added from the library sends to the site's own email address (it had an empty mailto: and went nowhere)
  if (f.email) out = out.replace(/action=["']mailto:(?:\[[^\]]*\]|)["']/gi, `action="mailto:${esc(f.email)}"`);
  // buttons and links that point nowhere go to the matching page of this site
  out = out.replace(/<a\b([^>]*?)\shref=["']#["']([^>]*)>([\s\S]*?)<\/a>/gi, (all, a: string, b: string, inner: string) => {
    const to = routeFor(strip(inner), f.pages); return to ? `<a${a} href="${esc(to)}"${b}>${inner}</a>` : all;
  });
  return out;
}
