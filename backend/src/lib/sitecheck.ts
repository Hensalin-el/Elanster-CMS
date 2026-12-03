import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { z } from "zod";
import type { DraftFile } from "@/db/schema";
import type { briefSchema } from "./aibrief";
import { pictureUses } from "./uniquepictures";
import { htmlPages, resolveLink } from "./pagemanager";
import { imageSlots } from "./draftassets";
import { strayTints } from "./straytint";
import { missingFiles } from "./clonerepair";
import { brandCheck, contrastIssues } from "./brand";
import { contactCheck } from "./contactbind";
import { designChecks } from "./designcheck";
import { sectionChecks } from "./sectioncheck";

/* The full check ("probe") of a draft: facts counted from its own files, no AI and no tokens. It answers the questions a client asks before publishing:
   does every page have its basics, do all links work, does it work on a phone, is it alive (animation), is the client's brand actually used, is the
   text readable, do the phones and emails belong to the client, and is anything left over from a template. Each line says ok, warn or fail and what to do. */

type Brief = z.infer<typeof briefSchema>;
export type Check = { id: string; group: "Pages" | "Links and pictures" | "Phones" | "Animation" | "Content" | "Design" | "Rendered"; status: "ok" | "warn" | "fail"; label: string; detail: string };
const isEl = (n: AnyNode): n is Element => n.type === "tag";
const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const all = (n: AnyNode[], name: string, out: Element[] = []): Element[] => { for (const c of n) { if (!isEl(c)) continue; if (c.name === name) out.push(c); all(c.children, name, out); } return out; };
const textOf = (n: AnyNode): string => (n.type === "text" ? (n as unknown as { data: string }).data : isEl(n) && !/^(script|style|svg)$/.test(n.name) ? n.children.map(textOf).join(" ") : "");
const list = (a: string[], n = 4) => a.slice(0, n).join(", ") + (a.length > n ? ` and ${a.length - n} more` : "");

export function probeSite(files: DraftFile[], brief?: Partial<Pick<Brief, "color" | "phone" | "email" | "whatsapp" | "address" | "social" | "kind">>): Check[] {
  const out: Check[] = []; const pages = htmlPages(files); const have = new Set(files.map((f) => f.path));
  const add = (id: string, group: Check["group"], status: Check["status"], label: string, detail: string) => out.push({ id, group, status, label, detail });
  const docs = pages.map((f) => ({ f, doc: parseDocument(f.content) }));

  // Pages
  const noH1 = docs.filter(({ doc }) => all(doc.children, "h1").length !== 1).map(({ f }) => f.path);
  add("h1", "Pages", noH1.length ? "warn" : "ok", "One main heading on every page", noH1.length ? `Check ${list(noH1)}: each page needs exactly one h1.` : "Every page has exactly one main heading.");
  const noTitle = docs.filter(({ f }) => !/<title[^>]*>\s*\S/.test(f.content)).map(({ f }) => f.path);
  add("title", "Pages", noTitle.length ? "fail" : "ok", "Page titles", noTitle.length ? `Missing on ${list(noTitle)}. Add one in Pages > Details.` : "Every page has a title.");
  const noDesc = docs.filter(({ f }) => !/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i.test(f.content)).map(({ f }) => f.path);
  add("desc", "Pages", noDesc.length ? "warn" : "ok", "Descriptions for search results", noDesc.length ? `Missing or very short on ${list(noDesc)}. Add them in Pages > Details.` : "Every page has a description.");
  const lost = new Set(missingFiles(files));
  add("files", "Pages", lost.size ? "fail" : "ok", "Styles, scripts and pictures the pages need", lost.size ? `${lost.size} file(s) are missing (${list([...lost], 3)}), so the pages look broken or have empty picture spots.` : "Every style, script and picture the pages use is present.");
  const noLang = docs.filter(({ f }) => !/<html[^>]+lang=/i.test(f.content)).map(({ f }) => f.path);
  add("lang", "Pages", noLang.length ? "warn" : "ok", "Page language", noLang.length ? `No language set on ${list(noLang)}.` : "The language is set on every page.");

  // Links and pictures
  const broken: string[] = []; let hash = 0;
  for (const { f, doc } of docs) for (const a of all(doc.children, "a")) {
    const h = a.attribs.href; if (h === undefined) continue; if (h === "#" || h === "") { hash++; continue; }
    const t = resolveLink(f.path, h, have); if (t && !have.has(t)) broken.push(`${f.path} → ${h}`);
  }
  add("links", "Links and pictures", broken.length ? "fail" : "ok", "Links to pages", broken.length ? `${broken.length} link(s) go nowhere: ${list(broken, 3)}.` : "Every link to a page of the site works.");
  add("hash", "Links and pictures", hash ? "warn" : "ok", "Empty links", hash ? `${hash} link(s) go to “#” and do nothing. Point them to a page or remove them.` : "No empty links.");
  const missing: string[] = []; let noAlt = 0, imgs = 0;
  for (const { f, doc } of docs) for (const i of all(doc.children, "img")) {
    imgs++; if (i.attribs.alt === undefined) noAlt++;
    const src = i.attribs.src; if (src && !/^(https?:|data:|\/\/)/i.test(src)) { const t = resolveLink(f.path, src, have); if (t && !have.has(t)) missing.push(`${f.path}: ${src}`); }
  }
  add("img-missing", "Links and pictures", missing.length ? "fail" : "ok", "Picture files exist", missing.length ? `${missing.length} picture(s) are missing: ${list(missing, 3)}.` : `All ${imgs} pictures are found.`);
  add("alt", "Links and pictures", noAlt ? "warn" : "ok", "Alternative text on pictures", noAlt ? `${noAlt} picture(s) have no alt text. Click a picture and fill “Alternative text”.` : "Every picture has alt text.");
  const slots = imageSlots(files, { raster: true }).length;
  add("frames", "Links and pictures", files.some((f) => /^images\/photo-frame/.test(f.path)) ? "warn" : "ok", "Real pictures", files.some((f) => /^images\/photo-frame/.test(f.path)) ? "Some pictures are plain frames. Click one to upload your own or make one with AI." : `${slots} picture(s) in use.`);

  // Phones
  const noView = docs.filter(({ f }) => !/<meta[^>]+name=["']viewport["']/i.test(f.content)).map(({ f }) => f.path);
  add("viewport", "Phones", noView.length ? "fail" : "ok", "Phone scaling tag", noView.length ? `Missing on ${list(noView)}. Without it phones show a tiny desktop page.` : "Every page scales to the phone screen.");
  const css = files.filter((f) => !f.b64 && /\.css$/i.test(f.path)).map((f) => f.content).join("\n") + docs.map(({ f }) => (f.content.match(/<style[^>]*>[\s\S]*?<\/style>/gi) ?? []).join("\n")).join("\n");
  const mq = (css.match(/@media[^{]*(max|min)-width/gi) ?? []).length; const hasCqOrClamp = /clamp\(|@container|auto-fit|auto-fill/.test(css);
  add("mq", "Phones", mq || hasCqOrClamp ? "ok" : "warn", "Phone-size layout rules", mq ? `${mq} breakpoint rule(s) found.` : hasCqOrClamp ? "The layout adapts with fluid sizes." : "No rules for small screens were found. The page may look cramped on a phone.");
  // a fixed width or min-width (never a max-width, which can only make a box narrower and never pushes the page sideways)
  const wide = docs.filter(({ f }) => /style=["'][^"']*(?<![\w-])(?:min-)?width\s*:\s*(?:[5-9]\d\d|\d{4,})px/i.test(f.content)).map(({ f }) => f.path);
  // A row of cards that scrolls sideways with a bare browser scrollbar looks unfinished: it should be the motion kit's carousel (arrows, dots,
  // swipe). Rows of a table may scroll on a phone; those are left alone.
  const scrollCls = new Set([...css.matchAll(/\.([\w-]+)\s*\{[^}]*overflow-x\s*:\s*(?:auto|scroll)/gi)].map((m) => m[1]).filter((c) => !/^ui-carousel/.test(c)));
  const bare = docs.filter(({ f }) => [...f.content.matchAll(/<(div|ul|ol)\b([^>]*)>/gi)].some((m) => {
    const a = m[2]; if (/data-carousel|ui-carousel/.test(a)) return false;
    const cls = (a.match(/class=["']([^"']*)["']/i)?.[1] ?? "").split(/\s+/);
    const inline = /style=["'][^"']*overflow-x\s*:\s*(?:auto|scroll)/i.test(a) && /display\s*:\s*flex/i.test(a);
    if (!inline && !cls.some((c) => scrollCls.has(c))) return false;
    return !/<table\b/i.test(f.content.slice(m.index!, m.index! + 600));
  })).map(({ f }) => f.path);
  add("carousel", "Phones", bare.length ? "warn" : "ok", "Rows of cards are carousels", bare.length ? `${list(bare)} have a row of cards that scrolls sideways with a bare scrollbar. Make it a carousel: <div class="ui-carousel" data-carousel aria-label="…"><ul class="ui-carousel-track"><li>card</li>…</ul></div> (the motion kit adds arrows, dots and swipe) and remove the row's own overflow-x rule.` : "No bare scrolling rows.");
  add("fixed", "Phones", wide.length ? "warn" : "ok", "No fixed wide boxes", wide.length ? `${list(wide)} set a fixed width over 500px, which can push the page sideways on a phone.` : "No fixed wide boxes found.");

  // Animation
  const js = files.filter((f) => !f.b64 && /\.js$/i.test(f.path)).map((f) => f.content).join("\n") + docs.map(({ f }) => (f.content.match(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi) ?? []).join("\n")).join("\n");
  const kf = (css.match(/@keyframes/g) ?? []).length, tr = (css.match(/transition\s*:/g) ?? []).length, io = /IntersectionObserver/.test(js), scrollJs = /addEventListener\(\s*["']scroll["']|requestAnimationFrame/.test(js), lib = /gsap|ScrollTrigger|AOS\.init|lottie|anime\(|Webflow\.require|data-w-id|framer-motion|\bmotion\b/i.test(js + " " + docs.map(({ f }) => f.content).join(" "));
  const moving = kf + tr > 0 || io || lib;
  add("alive", "Animation", moving ? "ok" : "fail", "The site moves", moving ? `${kf} keyframe animation(s), ${tr} transition(s)${io ? ", scroll reveals" : ""}${lib ? ", animation library or platform runtime" : ""}.` : "No animation was found: the site is static. Use Page > “Full check and polish” to add the motion system.");
  add("reveal", "Animation", io || lib ? "ok" : "warn", "Scroll reveals", io || lib ? "Elements animate in as they scroll into view." : "Nothing animates on scroll. Sections just appear.");
  add("parallax", "Animation", scrollJs || /animation-timeline|scroll-timeline/.test(css) || lib ? "ok" : "warn", "Scroll-linked motion", scrollJs || lib ? "Scroll-linked motion exists (parallax, header changes or similar)." : "No scroll-linked motion (parallax, a header that reacts).");
  add("hover", "Animation", /:hover/.test(css) && tr ? "ok" : "warn", "Hover and press feedback", /:hover/.test(css) && tr ? "Buttons and links respond to the pointer." : "Buttons and cards do not react to the pointer.");
  add("reduced", "Animation", !moving || /prefers-reduced-motion/.test(css + js) ? "ok" : "warn", "Reduced motion", !moving || /prefers-reduced-motion/.test(css + js) ? "People who ask for less motion are respected." : "No prefers-reduced-motion rule. Add one so motion can be switched off.");

  // Content left over
  const body = docs.map(({ f, doc }) => ({ f, text: flat(textOf(all(doc.children, "body")[0] ?? doc)) }));
  const lorem = body.filter((b) => /lorem ipsum|dolor sit amet/i.test(b.text)).map((b) => b.f.path);
  add("lorem", "Content", lorem.length ? "fail" : "ok", "No filler text", lorem.length ? `Filler text (lorem ipsum) on ${list(lorem)}.` : "No filler text found.");
  const brackets = body.filter((b) => /\[[A-Za-z][^\]]{1,40}\]/.test(b.text)).map((b) => b.f.path);
  add("brackets", "Content", brackets.length ? "warn" : "ok", "No [placeholders]", brackets.length ? `Text in square brackets on ${list(brackets)}. Replace it with the real detail.` : "No bracketed placeholders.");
  const template = body.filter((b) => /(buy template|made in (framer|webflow)|themeforest|envato|lorem)/i.test(b.text)).map((b) => b.f.path);
  add("template", "Content", template.length ? "fail" : "ok", "Nothing left from a template", template.length ? `Template wording found on ${list(template)}.` : "No template wording found.");
  const slop = body.filter((b) => /(welcome to\b|elevate your|unlock the|seamless|journey of|in today's fast)/i.test(b.text)).map((b) => b.f.path);
  add("slop", "Content", slop.length ? "warn" : "ok", "Plain wording", slop.length ? `Stock phrases on ${list(slop)}. “Full check and polish” rewrites them.` : "No stock phrases found.");
  // a counter that counts up to 18420 reads badly and breaks the rule that numbers carry thousands separators
  const plain = body.filter((b) => /<[^>]+\bdata-count\b[^>]*>\s*[^<\d]*\d{4,}[^<]*</.test(b.f.content)).map((b) => b.f.path);
  add("counter-format", "Content", plain.length ? "warn" : "ok", "Big numbers have separators", plain.length ? `A counter shows 4 or more digits with no thousands separator on ${list(plain)} (write 18,420, not 18420).` : "Counters read well.");
  // a headline of more than about 9 words wraps to four lines on a laptop
  const longH1 = docs.filter(({ doc }) => all(doc.children, "h1").some((h) => flat(textOf(h)).split(" ").length > 9)).map(({ f }) => f.path);
  add("h1-long", "Design", longH1.length ? "warn" : "ok", "Short main headline", longH1.length ? `The main headline on ${list(longH1)} is longer than 9 words and will wrap to several lines. Shorten it.` : "Main headlines are short.");
  // one picture, one place: a photo shown twice on one website looks like filler
  const repeats = [...pictureUses(files)].filter(([, at]) => at.length > 1);
  add("repeat-img", "Content", repeats.length ? "warn" : "ok", "Every photo used once", repeats.length ? `${repeats.length} photo(s) appear more than once (${repeats.slice(0, 3).map(([p, at]) => `${p.split("/").pop()} on ${[...new Set(at)].join(", ")}`).join("; ")}). Give each place its own picture.` : "No photo is used twice.");

  // Design and contact: the client's colour is actually used, obvious contrast mistakes, and no reference phone/email/social left behind.
  if (brief?.color) { const b = brandCheck(files, brief.color); add("brand", "Design", b.status, "Brand colour", b.detail); }
  { const st = strayTints(files, brief?.color); add("stray-tint", "Design", st.stray.length ? "warn" : "ok", "Only the client colour family", st.stray.length ? `Background tint(s) ${st.stray.join(", ")} are far from the brand colour ${st.brand}; they look copied from the reference. Use a light tint of the brand colour or a neutral grey instead.` : "Light backgrounds stay in the brand colour family."); }
  const contrast = contrastIssues(files);
  add("contrast", "Design", contrast.length ? "warn" : "ok", "Text contrast",
    contrast.length ? `${contrast.length} rule(s) put text below the readable contrast (${list(contrast.map((c) => `${c.selector} ${c.ratio}:1`), 3)}). Light text on a light surface or dark on dark is the usual cause.` : "No obvious low-contrast text colours were found in the styles.");
  if (brief) { const c = contactCheck(files, brief); add("contacts", "Content", c.status, "Contact links are yours", c.detail); }
  // A software site must show its product, say what it costs, give a way to try it, and show proof. Missing pieces are named in plain words.
  if (brief?.kind && /saas|software|\bapp\b|platform|technology|\btech\b|startup|\bai\b/i.test(brief.kind)) {
    const home = pages.find((f) => /^index\.html?$/i.test(f.path))?.content ?? ""; const every = pages.map((f) => f.content).join("\n");
    const miss: string[] = [];
    if (!/(role="img"[^>]*aria-label="[^"]*(chart|dashboard|screen|product|app)|data-sample|<img\b[^>]*(screenshot|dashboard|product|interface|app-|ui-))/i.test(home)) miss.push("the home page does not show the product (add a Software & product section, or a real screenshot)");
    if (!/pricing|\bplans?\b|per month|\/ ?mo\b/i.test(every)) miss.push("no pricing or plans anywhere");
    if (!/(free trial|start free|get started|book a demo|request a demo|try it|sign up)/i.test(home)) miss.push("the home page has no way to try it (a demo or free-trial button)");
    if (!/(trusted by|customers|integrat|works with|testimonial|case stud)/i.test(home)) miss.push("no proof on the home page (customers, integrations or results)");
    add("software", "Content", miss.length ? "warn" : "ok", "A software site shows its product", miss.length ? `Gaps: ${miss.join("; ")}.` : "The product, a way to try it, pricing and proof are all there.");
  }
  out.push(...designChecks(files));   // the "AI look" signs: gradient text, glows, floating shapes, one card grid repeated, pills above headings, emoji icons
  out.push(...sectionChecks(files));  // the section rules that can be tested in code: navbar, hero, FAQ buttons, footer, vague buttons
  return out;
}
