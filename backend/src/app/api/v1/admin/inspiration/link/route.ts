import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { assertPublicUrl } from "@/lib/netguard";
import { addCustomRef } from "@/lib/framerrefs";

const body = z.object({ url: z.string().trim().min(4).max(400), name: z.string().trim().max(60).default(""), category: z.string().trim().max(30).optional() });

/** Any live website as a design reference: the address is checked (a public https site, never a local or private address) and saved as a
    reference the person can build from, the same way as a gallery design (lib/framerrefs.ts addCustomRef). */
export const POST = admin(async (req) => {
  const d = body.parse(await req.json());
  let u: URL; try { u = new URL(/^https?:\/\//i.test(d.url) ? d.url : `https://${d.url}`); } catch { return fail("That is not a website address. Paste the full address, for example https://example.framer.website/", 422); }
  try { await assertPublicUrl(u, true); } catch (e) { return fail((e as Error).message || "Only public https websites can be used as a reference.", 422); }
  const ref = addCustomRef(u, d.name, d.category ? [d.category] : []);
  return json({ slug: ref.slug, name: ref.name, url: ref.url }, 201);
}, { superOnly: true });
