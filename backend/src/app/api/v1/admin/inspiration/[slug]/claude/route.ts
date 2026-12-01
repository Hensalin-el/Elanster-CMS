import { eq } from "drizzle-orm";
import { indexFromForm, isProductIndex } from "@/lib/productindex";
import { z } from "zod";
import { db, schema } from "@/db";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { findRef } from "@/lib/framerrefs";
import { briefSchema } from "@/lib/aibrief";
import { buildBody } from "@/lib/refbuild";
import { agentProvider } from "@/lib/agent";
import { buildClaudePrompt } from "@/lib/claudeprompt";
import { claudeBuild } from "@/lib/claudebuild";
import { applyResearch, MISSING_HEAD, RESEARCH_HEAD, researchIndex } from "@/lib/indexresearch";
import { anthropicModel, geminiModel, hasAiKey } from "@/lib/ai";
import { estimateBuild } from "@/lib/buildestimate";
import { hit } from "@/lib/ratelimit";
import { cancelJob, jobForDraft, readJob, startJob } from "@/lib/jobs";

/* "Build like Claude" (lib/claudebuild.ts): POST with promptOnly returns the big prompt made from the form, so the person can read and change it; POST without it starts
   the long agent as a background job. The draft is saved at once and updated while the AI writes, so the preview can be watched while it works.
   With no index file and no research done in the form, the build first researches the client's field (indexresearch.ts) and writes the index from the
   form plus that research: field knowledge only, every missing fact listed as missing. GET ?job= reports progress, GET ?draft= finds a build again after
   the page was closed (and marks it interrupted when this server no longer runs it), DELETE ?job= stops it. */

export const maxDuration = 60;
const body = z.object({
  name: z.string().trim().min(2).max(80), brief: briefSchema, existing: z.string().max(60_000).default(""), clientSite: z.string().trim().max(300).default(""),
  logo: buildBody.shape.logo, images: buildBody.shape.images, screens: buildBody.shape.images, prompt: z.string().max(80_000).default(""), promptOnly: z.boolean().default(false),
  /** GitHub links to design skills the finished site is reviewed against */
  skills: z.string().trim().max(2000).default(""),
  kits: z.array(z.string().max(40)).max(16).default([]),   // design kit ids (designkits.ts); none = the defaults
  /** the client's own description of the website: never shortened to fit other notes, and it outranks every setting */
  wants: z.string().trim().max(6000).default(""),
  /** false skips the field research when there is no index (no extra AI call) */
  research: z.boolean().default(true),
});
type Ctx = { params: Promise<{ slug: string }> };

const WAITING = (name: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name.replace(/[<&]/g, "")}: being built</title><style>body{font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#334155;background:#f8fafc}</style></head><body><main><h1>The AI is building this website.</h1><p>This page fills in as it works. Open it again in a few minutes.</p></main></body></html>`;

type ClaudeSource = { state?: string; at?: string; job?: string; error?: string; notes?: string[]; requests?: unknown[] };

export const GET = admin<Ctx>(async (req, _c, user) => {
  const q = new URL(req.url).searchParams;
  const draftId = q.get("draft");
  if (draftId) {
    // the page was closed or reloaded: find the build of this draft again
    const [d] = await db.select({ source: schema.siteDrafts.source, createdBy: schema.siteDrafts.createdBy }).from(schema.siteDrafts).where(eq(schema.siteDrafts.id, draftId)).limit(1);
    if (!d || d.createdBy !== user.id) return fail("Draft not found", 404);
    const src = (d.source ?? {}) as { claude?: ClaudeSource } & Record<string, unknown>;
    const live = jobForDraft(draftId);
    if (live) return json({ state: live.state, step: live.step, draftId, job: live.id, notes: live.notes });
    if (src.claude?.state === "building") {
      // nothing runs it on this server any more (a restart or a crash): say so instead of "building" for ever
      const claude = { ...src.claude, state: "interrupted", error: "The build was interrupted (the server restarted or stopped). What the AI had written is kept: open the draft, or build again." };
      await db.update(schema.siteDrafts).set({ source: { ...src, claude } }).where(eq(schema.siteDrafts.id, draftId)).catch(() => {});
      return json({ state: "interrupted", draftId, error: claude.error });
    }
    return json({ state: src.claude?.state ?? "unknown", draftId, notes: src.claude?.notes ?? [], requests: src.claude?.requests ?? [], error: src.claude?.error });
  }
  const j = readJob(q.get("job") ?? "", user.id); if (!j) return fail("That build is not running any more. Open Drafts to see what was saved.", 404);
  return json({ state: j.state, step: j.step, draftId: j.draftId, notes: j.notes, error: j.error });
}, { superOnly: true });

/** Stop: the agent ends at its next step and the draft keeps what it wrote. */
export const DELETE = admin<Ctx>(async (req, _c, user) => {
  const id = new URL(req.url).searchParams.get("job") ?? "";
  return cancelJob(id, user.id) ? json({ ok: true }) : fail("That build is not running.", 404);
}, { superOnly: true });

export const POST = admin<Ctx>(async (req, c, user) => {
  const ref = findRef((await c.params).slug); if (!ref) return fail("Reference not found", 404);
  const d = body.parse(await req.json());
  // no index file uploaded (most churches and service businesses): the CMS writes one from the form, keeping their pasted or website text
  const hasIndex = isProductIndex(d.existing);
  const formIndex = hasIndex ? d.existing : indexFromForm(d.brief, d.existing);
  const promptArgs = { ref, brief: d.brief, existing: formIndex, clientSite: d.clientSite || undefined, ownImages: d.images.map((im, i) => `images/photo-${i + 1}.${im.type === "image/png" ? "png" : im.type === "image/webp" ? "webp" : "jpg"}`), hasLogo: !!d.logo, screens: d.screens.length, wants: d.wants || undefined };
  if (d.promptOnly) {
    // what this build will cost before it starts: steps and time grow with the pages, tokens and dollars from the model in use
    const prov = agentProvider(); const model = prov === "anthropic" ? anthropicModel("strong") : prov === "gemini" ? geminiModel("strong") : undefined;
    return json({ prompt: buildClaudePrompt(promptArgs), researchAtBuild: !hasIndex && d.research && hasAiKey(), estimate: estimateBuild({ pages: d.brief.pages.length, screens: d.screens.length, images: d.images.length, hasSkills: true, model }) });
  }
  if (!agentProvider()) return fail("Build like Claude needs the AI key: add ANTHROPIC_API_KEY (and ANTHROPIC_STRONG_MODEL=claude-opus-5-5) to the backend settings.", 422);
  if (await hit(`claude:${user.id}`, 6, 3_600_000)) return fail("Limit reached: 6 builds like this per hour. Try again later.", 429);

  const job = startJob(user.id, async (step, set, signal) => {
    const reference = { slug: ref.slug, name: ref.name, creator: ref.creator, url: ref.url, preview: ref.preview };
    const [draft] = await db.insert(schema.siteDrafts).values({ name: d.name, kind: "ai", source: { brief: d.brief, reference, claude: { state: "building", at: new Date().toISOString() } }, files: [{ path: "index.html", content: WAITING(d.name) }], createdBy: user.id }).returning({ id: schema.siteDrafts.id });
    set({ draftId: draft.id });
    // the draft follows the AI's writes (at most every 15 seconds), so the preview shows the site taking shape
    let last = 0; let pending: DraftFile[] | null = null; let timer: ReturnType<typeof setTimeout> | null = null;
    const save = async (files: DraftFile[]) => { last = Date.now(); pending = null; await db.update(schema.siteDrafts).set({ files, updatedAt: new Date() }).where(eq(schema.siteDrafts.id, draft.id)).catch(() => {}); };
    const onFiles = (files: DraftFile[]) => { if (!files.some((f) => f.path === "index.html")) return; pending = files; if (timer) return; timer = setTimeout(() => { timer = null; if (pending) void save(pending); }, Math.max(0, 15_000 - (Date.now() - last))); };
    const early: string[] = [];
    let existing = formIndex; let extraPrompt = "";
    try {
      if (!hasIndex && d.research && hasAiKey() && !signal.aborted) {
        step("Researching the client's field…");
        try {
          const r = await researchIndex(d.brief, d.existing);
          existing = applyResearch({ base: r.base, research: r.research, missing: r.gaps });
          // a prompt the person edited does not hold the research yet: it is added under their edit
          if (d.prompt) extraPrompt = existing.slice(Math.max(0, existing.indexOf(RESEARCH_HEAD))).trim() || existing.slice(Math.max(0, existing.indexOf(MISSING_HEAD))).trim();
          early.push(`Field research before the build: ${r.research.field || "done"}${r.searched ? ` (${r.sources.length} web source(s))` : ""}. ${r.gaps.length} fact(s) still missing were listed for the AI to leave out, not invent.`, ...r.notes);
        } catch (e) { early.push(`The field research could not run (${(e as Error).message}); the site was built from the form only.`); }
      }
      const r = await claudeBuild(ref, d.brief, { existing, clientSite: d.clientSite || undefined, logo: d.logo, images: d.images, screens: d.screens, prompt: d.prompt || undefined, skills: d.skills || undefined, kits: d.kits.length ? d.kits : undefined, wants: d.wants || undefined, extraPrompt: extraPrompt || undefined, signal, onStep: step, onFiles });
      if (timer) clearTimeout(timer);
      const notes = [...early, ...(signal.aborted ? ["You stopped the build: the site is what the AI had made by then."] : []), ...r.notes];
      await db.update(schema.siteDrafts).set({ files: r.files, updatedAt: new Date(), source: { brief: d.brief, reference, index: existing, wants: d.wants || undefined, claude: { state: signal.aborted ? "stopped" : "done", prompt: r.prompt, steps: r.steps, stopped: r.stopped, summary: r.summary, notes, requests: r.requests, pages: r.pages, at: new Date().toISOString() } } }).where(eq(schema.siteDrafts.id, draft.id));
      await db.insert(schema.activityLogs).values({ userId: user.id, action: "DRAFT_CREATE", entity: "draft", entityId: draft.id, summary: `Website for ${d.brief.name} built like Claude in the design of ${ref.name} (${r.steps} steps)` });
      return { draftId: draft.id, notes: [...notes, ...(r.summary ? [r.summary.slice(0, 1500)] : [])] };
    } catch (e) {
      if (timer) clearTimeout(timer);
      if (pending) await save(pending);   // what the AI wrote in its last seconds is kept, not dropped with the timer
      const error = signal.aborted ? "You stopped the build before the AI wrote a page." : (e as Error).message;
      await db.update(schema.siteDrafts).set({ source: { brief: d.brief, reference, index: existing, claude: { state: "failed", error, notes: early, at: new Date().toISOString() } } }).where(eq(schema.siteDrafts.id, draft.id)).catch(() => {});
      throw new Error(error);
    }
  });
  return json({ job }, 202);
}, { superOnly: true });
