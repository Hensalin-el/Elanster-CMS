import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { indexDraftFromHtml, indexFormFill, indexFromForm, isProductIndex, parseProductIndex, type FormBrief } from "@/lib/productindex";
import { applyResearch, researchIndex } from "@/lib/indexresearch";
import { hasAiKey } from "@/lib/ai";
import { hit } from "@/lib/ratelimit";

const body = z.object({
  /** a product index (markdown), or the client's own homepage as HTML: then its theme and words become a first index */
  text: z.string().max(400_000).default(""),
  /** no file: make the index from what the form holds (name, kind, about, services, worries, contacts, colour) and the pasted content */
  fromForm: z.boolean().default(false),
  fileName: z.string().max(200).default(""),
  /** what the form already holds: an index value never overwrites a typed one silently, it is returned as a conflict */
  form: z.record(z.string(), z.union([z.string(), z.array(z.string())])).default({}),
  /** read (default): read a file or the form, no AI. research: one AI call with web search about the client's field, returns suggestions and gaps.
      apply: writes the final index from the base, the accepted suggestions, the client's answers and what is still missing (no AI). */
  action: z.enum(["read", "research", "apply"]).default("read"),
  base: z.string().max(60_000).default(""),
  research: z.record(z.string(), z.unknown()).default({}),
  accepted: z.array(z.object({ section: z.string().max(60).default(""), kind: z.enum(["topic", "section", "wording", "faq", "service-idea"]).catch("topic"), text: z.string().max(400), why: z.string().max(300).default("") })).max(30).default([]),
  answers: z.array(z.object({ gap: z.object({ section: z.string().max(60).default(""), fact: z.string().max(160) }), answer: z.string().max(1200) })).max(40).default([]),
  missing: z.array(z.object({ section: z.string().max(60).default(""), fact: z.string().max(160), ifMissing: z.enum(["hide", "placeholder", "swap"]).catch("hide") })).max(40).default([]),
});

/** What the form holds, as the brief the index is written from (the same mapping for reading, researching and building). */
const briefOf = (form: Record<string, string | string[]>): FormBrief => {
  const f = (k: string) => { const v = form[k]; return Array.isArray(v) ? v.join("\n") : (v ?? ""); };
  return { name: f("name"), kind: f("purpose"), about: f("about"), audience: f("audience"), services: f("services"), pains: f("pains"), different: f("different"), limits: f("limits"), phone: f("phone"), email: f("email"), whatsapp: f("whatsapp"), address: f("address"), social: f("social"), language: f("language"), tone: f("tone"), color: f("color"), goals: Array.isArray(form.goals) ? form.goals : [], notes: f("extra") };
};

/** Reads a product index file (docs/product-index-template.md) or a homepage HTML file: what was understood, what is missing, the form values it
    fills and any conflict with what was typed. For HTML the index text it made is returned too, so the form keeps that (not the raw page). No AI. */
export const POST = admin(async (req, _c, user) => {
  const d = body.parse(await req.json());
  if (d.action === "research") {
    const b = briefOf(d.form);
    if (b.name.trim().length < 2 || b.kind.trim().length < 2 || b.about.trim().length < 10) return fail("Fill in the purpose, the name and what you do first: the research starts from them.", 422);
    if (!hasAiKey()) return fail("The research needs the AI: add ANTHROPIC_API_KEY (or GEMINI_API_KEY) to the backend settings.", 422);
    if (await hit(`index-research:${user.id}`, 12, 3_600_000)) return fail("Limit reached: 12 researches per hour. Try again later.", 429);
    const existing = isProductIndex(d.text) ? d.text : (typeof d.form.existing === "string" ? d.form.existing : "");
    return json(await researchIndex(b, existing));
  }
  if (d.action === "apply") {
    if (!isProductIndex(d.base)) return fail("Research the index first: there is no index to add the answers to.", 422);
    const text = applyResearch({ base: d.base, research: d.research, accepted: d.accepted, answers: d.answers, missing: d.missing });
    const r = parseProductIndex(text);
    return json({ indexText: text, understood: r.understood, missing: r.missing, warnings: r.warnings, fill: indexFormFill(r.index) });
  }
  const html = /^\s*(<!doctype html|<html|<head|<body)/i.test(d.text) || /\.html?$/i.test(d.fileName);
  let text = d.text; let notes: string[] = [];
  if (d.fromForm) {
    const f = (k: string) => { const v = d.form[k]; return Array.isArray(v) ? v.join("\n") : (v ?? ""); };
    if (f("name").trim().length < 2 || f("purpose").trim().length < 2 || f("about").trim().length < 10) return fail("Fill in the purpose, the name and what you do first.", 422);
    const goals = Array.isArray(d.form.goals) ? d.form.goals : [];
    const pasted = isProductIndex(f("existing")) ? "" : f("existing");
    text = indexFromForm({ ...briefOf(d.form), goals }, pasted);
    notes = ["Made from your form. Download it, add services with prices, times and places, and what your photos show, then upload it again for a fuller site."];
  }
  else if (d.text.length < 20) return fail("Upload a product index or your homepage, or make the index from the form.", 422);
  if (html) { const r = indexDraftFromHtml(d.text, d.fileName || "your page"); text = r.text; notes = r.notes; }
  else if (d.text.length > 40_000) return fail("The product index is longer than 40,000 characters. Shorten it, or move long lists into fewer lines.", 422);
  if (!isProductIndex(text)) return fail('This is not a product index or an HTML page: the file must start with "# PRODUCT INDEX" (download the template) or be your homepage saved as .html.', 422);
  const r = parseProductIndex(text); const fill = indexFormFill(r.index);
  const same = (a: string | string[], b: string | string[]) => JSON.stringify(Array.isArray(a) ? [...a].sort() : a.trim().toLowerCase()) === JSON.stringify(Array.isArray(b) ? [...b].sort() : String(b).trim().toLowerCase());
  const conflicts: { field: string; form: string; index: string }[] = [];
  for (const [k, v] of Object.entries(fill)) {
    const had = d.form[k]; const typed = Array.isArray(had) ? had.length > 0 : !!had?.trim();
    if (typed && k !== "color" && k !== "tone" && k !== "language" && !same(had!, v)) conflicts.push({ field: k, form: Array.isArray(had) ? had.join(", ") : had!, index: Array.isArray(v) ? v.join(", ") : v });
  }
  const t = r.index.theme;
  return json({
    understood: r.understood, missing: r.missing, warnings: [...notes, ...r.warnings], fill, conflicts, screens: r.index.screens.map((s) => s.name),
    fromHtml: html, indexText: text, skills: r.index.skills, service: r.index.service,
    theme: { colours: t.colours, headingFont: t.headingFont, radius: t.radius, motion: t.motion },
  });
}, { superOnly: true });
