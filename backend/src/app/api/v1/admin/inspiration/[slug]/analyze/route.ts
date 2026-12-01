import { db, schema } from "@/db";
import { admin, fail, json } from "@/lib/http";
import { hit } from "@/lib/ratelimit";
import { findRef } from "@/lib/framerrefs";
import { hasAiKey } from "@/lib/aisite";
import { analyzeReference } from "@/lib/inspiration";

export const maxDuration = 180;
/** Reads the reference's public page and writes design observations with AI. Saved, so it is only done once per reference. */
export const POST = admin<{ params: Promise<{ slug: string }> }>(async (_r, ctx, user) => {
  const ref = findRef((await ctx.params).slug); if (!ref) return fail("Reference not found", 404);
  if (!hasAiKey()) return fail("The AI is not connected yet. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY to the backend settings.", 422);
  if (await hit(`analyze:${user.id}`, 20, 3_600_000)) return fail("Limit reached: 20 reference studies per hour. Try again later.", 429);
  try {
    const analysis = await analyzeReference(ref);
    await db.insert(schema.referenceAnalyses).values({ slug: ref.slug, analysis }).onConflictDoUpdate({ target: schema.referenceAnalyses.slug, set: { analysis } });
    return json({ analysis });
  } catch (e) { return fail((e as Error).message, 502); }
}, { superOnly: true });
