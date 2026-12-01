import { z } from "zod";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { hit } from "@/lib/ratelimit";
import { briefSchema } from "@/lib/aibrief";
import { hasAiKey } from "@/lib/aisite";
import { fileSchema } from "@/lib/drafts";
import { MASTER_SYSTEM } from "@/lib/masterprompt";
import { forKind } from "@/lib/universal";
import { defaultKitIds, kitSkills } from "@/lib/designkits";
import { skillsRubric } from "@/lib/skillsource";
import { fixLoop } from "@/lib/fixloop";
import { renderCheck } from "@/lib/rendercheck";
import type { Check } from "@/lib/sitecheck";

export const maxDuration = 300;
const body = z.object({ brief: briefSchema, files: z.array(fileSchema).min(1).max(40), kits: z.array(z.string().max(40)).max(16).default([]) });

/** The fix pass of a build from a text brief (the reference build has its own): the site's checks and a real-browser check find what is off (glow,
    gradients, labels above headings, contrast, a box too wide for a phone...), the AI fixes exactly those things, and a round is kept only when the
    checks get better and nothing the client gave is lost (lib/fixloop.ts). Its own request, after "generate", so neither waits past the proxy's
    five minutes. Pictures are not sent: only the text files come and go, and the page keeps its pictures. */
export const POST = admin(async (req, _c, user) => {
  if (!hasAiKey()) return fail("The AI is not connected yet. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY to the backend settings.", 422);
  const d = body.parse(await req.json());
  if (await hit(`aifix:${user.id}`, 20, 3_600_000)) return fail("Limit reached: 20 fix passes per hour. Try again later.", 429);
  const files = d.files.filter((f) => !f.b64) as DraftFile[];
  const std = kitSkills(d.kits.length ? d.kits : defaultKitIds());
  const system = forKind(MASTER_SYSTEM, d.brief.kind) + (std.length ? `\n\n${skillsRubric(std)}` : "");
  // what only a browser can see (contrast on the real colours, sideways scroll on a phone, a menu or keyboard that fails) joins the first round;
  // findings about pictures are left out, because the pictures are not sent here (the AI must never "fix" a picture by removing it)
  let extra: Check[] = [];
  try { const r = await renderCheck(files, { shots: false }); if (r.available) extra = r.checks.filter((c) => c.status !== "ok" && /^render-(contrast|overflow|keyboard|menu|errors|blank)$/.test(c.id)).map((c) => ({ id: c.id, group: "Rendered" as const, status: c.status, label: c.label, detail: c.detail })); } catch { extra = []; }
  const fx = await fixLoop(files, d.brief, { system, extra, rounds: 2 });
  const changed = fx.files.filter((f) => files.find((o) => o.path === f.path)?.content !== f.content);
  return json({ files: changed.map((f) => ({ path: f.path, content: f.content })), notes: fx.notes.length ? fx.notes : ["The checks found nothing the fix pass could improve."] });
}, { superOnly: true });
