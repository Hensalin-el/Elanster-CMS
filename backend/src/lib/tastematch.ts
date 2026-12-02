import { z } from "zod";
import { allRefs, type Ref } from "./framerrefs";

/* DESIGN TASTE MATCHING. The customer answers a few visual questions; this file turns the answers into a taste profile and ranks the REAL references of the library
   (allRefs: Framer, Webflow, church and custom listings) against it. No AI and no invented numbers: every point comes from a documented rule below, and every point
   is shown to the customer as a reason ("listed under Health & Fitness", "its description says dark"). A question the customer skips adds no criterion, so it can
   neither help nor hurt a reference. The library holds listing facts (name, category, tags, the listing's own description, a live address), not analysed designs, so
   the style, colour and layout rules read the listing text: the result says so (basis), and a thin listing text simply earns fewer points. */

export const tasteSchema = z.object({
  kind: z.string().trim().max(80).default(""),            // what the site is for (the form's own wording: "Gym", "SaaS", "Restaurant"…)
  styles: z.array(z.string().max(40)).max(8).default([]),   // Minimal, Premium, Dark cinematic…
  layout: z.string().max(40).default(""),
  color: z.string().max(40).default(""),
  type: z.string().max(40).default(""),
  motion: z.string().max(40).default(""),
  visuals: z.array(z.string().max(40)).max(6).default([]),
  avoid: z.array(z.string().max(60)).max(10).default([]),
});
export type TasteProfile = z.infer<typeof tasteSchema>;

/** The library group (framerrefs GROUPS) each kind of site belongs to. The first group listed is the closest. Free wording is read by keyword. */
const KIND_GROUPS: [RegExp, string[]][] = [
  [/gym|fitness|yoga|pilates|wellness|health|clinic|dental|doctor|spa|salon|medical|therapy|physio|sport|trainer|workout/i, ["health"]],
  [/restaurant|cafe|café|coffee|bakery|food|bar\b|menu|catering/i, ["restaurant"]],
  [/church|ministry|mosque|temple|fellowship/i, ["church"]],
  [/school|college|course|academy|education|tutor|coaching|learn/i, ["education"]],
  [/real estate|property|realty|apartment|rental/i, ["real-estate"]],
  [/hotel|travel|tour|resort|trip|stay/i, ["travel"]],
  [/event|music|concert|festival|band|dj\b/i, ["events"]],
  [/finance|fintech|bank|invest|insurance|accounting|bookkeeping/i, ["finance", "saas"]],
  [/e-?commerce|shop|store|retail|product|fashion|boutique/i, ["ecommerce"]],
  [/portfolio|photograph|designer|freelance|resume|personal/i, ["portfolio", "personal", "creative"]],
  [/agency|studio|marketing|branding/i, ["agency", "creative"]],
  [/saas|software|app\b|platform|ai\b|startup|technology|tech\b/i, ["saas", "ai", "landing-page"]],
  [/blog|magazine|news|publish/i, ["publishing"]],
  [/business|consult|company|service|law|legal/i, ["business"]],
];
export const groupsFor = (kind: string): string[] => { for (const [re, g] of KIND_GROUPS) if (re.test(kind)) return [...g]; return []; };   // the first rule that fits wins, so "fitness studio" is health, not agency

/** Words a listing's text can say for each answer. The same words are shown to the customer as the reason when one is found. */
const WORDS: Record<string, string[]> = {
  "Minimal": ["minimal", "clean", "simple", "whitespace", "airy"], "Premium": ["premium", "elegant", "luxury", "luxurious", "refined", "sophisticated"],
  "Dark cinematic": ["dark", "cinematic", "moody", "dramatic", "glow", "noir"], "Editorial": ["editorial", "magazine", "serif", "typographic"],
  "Bold creative": ["bold", "vibrant", "playful", "expressive", "colorful", "colourful", "creative"], "Futuristic": ["futuristic", "3d", "neon", "gradient", "tech", "ai-powered"],
  "Friendly and modern": ["friendly", "modern", "warm", "soft", "approachable"],
  "Light and neutral": ["light", "neutral", "white", "clean"], "Dark and moody": ["dark", "moody", "black"], "Soft pastel": ["pastel", "soft"], "Bold and vibrant": ["vibrant", "bold", "colorful", "colourful"],
  "Earthy and natural": ["earthy", "natural", "organic", "warm"], "Monochrome": ["monochrome", "black and white", "grayscale"],
  "Centered": ["centered", "centred"], "Split layout": ["split"], "Asymmetric": ["asymmetric", "asymmetrical"], "Grid-based": ["grid"], "Bento-style": ["bento"],
  "Modern and clean": ["modern", "clean"], "Elegant and refined": ["elegant", "serif", "refined"], "Bold and expressive": ["bold", "expressive", "display"], "Minimal and simple": ["minimal", "simple"],
  "Subtle transitions": ["subtle", "smooth"], "Smooth scroll animations": ["smooth", "scroll", "animated"], "Interactive animations": ["interactive", "animated", "animation"], "3D and cinematic motion": ["3d", "cinematic", "motion"],
  "Real photography": ["photo", "photography", "photographic"], "3D renders": ["3d", "render"], "Abstract graphics": ["abstract", "gradient", "graphic"], "Illustrations": ["illustration", "illustrated"], "Product screenshots": ["dashboard", "product", "app"],
};
// More answers to choose from (same rule: the listing text must contain one of these words to earn the points)
Object.assign(WORDS, {
  "Brutalist": ["brutalist", "brutalism", "raw"], "Glassmorphism": ["glass", "glassmorphism", "frosted", "blur"], "Retro": ["retro", "vintage", "nostalgic"],
  "Luxury": ["luxury", "luxurious", "high-end", "exclusive"], "Organic": ["organic", "natural", "hand-drawn"], "Corporate": ["corporate", "professional", "enterprise", "trusted"],
  "Black and gold": ["gold", "black", "luxury"], "Navy and white": ["navy", "blue", "corporate"], "Green and fresh": ["green", "fresh", "nature"], "Warm sunset": ["warm", "orange", "sunset"], "Pastel neon": ["neon", "gradient"],
  "Full-screen hero": ["hero", "full-screen", "fullscreen"], "Magazine": ["magazine", "editorial"], "Long scroll story": ["storytelling", "scroll", "story"],
});

export type Example = { slug: string; name: string; thumb: string };
/** Real pictures for the answer tiles: for every answer, up to three library references (their own listing thumbnails) whose listing text uses that answer's words.
    References of the customer's kind of site come first; a reference is not repeated across answers while another one is free. Deterministic, no AI. */
const exCache = new Map<string, Record<string, Example[]>>();
export function examplesFor(kind: string, refs?: Ref[], per = 3): Record<string, Example[]> {
  const key = `${kind.trim().toLowerCase()}|${per}`; if (!refs) { const hit = exCache.get(key); if (hit) return hit; }   // the library does not change while the server runs, so the answer is kept
  const out0 = examplesCompute(kind, refs ?? allRefs(), per); if (!refs) exCache.set(key, out0); return out0;
}
function examplesCompute(kind: string, refs: Ref[], per: number): Record<string, Example[]> {
  const groups = groupsFor(kind); const pool = refs.filter((r) => r.thumb && /^https:\/\//.test(r.thumb)); const used = new Set<string>(); const out: Record<string, Example[]> = {}; const texts = new Map(pool.map((r) => [r.slug, norm(`${r.name} ${r.tags.join(" ")} ${r.description}`)]));
  for (const answer of Object.keys(WORDS)) {
    const scored = pool.map((r) => { const text = texts.get(r.slug)!; return { r, n: found(text, answer).length, g: groups.some((x) => r.categories.includes(x)) ? 1 : 0 }; }).filter((x) => x.n > 0)
      .sort((a, b) => b.g - a.g || b.n - a.n || b.r.description.length - a.r.description.length || a.r.name.localeCompare(b.r.name));
    const fresh = scored.filter((x) => !used.has(x.r.slug)); const pick = [...fresh, ...scored.filter((x) => used.has(x.r.slug))].slice(0, per);
    for (const x of pick) used.add(x.r.slug);
    out[answer] = pick.map((x) => ({ slug: x.r.slug, name: x.r.name, thumb: x.r.thumb! }));
  }
  return out;
}

/** What the customer wants to avoid, and the listing words that would mean the reference does the opposite. */
const AVOID_WORDS: Record<string, string[]> = {
  "Excessive gradients": ["gradient"], "Too many cards": ["cards"], "Clutter": ["busy", "cluttered", "dense"], "Generic layouts": ["generic"], "Excessive animations": ["animated", "animation", "motion"], "Stock-looking images": ["stock"],
};

export type Criterion = { id: string; label: string; max: number; got: number; hits: string[] };
export type Match = { slug: string; name: string; creator: string | null; url: string; preview?: string; categories: string[]; categoryLabels: string[]; description: string; points: number; outOf: number; reasons: string[]; purposeMatch: boolean; criteria: Criterion[] };
export type TasteResult = { profile: TasteProfile; groups: string[]; matches: Match[]; noGoodMatch: boolean; message: string; basis: string; rules: string[] };

/** The rules, in words, for the customer and for the tests. */
export const RULES = [
  "Purpose, 40 points: the reference is listed in a library group for your kind of site (the full 40), or its listing text names your kind of site (20).",
  "Visual style, up to 30 points: 10 for each chosen style whose words appear in the listing text (name, tags, description).",
  "Colour mood 10, layout 10, typography 5, motion 5, visuals 5: the full points when the listing text has a word for your answer.",
  "What to avoid: minus 3 for each thing you want to avoid that the listing text describes (at most minus 9).",
  "A question you skip adds no points and no maximum, so skipping never lowers a score.",
];

const norm = (s: string) => s.toLowerCase();
const has = (text: string, w: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(text);
const found = (text: string, answer: string) => (WORDS[answer] ?? []).filter((w) => has(text, w));

/** Scores one reference against the profile. */
export function scoreRef(r: Ref, p: TasteProfile, groups: string[]): Match {
  const text = norm(`${r.name} ${r.tags.join(" ")} ${r.description}`);
  const criteria: Criterion[] = []; const reasons: string[] = [];
  // purpose
  let purposeMatch = false;
  if (p.kind.trim()) {
    const g = groups.filter((x) => r.categories.includes(x)); let got = 0; const hits: string[] = [];
    if (g.length) { got = 40; purposeMatch = true; hits.push(`listed under ${r.categoryLabels.filter((_, i) => groups.includes(r.categories[i])).join(" and ")}`); }
    else if (p.kind.trim().length >= 3 && has(text, norm(p.kind.trim()))) { got = 20; purposeMatch = true; hits.push(`its listing text names "${p.kind.trim()}"`); }
    criteria.push({ id: "purpose", label: "Kind of site", max: 40, got, hits }); if (got) reasons.push(`For your kind of site: ${hits[0]}.`);
  }
  // style: 10 per chosen style found, at most 30; the maximum counts only the styles the customer chose (up to three)
  if (p.styles.length) {
    const chosen = p.styles.slice(0, 3); const hits: string[] = [];
    for (const s of chosen) { const w = found(text, s); if (w.length) hits.push(`${s} (the listing says "${w[0]}")`); }
    criteria.push({ id: "style", label: "Visual style", max: chosen.length * 10, got: hits.length * 10, hits });
    for (const h of hits) reasons.push(`Style: ${h}.`);
  }
  const one = (id: string, label: string, answer: string, max: number) => {
    if (!answer.trim() || /let ai decide|custom/i.test(answer)) return;
    const w = found(text, answer); criteria.push({ id, label, max, got: w.length ? max : 0, hits: w.length ? [`${answer} (the listing says "${w[0]}")`] : [] });
    if (w.length) reasons.push(`${label}: ${answer} (the listing says "${w[0]}").`);
  };
  one("color", "Colour mood", p.color, 10); one("layout", "Layout", p.layout, 10); one("type", "Typography", p.type, 5); one("motion", "Motion", p.motion, 5);
  if (p.visuals.length) {
    const hits: string[] = []; for (const v of p.visuals) { const w = found(text, v); if (w.length) hits.push(`${v} (the listing says "${w[0]}")`); }
    criteria.push({ id: "visuals", label: "Visuals", max: 5, got: hits.length ? 5 : 0, hits }); if (hits.length) reasons.push(`Visuals: ${hits[0]}.`);
  }
  // avoid: a deduction, never part of the maximum
  const bad: string[] = []; for (const a of p.avoid) for (const w of AVOID_WORDS[a] ?? []) if (has(text, w)) { bad.push(`${a} (the listing says "${w}")`); break; }
  const minus = Math.min(9, bad.length * 3);
  if (bad.length) { criteria.push({ id: "avoid", label: "You want to avoid", max: 0, got: -minus, hits: bad }); reasons.push(`Careful: ${bad.join("; ")}.`); }
  const outOf = criteria.reduce((n, c) => n + c.max, 0), points = Math.max(0, criteria.reduce((n, c) => n + c.got, 0));
  return { slug: r.slug, name: r.name, creator: r.creator, url: r.url, preview: r.preview, categories: r.categories, categoryLabels: r.categoryLabels, description: r.description, points, outOf, reasons, purposeMatch, criteria };
}

/** Ranks the library. Only references with a live address are offered, because the build reads the live page. Ties go to the one with the richer listing text, then the name (so the order never changes between runs). */
export function matchTaste(input: unknown, refs: Ref[] = allRefs(), limit = 5): TasteResult {
  const profile = tasteSchema.parse(input); const groups = groupsFor(profile.kind);
  const pool = refs.filter((r) => !!r.preview);
  const ranked = pool.map((r) => ({ r, m: scoreRef(r, profile, groups) }))
    .sort((a, b) => b.m.points - a.m.points || Number(b.m.purposeMatch) - Number(a.m.purposeMatch) || b.r.description.length - a.r.description.length || a.r.name.localeCompare(b.r.name));
  const matches = ranked.slice(0, Math.max(1, Math.min(limit, 8))).map((x) => x.m);
  const best = matches[0];
  const asked = !!best && best.outOf > 0;
  const noGoodMatch = !best || !asked || (profile.kind.trim() !== "" && !best.purposeMatch) || best.points < best.outOf * 0.25;
  const message = !best ? "The library has no reference with a live address to match against."
    : !asked ? "No question was answered, so every reference scores the same. Answer at least the kind of site and one style to get a ranking."
    : noGoodMatch ? `No reference in the library fits this well: ${best.purposeMatch ? "the best one earns less than a quarter of the possible points" : "none is listed for your kind of site"}. The closest is shown below, and the build can combine the design kits you picked instead of copying one reference.`
    : `${matches.length} real references from the library, best first. Points come from the rules below, nothing else.`;
  return { profile, groups, matches, noGoodMatch, message, basis: "the listing text of each reference (name, category, tags and description); the library does not hold analysed designs for every reference", rules: RULES };
}
