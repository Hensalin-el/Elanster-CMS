import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { readJob, stopJob, validRid } from "@/lib/aijob";

/** The stages of a running Ask AI request (lib/aijob.ts), read by the editor about once a second. Only the person who sent it sees it. */
export const GET = admin(async (req, _c, user) => {
  const rid = new URL(req.url).searchParams.get("rid");
  if (!validRid(rid)) return fail("Unknown request", 400);
  const j = readJob(rid, user.id);
  return j ? json(j) : fail("No such request (it may not have started yet)", 404);
});

/** Stop: the AI wait ends at once and the request changes nothing. */
export const POST = admin(async (req, _c, user) => {
  const { rid } = z.object({ rid: z.string().max(64) }).parse(await req.json());
  if (!validRid(rid)) return fail("Unknown request", 400);
  return json({ stopped: stopJob(rid, user.id) });
});
