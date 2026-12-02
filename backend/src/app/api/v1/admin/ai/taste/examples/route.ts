import { admin, json } from "@/lib/http";
import { examplesFor } from "@/lib/tastematch";

/** Real pictures for the taste tiles: the library's own listing thumbnails, grouped by answer (lib/tastematch.ts examplesFor). */
export const GET = admin(async (req) => json({ examples: examplesFor((new URL(req.url).searchParams.get("kind") ?? "").slice(0, 80)) }), { superOnly: true });
