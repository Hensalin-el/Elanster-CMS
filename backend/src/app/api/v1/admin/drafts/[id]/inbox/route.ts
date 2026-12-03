import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { admin, fail, json } from "@/lib/http";
import { formEndpoint } from "@/lib/forminbox";

type Ctx = { params: Promise<{ id: string }> };
const draftOf = async (id: string) => (await db.select({ id: schema.siteDrafts.id, name: schema.siteDrafts.name }).from(schema.siteDrafts).where(and(eq(schema.siteDrafts.id, id), isNull(schema.siteDrafts.deletedAt))))[0];

/** The messages visitors sent through this website's forms, newest first, and the address its forms post to. */
export const GET = admin<Ctx>(async (req, c) => {
  const d = await draftOf((await c.params).id); if (!d) return fail("Not found", 404);
  const items = await db.select().from(schema.formSubmissions).where(eq(schema.formSubmissions.draftId, d.id)).orderBy(desc(schema.formSubmissions.createdAt)).limit(500);
  return json({ name: d.name, endpoint: formEndpoint(d.id, new URL(req.url).origin), unread: items.filter((i) => !i.readAt).length, items });
}, { superOnly: true });

const patch = z.object({ ids: z.array(z.string().max(64)).min(1).max(500), read: z.boolean() });
/** Mark messages read or unread. */
export const PATCH = admin<Ctx>(async (req, c) => {
  const d = await draftOf((await c.params).id); if (!d) return fail("Not found", 404);
  const b = patch.parse(await req.json());
  await db.update(schema.formSubmissions).set({ readAt: b.read ? new Date() : null }).where(and(eq(schema.formSubmissions.draftId, d.id), inArray(schema.formSubmissions.id, b.ids)));
  return json({ ok: true });
}, { superOnly: true });

const del = z.object({ ids: z.array(z.string().max(64)).min(1).max(500) });
/** Delete messages (they cannot be brought back). */
export const DELETE = admin<Ctx>(async (req, c) => {
  const d = await draftOf((await c.params).id); if (!d) return fail("Not found", 404);
  const b = del.parse(await req.json());
  await db.delete(schema.formSubmissions).where(and(eq(schema.formSubmissions.draftId, d.id), inArray(schema.formSubmissions.id, b.ids)));
  return json({ ok: true });
}, { superOnly: true });
