// Two more reference builds, Nagercoil businesses. Run: PIPELINE_TEST_QUEUE=1 npx tsx --env-file=.env.local scripts/pipeline-new.ts C|D
import { writeFileSync } from "node:fs";
import { db, schema } from "../src/db";
import { addCustomRef } from "../src/lib/framerrefs";
import { briefSchema } from "../src/lib/aibrief";
import { freshBuild } from "../src/lib/freshbuild";
import { isProductIndex } from "../src/lib/productindex";
import { applyResearch, researchIndex } from "../src/lib/indexresearch";
import { BUILD_KITS } from "../src/lib/designkits";
const CASES: Record<string, { ref: string; name: string; colors: string[]; brief: Record<string, unknown> }> = {
  C: { ref: "https://artora.framer.website/", name: "Test C2: Kanyakumari Art Gallery (photos)", colors: ["#9a3412", "#c2410c", "#431407"],
    brief: { name: "Kanyakumari Art Gallery", kind: "Art gallery and exhibition space", about: "Kanyakumari Art Gallery is a small art gallery in Nagercoil, Tamil Nadu. We show paintings, sculpture and photography by artists from Kanyakumari district and across South India, run changing exhibitions and sell tickets for each show.", audience: "Art lovers, families, students and collectors in Nagercoil, Kanyakumari and nearby Kerala", goals: ["Sell exhibition tickets", "Get visitors to the gallery"], tone: "Elegant", color: "#9a3412", mode: "Light", pages: ["Home", "Exhibitions", "About", "Contact"], services: "Changing exhibitions\nGuided tours\nArt classes for children\nPrivate viewings", features: ["Upcoming exhibitions", "Ticket prices in rupees", "FAQ", "Visitor reviews", "Opening hours and map"], language: "English", notes: "Gallery is on a street in Nagercoil, Tamil Nadu. Artist names, prices, reviews, phone and address are not supplied: mark them Sample.", fidelity: "close", imageStyle: "reference" } },
  D: { ref: "https://fe-arthouse.framer.website/", name: "Test D2: Nagercoil Art House (photos)", colors: ["#b45309", "#d97706", "#1c0f05"],
    brief: { name: "Nagercoil Art House", kind: "Art house selling paintings and handicrafts", about: "Nagercoil Art House sells original paintings, wood and stone carvings and handicrafts made by artisans of Kanyakumari district, and frames and ships them across India.", audience: "Home owners, interior designers, hotels and gift buyers in Tamil Nadu and Kerala", goals: ["Sell artworks", "Get enquiries for custom commissions"], tone: "Premium", color: "#b45309", mode: "Dark", pages: ["Home", "Collections", "About", "Contact"], services: "Original paintings\nWood and stone carvings\nCustom commissions\nFraming and shipping", features: ["Collections", "Prices in rupees", "Artist stories", "FAQ", "Visitor reviews"], language: "English", notes: "Workshop in Nagercoil, Tamil Nadu. Artist names, prices, phone and address are not supplied: mark them Sample.", fidelity: "close", imageStyle: "reference" } },
};
(async () => {
  const id = (process.argv[2] ?? "C").toUpperCase(); const c = CASES[id];
  const t0 = Date.now(); const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  const ref = addCustomRef(new URL(c.ref), new URL(c.ref).host); const brief = briefSchema.parse(c.brief);
  const rs = await researchIndex(brief, ""); const existing = applyResearch({ base: rs.base, research: rs.research, missing: rs.gaps });
  const r = await freshBuild(ref, brief, { existing, colors: c.colors, matchPages: true, kits: BUILD_KITS.map((k) => k.id), onStep: log });
  const [saved] = await db.insert(schema.siteDrafts).values({ name: c.name, kind: "ai", source: { brief, reference: { slug: ref.slug, name: ref.name, url: ref.url, preview: ref.preview } }, files: r.files, createdBy: null }).returning({ id: schema.siteDrafts.id });
  console.log("DRAFT", saved.id); writeFileSync(`../reports/new-${id}.txt`, r.notes.join("\n\n")); process.exit(0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
