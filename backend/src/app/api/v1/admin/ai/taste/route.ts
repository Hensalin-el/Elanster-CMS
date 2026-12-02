import { admin, json } from "@/lib/http";
import { matchTaste } from "@/lib/tastematch";

/** Design taste discovery: the customer's visual answers in, the best real references of the library out, each with the reasons it matches (lib/tastematch.ts). No AI call. */
export const POST = admin(async (req) => json(matchTaste(await req.json().catch(() => ({})))), { superOnly: true });
