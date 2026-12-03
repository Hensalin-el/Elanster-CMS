import { createHmac, timingSafeEqual } from "node:crypto";
import type { DraftFile } from "@/db/schema";

/* Form inbox: a website built in the CMS has no server of its own, so its contact and booking forms post to the CMS
   (/api/v1/forms/<key>), which keeps each message in `form_submissions` for the owner to read in the draft's Inbox.
   The key is the draft id signed with the server secret, so nobody can post into another site's inbox by guessing ids. */

const secret = () => process.env.SESSION_SECRET || "dev-secret-change-me";
const sig = (id: string) => createHmac("sha256", secret()).update(`form:${id}`).digest("base64url").slice(0, 16);

export function formKey(draftId: string): string { return `${draftId}.${sig(draftId)}`; }
export function readFormKey(key: string): string | null {
  const m = /^([A-Za-z0-9_-]{6,64})\.([A-Za-z0-9_-]{16})$/.exec(key); if (!m) return null;
  const a = Buffer.from(m[2]), b = Buffer.from(sig(m[1]));
  return a.length === b.length && timingSafeEqual(a, b) ? m[1] : null;
}

/** The address forms post to. CMS_PUBLIC_URL wins (the CMS's public address); else the address this request came in on. */
export function formEndpoint(draftId: string, origin: string): string {
  const base = (process.env.CMS_PUBLIC_URL || origin).replace(/\/+$/, "");
  return `${base}/api/v1/forms/${formKey(draftId)}`;
}

const HONEYPOT = `<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">`;
const attr = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, "i").exec(tag)?.[1]?.replace(/^["']|["']$/g, "") ?? null;
const setAttr = (tag: string, name: string, value: string) => {
  const re = new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, "i");
  const v = ` ${name}="${value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`;
  return re.test(tag) ? tag.replace(re, v) : tag.replace(/^<form\b/i, `<form${v}`);
};
const dropAttr = (tag: string, name: string) => tag.replace(new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, "i"), "");

/** Should this form go to the inbox? Forms that open an email, post nowhere ("#", empty) or to a page of the site itself.
    A search form (GET) and a form that already posts to an outside service (a booking or payment provider) are left alone. */
export function inboxForm(openTag: string, endpoint: string): boolean {
  const method = (attr(openTag, "method") ?? "get").toLowerCase();
  const action = (attr(openTag, "action") ?? "").trim();
  if (action === endpoint) return false;
  if (/^mailto:/i.test(action)) return true;
  if (/role\s*=\s*["']?search/i.test(openTag)) return false;
  if (/^https?:\/\//i.test(action) || /^\/\//.test(action)) return false;
  return method === "post" || action === "" || action === "#";
}

/** Points the site's message forms at the CMS inbox. The email the form used to open is kept as data-mailto, for the owner to see. */
export function wireForms(files: DraftFile[], endpoint: string): { files: DraftFile[]; wired: number } {
  let wired = 0;
  const out = files.map((f) => {
    if (f.b64 || !/\.html?$/i.test(f.path) || !/<form\b/i.test(f.content)) return f;
    const content = f.content.replace(/<form\b[^>]*>/gi, (open) => {
      if (!inboxForm(open, endpoint)) return open;
      const was = (attr(open, "action") ?? "").trim();
      let tag = setAttr(setAttr(open, "action", endpoint), "method", "post");
      tag = dropAttr(tag, "enctype");
      if (/^mailto:/i.test(was) && !/\sdata-mailto\s*=/i.test(tag)) tag = tag.replace(/^<form\b/i, `<form data-mailto="${was.replace(/^mailto:/i, "").split("?")[0].replace(/"/g, "")}"`);
      wired++;
      return tag + HONEYPOT;
    });
    return content === f.content ? f : { ...f, content };
  });
  return { files: out, wired };
}

/** Cleans what a visitor sent: at most 30 fields, names up to 60 characters, values up to 5,000; files and the honeypot are dropped. */
export function cleanFields(entries: [string, unknown][]): { fields: Record<string, string>; spam: boolean } {
  const fields: Record<string, string> = {}; let spam = false;
  for (const [k, v] of entries) {
    if (typeof v !== "string") continue;
    if (k === "_gotcha") { if (v.trim()) spam = true; continue; }
    const name = k.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60); if (!name || name.startsWith("_")) continue;
    if (Object.keys(fields).length >= 30 && !(name in fields)) break;
    const val = v.replace(/\u0000/g, "").slice(0, 5000);
    fields[name] = name in fields ? `${fields[name]}, ${val}`.slice(0, 5000) : val;
  }
  return { fields, spam };
}
