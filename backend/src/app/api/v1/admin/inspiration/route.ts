import { z } from "zod";
import { admin, json } from "@/lib/http";
import { allRefs, searchRefs, type Ref } from "@/lib/framerrefs";
import { loadProfiles } from "@/lib/refprofile";
import { designTags } from "@/lib/tastematch";
import { BIZ_TYPES, SUBS, fitsType, inSub, typeByKey } from "@/lib/biztypes";

const qs = z.object({ q: z.string().trim().max(80).default(""), category: z.string().max(30).default(""), source: z.enum(["", "framer", "webflow"]).default(""),
  /** a business type (lib/biztypes.ts): "gardening", "bakery", "tailor"… */
  type: z.string().max(30).default(""),
  /** a smaller group inside the type: "pizza" inside restaurant, "barber" inside salon */
  sub: z.string().max(30).default(""),
  /** "1": answer with ONE good design of this type, picked for the person ("Pick one for me") */
  pick: z.string().max(1).default("") });

/* How many designs each business type has. Counted once per version of the reference list (it only changes when a sync adds designs). */
let typeCounts: { list: Ref[]; counts: Record<string, number> } | null = null;
function countTypes(list: Ref[]) {
  if (typeCounts?.list === list) return typeCounts.counts;
  const counts: Record<string, number> = {}; for (const t of BIZ_TYPES) counts[t.key] = list.filter((r) => fitsType(r, t)).length;
  typeCounts = { list, counts }; return counts;
}

/** The reference library (links and facts only), searchable and grouped by category and by business type. Each item carries the labels of its MEASURED
    design (dark or light, earthy, serif headings, full-screen hero, photos, scroll animations…), read in a real browser by scripts/profile-refs.ts; the
    search also finds these labels ("dark serif", "earthy photos"). An item not measured yet has no labels. */
export const GET = admin(async (req) => {
  const p = qs.parse(Object.fromEntries(new URL(req.url).searchParams)); const profiles = loadProfiles();
  const words = p.q.toLowerCase().split(/\s+/).filter(Boolean);
  const all = searchRefs({ q: "", category: p.category, source: p.source });
  const type = typeByKey(p.type);
  const inTypeList = all.items.filter((r) => !type || fitsType(r, type));
  const subList = type ? (SUBS[type.key] ?? []) : []; const sub = subList.find((x) => x.key === p.sub);
  const items = inTypeList.filter((r) => !sub || inSub(r, sub)).map((r) => ({ ...r, design: designTags(profiles[r.slug]) }))
    .filter((r) => words.every((w) => `${r.name} ${r.creator ?? ""} ${r.tags.join(" ")} ${r.design.join(" ")}`.toLowerCase().includes(w)));
  if (p.pick) {
    // "Pick one for me": a design whose real pages were measured in a browser and that has a live preview the build can read, chosen at random
    // among the best few so the same type does not always get the same design
    const score = (r: (typeof items)[number]) => { const d = profiles[r.slug]; return (d && !d.error ? 4 : 0) + (r.preview ? 2 : 0) + (r.thumb ? 1 : 0) + (r.source === "framer" || r.source === "webflow" ? 1 : 0); };
    const best = [...items].sort((a, b) => score(b) - score(a)).slice(0, 12);
    const chosen = best[Math.floor(Math.random() * best.length)];
    return json({ pick: chosen ? { slug: chosen.slug, name: chosen.name } : null, of: items.length });
  }
  const measured = all.items.filter((r) => { const d = profiles[r.slug]; return !!d && !d.error; }).length;
  const counts = countTypes(allRefs());
  // where the designs come from, for the total shown on the page (Framer, Webflow, ThemeForest, then every smaller source together)
  const bySource: Record<string, number> = {}; for (const r of allRefs()) { const k = r.source === "framer" ? "Framer" : r.source === "webflow" || /webflow/i.test(r.sourceLabel ?? "") ? "Webflow" : r.sourceLabel === "ThemeForest" ? "ThemeForest" : "Other sites"; bySource[k] = (bySource[k] ?? 0) + 1; }
  return json({ ...all, items, total: items.length, measured, bySource,
    subs: subList.map((x) => ({ key: x.key, label: x.label, count: inTypeList.filter((r) => inSub(r, x)).length })).filter((x) => x.count), types: BIZ_TYPES.map((t) => ({ key: t.key, label: t.label, hint: t.hint, count: counts[t.key] ?? 0, subs: (SUBS[t.key] ?? []).map((x) => ({ key: x.key, label: x.label })) })) });
});
