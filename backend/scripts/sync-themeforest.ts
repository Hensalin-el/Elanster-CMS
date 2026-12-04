// MANY THEMEFOREST TEMPLATES, THE OFFICIAL WAY: themeforest.net shows a bot check to scripts, so this uses Envato's own public API
// (api.envato.com, "Discovery: search items"), which is made for this. It searches HTML site templates for every business type
// ("cleaning", "bakery", "tailor"…) and saves links and facts only (name, author, price, picture, live demo) to data/themeforest-refs.json.
// A template whose own name or tags name the trade is also listed under that business type (data/type-picks.json).
//
// Needs a free personal token: sign in at https://build.envato.com/create-token/ , tick "View and search Envato sites",
// create it, and put it in backend/.env.local as ENVATO_TOKEN=... (the token is never printed).
// Run: npm run refs:themeforest [-- --type cleaning] [--pages 3]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BIZ_TYPES } from "../src/lib/biztypes";

const TOKEN = process.env.ENVATO_TOKEN;
if (!TOKEN) {
  console.log("No ENVATO_TOKEN yet. Create a free one at https://build.envato.com/create-token/ (tick \"View and search Envato sites\"),\nthen add a line ENVATO_TOKEN=your-token to backend/.env.local and run this again.");
  process.exit(1);
}
const DATA = path.join(process.cwd(), "data");
const TF = path.join(DATA, "themeforest-refs.json"), PICKS = path.join(DATA, "type-picks.json");
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const only = arg("--type"); const PAGES = Math.max(1, Math.min(10, Number(arg("--pages") ?? 3)));
const WAIT = 1200;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const read = <T>(f: string, d: T): T => { try { return JSON.parse(readFileSync(f, "utf8")) as T; } catch { return d; } };

/** Extra search words per type, on top of the type's own label. */
const TERMS: Record<string, string[]> = {
  gardening: ["gardening", "landscaping", "lawn"], agriculture: ["agriculture", "farm", "organic"], cleaning: ["cleaning", "laundry"], bakery: ["bakery", "cake"],
  cafe: ["cafe", "coffee"], restaurant: ["restaurant", "food"], tailor: ["tailor", "fashion"], salon: ["salon", "spa", "barber"], fitness: ["gym", "yoga", "fitness"],
  health: ["medical", "dental", "clinic"], homeservice: ["plumber", "electrician", "construction", "roofing"], auto: ["car repair", "car wash", "car dealer"],
  pets: ["pet", "veterinary"], photography: ["photography"], podcast: ["podcast", "radio"], music: ["music", "dj"], church: ["church"], school: ["school", "education"],
  realestate: ["real estate"], hotel: ["hotel", "travel"], events: ["wedding", "event"], law: ["lawyer", "law firm", "consulting"], shop: ["shop"], jewellery: ["jewelry"],
  art: ["art gallery", "artist"], interior: ["interior", "architecture"], charity: ["charity", "nonprofit"], agency: ["agency"], portfolio: ["portfolio", "resume"], tech: ["saas", "startup"],
  florist: ["florist", "flower"], catering: ["catering"], bar: ["bar", "pub", "winery"], dance: ["dance"], tattoo: ["tattoo"], kids: ["kindergarten", "kids"],
  driving: ["driving school", "taxi"], moving: ["logistics", "moving", "transport"], finance: ["finance", "insurance"], energy: ["solar", "renewable"], security: ["security"],
  nutrition: ["nutrition", "wellness"], writer: ["blog", "magazine", "news"], coworking: ["coworking"], printing: ["printing"], optician: ["optician", "pharmacy"],
  sports: ["sports", "football", "golf"], manufacturing: ["factory", "industry"],
};
/** Which gallery group a type's templates go under. */
const GROUP: Record<string, string> = { restaurant: "restaurant", cafe: "restaurant", bakery: "restaurant", bar: "restaurant", catering: "restaurant", health: "health", salon: "health", fitness: "health",
  nutrition: "health", optician: "health", school: "education", kids: "education", realestate: "real-estate", hotel: "travel", events: "events", music: "events", dance: "events",
  shop: "ecommerce", jewellery: "ecommerce", church: "church", finance: "finance", writer: "publishing", podcast: "publishing", agency: "agency", interior: "agency",
  portfolio: "portfolio", photography: "creative", art: "creative", tattoo: "creative", tech: "saas" };

type Row = { slug: string; name: string; url: string; preview?: string; image?: string; creator: string | null; price: number | null; groups: string[] };
type Match = { id: number; name: string; url: string; price_cents?: number; author_username?: string; tags?: string[]; classification?: string;
  previews?: { landscape_preview?: { landscape_url?: string }; live_site?: { url?: string } } };
const rows = read<Row[]>(TF, []); const byUrl = new Map(rows.map((r) => [r.url.replace(/\/$/, ""), r]));
const picks = read<Record<string, string[]>>(PICKS, {});
const save = () => { writeFileSync(TF, JSON.stringify(rows)); writeFileSync(PICKS, JSON.stringify(picks, null, 1)); };

async function search(term: string, page: number): Promise<Match[]> {
  const u = new URL("https://api.envato.com/v1/discovery/search/search/item");
  u.search = new URLSearchParams({ site: "themeforest.net", category: "site-templates", term, page: String(page), page_size: "100" }).toString();
  for (let i = 0; i < 3; i++) {
    const r = await fetch(u, { headers: { authorization: `Bearer ${TOKEN}`, "user-agent": "ElansterCMS-DesignResearch/1.0" }, signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (r?.status === 401 || r?.status === 403) { console.log("Envato did not accept the token (check ENVATO_TOKEN and that it can view and search Envato sites)."); process.exit(1); }
    if (r?.status === 429) { console.log("  Envato asked us to slow down, waiting 60s"); await sleep(60000); continue; }
    if (r?.ok) return ((await r.json()) as { matches?: Match[] }).matches ?? [];
    await sleep(3000);
  }
  return [];
}

(async () => {
  let added = 0;
  for (const t of BIZ_TYPES.filter((x) => !only || x.key === only)) {
    const set = new Set(picks[t.key] ?? []); let found = 0;
    for (const term of TERMS[t.key] ?? [t.label]) {
      for (let page = 1; page <= PAGES; page++) {
        const ms = await search(term, page); await sleep(WAIT);
        for (const m of ms) {
          const url = m.url.replace(/\?.*$/, "").replace(/\/$/, ""); const parts = new URL(url).pathname.split("/").filter(Boolean); // item/<name>/<id>
          const name = parts[1] ?? String(m.id); const slug = `tf-${name}`.slice(0, 80);
          let r = byUrl.get(url);
          if (!r) {
            r = { slug, name: m.name, url, preview: m.previews?.live_site?.url || `https://preview.themeforest.net/item/${name}/full_screen_preview/${m.id}`,
              image: m.previews?.landscape_preview?.landscape_url, creator: m.author_username ?? null, price: m.price_cents != null ? Math.round(m.price_cents / 100) : null, groups: GROUP[t.key] ? [GROUP[t.key]] : ["business"] };
            rows.push(r); byUrl.set(url, r); added++; found++;
          }
          if (t.words.test(`${m.name} ${(m.tags ?? []).join(" ")}`)) set.add(r.slug);
        }
        if (ms.length < 100) break;   // last page for this word
      }
      save();
    }
    picks[t.key] = [...set]; save();
    console.log(`${t.label}: +${found} new ThemeForest templates, ${set.size} listed under this type`);
  }
  console.log(`Done. ${added} new ThemeForest template(s), ${rows.length} in all.`);
  process.exit(0);
})();
