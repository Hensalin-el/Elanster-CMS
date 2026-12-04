// MORE TEMPLATES PER BUSINESS TYPE: searches the Webflow Marketplace's PUBLIC search page for each business type ("cleaning", "bakery", "tattoo"…),
// reads each new listing's public page (name, designer, price, picture, live preview) and keeps a template for a type only when its OWN name or
// description names that trade. New listings are added to data/webflow-refs.json; which template belongs to which type goes to data/type-picks.json.
// Robots.txt allows /templates/search and /templates/html. One request at a time with a pause; saves as it goes, so it can be run again to continue.
// Template files, images and code are never downloaded: only links and facts.
// Run: npm run refs:types [-- --type cleaning] [--dry]   (Webflow sends very large headers: the script needs --max-http-header-size=65536)
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BIZ_TYPES } from "../src/lib/biztypes";

const DATA = path.join(process.cwd(), "data");
const WF = path.join(DATA, "webflow-refs.json"), PICKS = path.join(DATA, "type-picks.json"), SEEN = path.join(DATA, "webflow-details.json");
const UA = "ElansterCMS-DesignResearch/1.0 (reads public pages for design references)";
const WAIT = 800;
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const only = arg("--type"), dry = process.argv.includes("--dry");

/** What to type into Webflow's search for each business type. */
const TERMS: Record<string, string[]> = {
  gardening: ["gardening", "landscaping", "lawn care", "garden"], agriculture: ["farm", "agriculture", "organic food"], cleaning: ["cleaning", "laundry", "maid"],
  bakery: ["bakery", "cake", "pastry"], cafe: ["cafe", "coffee shop"], restaurant: ["restaurant"], tailor: ["tailor", "fashion", "boutique"],
  salon: ["salon", "spa", "barber", "beauty"], fitness: ["gym", "yoga", "fitness"], health: ["dentist", "clinic", "doctor"], homeservice: ["plumber", "electrician", "roofing", "handyman"],
  auto: ["car repair", "car wash", "car dealer"], pets: ["pet", "veterinary", "dog"], photography: ["photographer", "videographer"], podcast: ["podcast", "radio"],
  music: ["music", "dj", "band", "recording studio"], church: ["church"], school: ["school", "online course", "tutor"], realestate: ["real estate"], hotel: ["hotel", "travel agency", "tour"],
  events: ["wedding", "event"], law: ["law firm", "lawyer", "accounting"], shop: ["online store"], jewellery: ["jewelry", "gift shop", "handmade"], art: ["artist", "art gallery", "museum"],
  interior: ["interior design", "architecture", "furniture"], charity: ["nonprofit", "charity"], florist: ["florist", "flower shop"], catering: ["catering", "food truck"],
  bar: ["bar", "winery", "brewery"], dance: ["dance", "theatre"], tattoo: ["tattoo"], kids: ["kindergarten", "daycare", "kids"], driving: ["driving school", "taxi"],
  moving: ["moving company", "logistics", "courier"], finance: ["insurance", "finance"], energy: ["solar", "energy"], security: ["security", "locksmith"],
  nutrition: ["nutrition", "wellness", "meditation"], writer: ["blog", "magazine", "author"], coworking: ["coworking"], printing: ["printing", "print shop"],
  optician: ["optician", "eyewear", "pharmacy"], sports: ["sports club", "golf", "football"], manufacturing: ["factory", "manufacturing", "industrial"],
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const dec = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
async function get(url: string) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(20000) });
      if (r.status === 404) return ""; if (r.ok) return await r.text(); if (r.status === 429) { console.log("  Webflow asked us to slow down, waiting 60s"); await sleep(60000); } }
    catch { /* retry */ }
    await sleep(3000);
  }
  return "";
}
const read = <T>(f: string, d: T): T => { try { return JSON.parse(readFileSync(f, "utf8")) as T; } catch { return d; } };

type Row = { slug: string; name: string; url: string; preview: string | null; image?: string | null; creator: string | null; price: number | null; groups: string[] };
type Detail = { name: string; description: string; preview: string | null; image: string | null; creator: string | null; price: number | null };
const rows = read<Row[]>(WF, []); const bySlug = new Map(rows.map((r) => [r.slug, r]));
const details = read<Record<string, Detail | null>>(SEEN, {});
const picks = read<Record<string, string[]>>(PICKS, {});
const save = () => { if (dry) return; writeFileSync(WF, JSON.stringify(rows)); writeFileSync(SEEN, JSON.stringify(details)); writeFileSync(PICKS, JSON.stringify(picks, null, 1)); };

/** The facts on one public listing page (schema.org Product block, the designer's name, the live *.webflow.io preview). */
async function listing(slug: string): Promise<Detail | null> {
  if (slug in details) return details[slug];
  const h = await get(`https://webflow.com/templates/html/${slug}`); await sleep(WAIT);
  let d: Detail | null = null;
  for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); for (const g of j["@graph"] ?? [j]) { const p = g.mainEntity?.["@type"] === "Product" ? g.mainEntity : g["@type"] === "Product" ? g : null; if (p?.name)
      d = { name: dec(p.name), description: dec(p.description ?? ""), image: p.image ?? null, price: p.offers?.price != null && p.offers.price !== "" ? Number(p.offers.price) : null, preview: null, creator: null }; } } catch { /* not JSON */ }
  }
  if (d) { d.preview = h.match(/https:\/\/[a-z0-9-]+\.webflow\.io\/?/)?.[0] ?? null; d.creator = h.match(/creatorName&quot;:&quot;([^&]+)&quot;/)?.[1] ?? null; }
  details[slug] = d; return d;
}

(async () => {
  let added = 0, tagged = 0;
  for (const t of BIZ_TYPES.filter((x) => !only || x.key === only)) {
    const set = new Set(picks[t.key] ?? []); const before = set.size;
    for (const term of TERMS[t.key] ?? []) {
      const h = await get(`https://webflow.com/templates/search/${encodeURIComponent(term)}`); await sleep(WAIT);
      const slugs = [...new Set([...h.matchAll(/\/templates\/html\/([a-z0-9][a-z0-9-]{1,100})/g)].map((m) => m[1]))];
      for (const s of slugs) {
        const known = bySlug.get(s);
        if (known && t.words.test(known.name)) { set.add(`wf-${s}`.slice(0, 80)); continue; }   // its name already says the trade
        const d = await listing(s); if (!d) continue;
        if (!t.words.test(`${d.name} ${d.description}`)) continue;                                // only a loose search hit: not this trade
        if (!known) { const r: Row = { slug: s, name: d.name, url: `https://webflow.com/templates/html/${s}`, preview: d.preview, image: d.image, creator: d.creator, price: d.price, groups: [] }; rows.push(r); bySlug.set(s, r); added++; }
        set.add(`wf-${s}`.slice(0, 80));
      }
      save();
    }
    picks[t.key] = [...set]; tagged += set.size - before; save();
    console.log(`${t.label}: ${set.size} from Webflow search (+${set.size - before})`);
  }
  console.log(`Done. ${added} new template(s) added to the library, ${tagged} new type match(es).${dry ? " (dry run, nothing saved)" : ""}`);
  process.exit(0);
})();
