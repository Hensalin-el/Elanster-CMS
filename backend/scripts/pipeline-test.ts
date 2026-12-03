// Clean pipeline test: two websites, built the way the CMS builds them, then checked section by section, animation by animation, kit by kit, then edited by the AI and checked again.
//   Case A "form": a reference link plus a fully filled form (every field the wizard has).
//   Case B "ai":   a reference link plus only the name, kind and one sentence; the AI research fills the rest.
// Run: npx tsx --env-file=.env.local scripts/pipeline-test.ts [A|B|both]      (needs ANTHROPIC_API_KEY and AI_PROVIDER=anthropic in .env.local)
// Output: reports/pipeline-test.md and the two draft ids (open them at /drafts/<id> in the CMS).
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { db, schema } from "../src/db";
import { addCustomRef } from "../src/lib/framerrefs";
import { briefSchema } from "../src/lib/aibrief";
import { freshBuild } from "../src/lib/freshbuild";
import { isProductIndex } from "../src/lib/productindex";
import { applyResearch, researchIndex } from "../src/lib/indexresearch";
import { BUILD_KITS } from "../src/lib/designkits";
import { probeSite } from "../src/lib/sitecheck";
import { kitNeeds } from "../src/lib/motionkit";
import { generateSite, hasAiKey } from "../src/lib/aisite";
import { commitDraft } from "../src/lib/drafthistory";
import { loadDraft } from "../src/lib/draftcache";

const CASES = [
  { id: "A", label: "Form + reference", ref: "https://agent-kit.framer.ai/", colors: ["#0d9488", "#14b8a6", "#042f2e"], name: "Test A: Cadence (form)", existing: "",
    brief: { name: "Cadence Cloud", kind: "Lead generation agency", about: "Cadence Cloud is an India-based lead generation company. We bring qualified leads to growing Indian businesses, track every enquiry and follow up on WhatsApp, call and email.", audience: "Owners and sales heads of growing Indian businesses", goals: ["Book a call", "Get more qualified leads"], tone: "Bold", color: "#0d9488", mode: "Light", pages: ["Home", "Services", "Labs", "Sign Up"], services: "Lead capture\nWhatsApp follow-up\nLead scoring\nReports", features: ["Lead funnel numbers", "Pricing plans in rupees", "FAQ", "Team", "Testimonials"], language: "English", notes: "Teal accent. Prices, team names, quotes and contacts are not supplied: mark them Sample.", fidelity: "close", imageStyle: "reference" } },
  { id: "B", label: "AI build, minimal form", ref: "https://agenciex.framer.website/", colors: [] as string[], name: "Test B: Northwind (AI)", existing: "",
    brief: { name: "Northwind Physio", kind: "Physiotherapy clinic", about: "Northwind Physio is a physiotherapy clinic in Pune that treats back pain, sports injuries and posture problems.", pages: ["Home", "Services", "Contact"], fidelity: "close" } },
];

const pick = (process.argv[2] ?? "both").toUpperCase();
const lines: string[] = []; const say = (s: string) => { console.log(s); lines.push(s); };
const sections = (files: { path: string; content: string; b64?: boolean }[]) => files.filter((f) => !f.b64 && /\.html$/i.test(f.path)).map((f) => `${f.path}: ${(f.content.match(/<section\b/gi) ?? []).length} sections`).join(", ");
const kitUsed = (files: { path: string; content: string; b64?: boolean }[]) => kitNeeds(files.filter((f) => !f.b64 && /\.html?$/i.test(f.path)).map((f) => f.content).join("\n"));
const kitShipped = (files: { path: string; content: string; b64?: boolean }[]) => { const js = files.find((f) => f.path === "js/kit.js")?.content ?? ""; return [...js.matchAll(/function (\w+)\(\)\{/g)].map((m) => m[1]); };
const checkLines = (files: Parameters<typeof probeSite>[0], brief: Parameters<typeof probeSite>[1]) => { const c = probeSite(files, brief); const bad = c.filter((x) => x.status !== "ok"); return { total: c.length, bad: bad.map((b) => `${b.status} ${b.id}: ${b.detail.slice(0, 160)}`) }; };

(async () => {
  if (!hasAiKey() || (process.env.AI_PROVIDER?.toLowerCase() === "queue" && !process.env.PIPELINE_TEST_QUEUE)) { console.error("Stop: this test needs a working AI key. Put ANTHROPIC_API_KEY=... in backend/.env.local and set AI_PROVIDER=anthropic (remove the queue line), then run it again."); process.exit(2); }
  say(`# Pipeline test ${new Date().toISOString()}`);
  for (const c of CASES) {
    if (pick !== "BOTH" && pick !== c.id) continue;
    const t0 = Date.now(); const log = (s: string) => console.log(`  [${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
    say(`\n## Case ${c.id}: ${c.label}\nReference: ${c.ref}`);
    const ref = addCustomRef(new URL(c.ref), new URL(c.ref).host);
    const brief = briefSchema.parse(c.brief);
    let existing = c.existing;
    if (!isProductIndex(existing)) { const rs = await researchIndex(brief, existing); existing = applyResearch({ base: rs.base, research: rs.research, missing: rs.gaps }); }
    const r = await freshBuild(ref, brief, { existing, colors: c.colors, matchPages: true, kits: BUILD_KITS.map((k) => k.id), onStep: log });
    const [saved] = await db.insert(schema.siteDrafts).values({ name: c.name, kind: "ai", source: { brief, reference: { slug: ref.slug, name: ref.name, url: ref.url, preview: ref.preview } }, files: r.files, createdBy: null }).returning({ id: schema.siteDrafts.id });
    say(`Draft: ${saved.id}  (open http://localhost:3000/drafts/${saved.id})`);
    say(`Pages: ${sections(r.files)}`);
    const used = kitUsed(r.files), shipped = kitShipped(r.files);
    say(`Motion kit used by the pages: ${used.join(", ") || "none"}\nMotion kit shipped: ${shipped.join(", ") || "none"}\nUsed but not shipped: ${used.filter((u) => !shipped.includes(u)).join(", ") || "none"}`);
    const before = checkLines(r.files, brief); say(`Site check: ${before.total} checks, ${before.bad.length} not ok${before.bad.map((b) => `\n  - ${b}`).join("")}`);
    const cd = spawnSync("npx", ["tsx", "--env-file=.env.local", "scripts/check-draft.ts", saved.id, `chk-pt-${c.id}`], { encoding: "utf8", shell: true }); const out = (cd.stdout || "").split("\n").filter((l) => /CHECK|TEST|warn|fail|sections/.test(l)).slice(0, 30);
    say(`Browser, motion and section check:\n${out.map((l) => "  " + l.slice(0, 200)).join("\n")}`);
    // the AI edit step (what the Ask AI panel does): one change request on the finished site
    const feedback = c.id === "A" ? "Make the hero headline shorter, and add a short row of three trust points under the hero buttons. Change nothing else." : "Add a section with three common patient questions and short answers before the footer on the home page. Change nothing else.";
    try {
      const edited = await generateSite(`Edit the existing website for ${brief.name}.`, { files: r.files.filter((f) => !f.b64).map((f) => ({ path: f.path, content: f.content })), feedback });
      const merged = r.files.map((f) => (!f.b64 && edited.find((e) => e.path === f.path) ? { ...f, content: edited.find((e) => e.path === f.path)!.content } : f));
      const cur = await loadDraft(saved.id); if (cur) await commitDraft(cur, merged, `AI edit: ${feedback.slice(0, 50)}`);
      const after = checkLines(merged, brief);
      say(`AI edit "${feedback}"\n  changed files: ${edited.map((e) => e.path).join(", ") || "none"}\n  Pages after: ${sections(merged)}\n  Site check after: ${after.total} checks, ${after.bad.length} not ok${after.bad.map((b) => `\n  - ${b}`).join("")}`);
    } catch (e) { say(`AI edit failed: ${(e as Error).message}`); }
    say(`Build notes: ${r.notes.slice(0, 12).map((n) => n.slice(0, 160)).join(" | ")}`);
  }
  mkdirSync("reports", { recursive: true }); writeFileSync("reports/pipeline-test.md", lines.join("\n") + "\n");
  console.log("\nWritten: reports/pipeline-test.md"); process.exit(0);
})().catch((e) => { console.error("TEST FAILED:", (e as Error).message); process.exit(1); });
