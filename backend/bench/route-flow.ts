/* The whole "Build like Claude" route flow without the database or sign-in: research the field when there is no index (indexresearch.ts),
   write the index with the missing facts, then claudeBuild with the client's own words, and save the site and a report.
   Run in queue mode (an assistant plays the AI): AI_PROVIDER=queue CASE=bench/cases/accrue-calmwater.json npx tsx bench/route-flow.ts */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";

for (const line of (() => { try { return readFileSync(".env.local", "utf8").split(/\r?\n/); } catch { return []; } })()) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim()); if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }

(async () => {
  const { briefSchema } = await import("../src/lib/aibrief");
  const { claudeBuild } = await import("../src/lib/claudebuild");
  const { researchIndex, applyResearch } = await import("../src/lib/indexresearch");
  const { isProductIndex, indexFromForm } = await import("../src/lib/productindex");
  const c = JSON.parse(readFileSync(process.env.CASE || "bench/cases/accrue-calmwater.json", "utf8"));
  const brief = briefSchema.parse(c.brief);
  const ref = { source: "framer", slug: String(c.refName).toLowerCase(), name: c.refName, creator: null, categories: [], categoryLabels: [], url: c.reference, preview: c.reference, cover: null };
  const out = join("bench", "out", String(c.id)); mkdirSync(out, { recursive: true });
  const t0 = Date.now(); const log = (s: string) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${s}`);
  const report: Record<string, unknown> = { case: c.id, startedAt: new Date().toISOString() };

  let existing = c.existing ? String(c.existing) : "";
  if (!isProductIndex(existing)) {
    log("Researching the client's field…");
    try {
      const r = await researchIndex(brief, existing);
      // the client answers some of the gaps and ticks the suggestions, like on the research screen
      const answers = ((c.answers ?? []) as { gap: { section: string; fact: string }; answer: string }[]);
      const accepted = c.acceptSuggestions ? r.suggestions.filter((x) => x.kind === "faq" || x.kind === "section").map(({ section, kind, text, why }) => ({ section, kind, text, why })) : [];
      existing = applyResearch({ base: r.base, research: r.research, accepted, answers, missing: r.gaps });
      report.research = { field: r.research.field, searched: r.searched, sources: r.sources.length, suggestions: r.suggestions.length, gaps: r.gaps.map((g) => g.fact), notes: r.notes };
      log(`Research: ${r.research.field} · ${r.gaps.length} gap(s) · searched=${r.searched}`);
    } catch (e) { report.research = { error: (e as Error).message }; existing = indexFromForm(brief, existing); log(`Research FAILED: ${(e as Error).message}`); }
  }
  writeFileSync(join(out, "INDEX.md"), existing);

  const r = await claudeBuild(ref as never, brief, { existing, wants: c.wants, skills: c.skills, onStep: log });
  for (const f of r.files) { const p = join(out, f.path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.b64 ? Buffer.from(f.content, "base64") : f.content); }
  Object.assign(report, { steps: r.steps, stopped: r.stopped, requests: r.requests, notes: r.notes, files: r.files.map((f) => f.path), seconds: Math.round((Date.now() - t0) / 1000) });
  writeFileSync(join(out, "REPORT.json"), JSON.stringify(report, null, 2)); writeFileSync(join(out, "PROMPT.md"), r.prompt);
  log(`DONE ${r.steps} steps, ${r.stopped}`); console.log(r.notes.join("\n"));
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
