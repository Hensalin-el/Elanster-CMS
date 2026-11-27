import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { findRef } from "@/lib/framerrefs";
import { briefSchema } from "@/lib/aibrief";
import { proposeDirections } from "@/lib/artdirection";
import { hit } from "@/lib/ratelimit";

/* Art direction step: three design directions for this business, picked by the client before the build. One AI call at most (presets when there is no AI key). */

export const maxDuration = 120;
const body = z.object({ brief: briefSchema, referenceName: z.string().trim().max(120).optional() });
type Ctx = { params: Promise<{ slug: string }> };

export const POST = admin<Ctx>(async (req, c, user) => {
  const ref = findRef((await c.params).slug); if (!ref) return fail("Reference not found", 404);
  const d = body.parse(await req.json());
  // the AI call costs money, so it is limited per person
  if (await hit(`direction:${user.id}`, 20, 3_600_000)) return fail("Limit reached: 20 design direction requests per hour. Try again later.", 429);
  return json(await proposeDirections(d.brief, { referenceName: d.referenceName || ref.name, signal: req.signal }));
}, { superOnly: true });
