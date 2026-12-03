import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { DraftFile } from "@/db/schema";
import { htmlPages } from "./pagemanager";
import { openBrowser, withServedSite } from "./rendercheck";
import { readBlueprint, type Blueprint, type BpSection } from "./refblueprint";

/* THE FINAL CHECK: run once more, on its own, after the build and its review are done, in a real browser. It looks at what a visitor gets, not at
   the files: at phone, tablet and desktop width nothing may scroll sideways, text must stay readable and controls large enough to tap; every
   picture must load; content that animates in must really appear when scrolled to; and with "reduce motion" on, nothing may stay hidden.
   The same functions are the agent's test_responsive and test_motion tools, so the agent can fix what this check would fail. */

export type QaCheck = { id: string; group: "Responsive" | "Motion" | "Pictures"; status: "ok" | "warn" | "fail"; label: string; detail: string };
export type QaResult = { available: boolean; checks: QaCheck[]; text: string };

const WIDTHS = [390, 768, 1440];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page: what is too wide, too small to read or to tap, and which pictures failed. */
const LAYOUT = `(function(W){var out={wide:[],small:0,smallEx:'',taps:[],broken:[],sw:Math.max(document.documentElement.scrollWidth,document.body?document.body.scrollWidth:0)};
function vis(e){var r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&parseFloat(s.opacity)>0.05}
function sec(e){var x=e.closest('section,footer,header');if(!x)return '';while(x.parentElement&&x.parentElement.closest('section'))x=x.parentElement.closest('section');var h=x.querySelector('h1,h2,h3');return '['+(x.tagName==='FOOTER'?'Footer':x.tagName==='HEADER'?'Header':(h?(h.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40):'section'))+'] '}
function name(e){return sec(e)+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'')}
var all=[].slice.call(document.querySelectorAll('body *'));
all.forEach(function(e){if(!vis(e))return;var r=e.getBoundingClientRect();
  // an element past the right edge that is not inside something that clips it (a marquee track or a slider clips on purpose)
  if(r.right>W+2&&r.width<4000){var p=e.parentElement,clipped=false;while(p&&p!==document.body){var o=getComputedStyle(p).overflowX;if(o==='hidden'||o==='clip'||o==='auto'||o==='scroll'){clipped=true;break}p=p.parentElement}if(!clipped&&out.wide.length<5&&!e.closest('[aria-hidden=true]'))out.wide.push(name(e)+' ('+Math.round(r.right)+'px)')}
  var t=[].some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim().length>2});
  if(t){var fs=parseFloat(getComputedStyle(e).fontSize);if(fs<11.5&&!e.closest('[aria-hidden=true],.ui-sample,.ui-window,.window,[role=img]')){out.small++;if(!out.smallEx)out.smallEx=name(e)+' '+fs+'px'}}});
if(W<600)[].slice.call(document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=tab]')).forEach(function(e){if(!vis(e)||e.closest('p,li p,[aria-hidden=true]'))return;var r=e.getBoundingClientRect();if((r.height<32||r.width<32)&&out.taps.length<6)out.taps.push(name(e)+' '+Math.round(r.width)+'x'+Math.round(r.height))});
[].slice.call(document.images).forEach(function(i){if(i.complete&&i.naturalWidth===0&&out.broken.length<6)out.broken.push(i.getAttribute('src')||'(no src)')});
return out})`;

/** Runs in the page: elements meant to animate in, and how many are still invisible. */
const HIDDEN = `(function(){var sel='[data-reveal],[data-stagger]>*,[data-split],[data-splitting]';var els=[].slice.call(document.querySelectorAll(sel));
var hidden=els.filter(function(e){var s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>0&&(parseFloat(s.opacity)<0.1||s.visibility==='hidden')});
return {total:els.length,hidden:hidden.length,ex:hidden.slice(0,4).map(function(e){var x=e.closest('section,footer,header');while(x&&x.parentElement&&x.parentElement.closest('section'))x=x.parentElement.closest('section');var h=x&&x.querySelector('h1,h2,h3');return '['+(h?(h.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40):'section')+'] '+e.tagName.toLowerCase()+'.'+String(e.className||'').split(' ')[0]+' "'+(e.textContent||'').trim().slice(0,30)+'"'}),
anims:document.getAnimations?document.getAnimations().length:0,kit:document.documentElement.classList.contains('js'),
moving:[].slice.call(document.querySelectorAll('[data-marquee],[data-typing],[data-flow],[data-orbit],[data-scramble],[data-stepper],[data-tabs],canvas[data-art],[data-count],[data-dots],[data-bar]')).length}})()`;

/** Runs in the page: scrolls half a screen at a time and lists the screens where nothing is visible: no text, picture, video, drawing or
    background picture in view (a pinned band whose content scrolled away, a huge padding, an empty colour block). */
const EMPTY = `(async function(){var out=[],H=document.documentElement.scrollHeight,vh=innerHeight;
function shows(e){if(e.checkVisibility&&!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;var s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)<0.05)return false;
  var tag=e.tagName.toUpperCase();if(/^(IMG|VIDEO|CANVAS|SVG|PICTURE|IFRAME|INPUT|TEXTAREA|SELECT)$/.test(tag))return true;
  if(s.backgroundImage&&s.backgroundImage!=='none'&&!/gradient/.test(s.backgroundImage))return true;
  return [].some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim().length>1})}
function fixedTop(e){var x=e.closest('header');if(!x)return false;var p=getComputedStyle(x).position;return p==='fixed'||p==='sticky'}
var all=[].slice.call(document.querySelectorAll('body *')).filter(function(e){return !fixedTop(e)&&!e.closest('[aria-hidden=true]')});
for(var y=0;y+vh*0.8<=H;y+=Math.round(vh*0.5)){scrollTo(0,y);await new Promise(function(r){setTimeout(r,160)});
  var hit=all.some(function(e){var r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<vh*0.08||r.top>vh*0.92||r.right<0||r.left>innerWidth)return false;return shows(e)});
  if(!hit){var at=document.elementFromPoint(innerWidth/2,vh/2),sec=at&&at.closest('section,footer,main>div');var h=sec&&sec.querySelector('h1,h2,h3');
    out.push({y:y,where:h?(h.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40):(sec?sec.tagName.toLowerCase()+(typeof sec.className==='string'&&sec.className.trim()?'.'+sec.className.trim().split(/\\s+/)[0]:''):'page')})}}
return {empty:out.slice(0,6),n:out.length}})()`;

export async function finalQA(files: DraftFile[], o: { only?: "responsive" | "motion"; pages?: number; ref?: Blueprint } = {}): Promise<QaResult> {
  let siteBp: Blueprint | null = null;
  const pages = htmlPages(files).map((p) => p.path).slice(0, o.pages ?? 5);
  const checks: QaCheck[] = []; const add = (c: QaCheck) => checks.push(c);
  if (!pages.length) return { available: true, checks, text: "There is no page to check." };
  const dir = await mkdtemp(join(tmpdir(), "elanstercms-qa-"));
  const b = await openBrowser(join(dir, "p"), false);
  if (!b) { await rm(dir, { recursive: true, force: true }).catch(() => {}); return { available: false, checks, text: "No browser is installed on this server, so the final check could not run." }; }
  const { cdp, sessionId: s } = b; const T = 20_000;
  const ev = async <V>(expression: string) => ((await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, s, T)) as { result?: { value?: V } }).result?.value;
  const open = async (url: string, w: number, reduce = false) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 600 }, s, T);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }, s, T);
    const loaded = new Promise<void>((r) => { const off = cdp.on("Page.loadEventFired", () => { off(); r(); }); setTimeout(() => { off(); r(); }, 15_000); });
    await cdp.send("Page.navigate", { url }, s, T); await loaded; await wait(900);
  };
  const scrollThrough = () => ev(`(async function(){var H=document.documentElement.scrollHeight;for(var y=0;y<=H;y+=Math.round(innerHeight*0.6)){scrollTo(0,y);await new Promise(function(r){setTimeout(r,140)})}await new Promise(function(r){setTimeout(r,900)});return H})()`);
  try {
    await withServedSite(files, async (base) => {
      for (const page of pages) {
        const url = `${base}/${page}`;
        if (!siteBp && o.only === undefined) siteBp = (await readBlueprint(b, url, "site").catch(() => null))?.bp ?? null;
        if (o.only !== "motion") for (const w of WIDTHS) {
          await open(url, w); await scrollThrough();
          const r = await ev<{ wide: string[]; small: number; smallEx: string; taps: string[]; broken: string[]; sw: number }>(`${LAYOUT}(${w})`);
          if (!r) continue;
          const sideways = r.sw > w + 2;
          add({ id: `qa-wide-${w}`, group: "Responsive", status: sideways ? "fail" : r.wide.length ? "warn" : "ok", label: `${page} at ${w}px: nothing wider than the screen`, detail: sideways ? `The page is ${r.sw}px wide on a ${w}px screen, so it scrolls sideways. Too wide: ${r.wide.join(", ") || "an element that is clipped late"}.` : r.wide.length ? `Past the right edge (hidden, but check it): ${r.wide.join(", ")}.` : "Fits the screen." });
          if (r.small) add({ id: `qa-small-${w}`, group: "Responsive", status: w < 600 ? "warn" : "ok", label: `${page} at ${w}px: text large enough to read`, detail: `${r.small} text element(s) under 11.5px, e.g. ${r.smallEx}.` });
          if (w < 600) add({ id: "qa-taps", group: "Responsive", status: r.taps.length ? "warn" : "ok", label: `${page} on a phone: controls large enough to tap`, detail: r.taps.length ? `Smaller than 32px: ${r.taps.join(", ")}. Give them at least 40px of height.` : "Every link and button is large enough." });
          if (w === 1440) add({ id: "qa-pictures", group: "Pictures", status: r.broken.length ? "fail" : "ok", label: `${page}: every picture loads`, detail: r.broken.length ? `Broken: ${r.broken.join(", ")}.` : "All pictures load." });
        }
        if (o.only !== "responsive") {
          await open(url, 1440);
          const before = await ev<{ total: number; hidden: number }>(HIDDEN);
          await scrollThrough();
          const after = await ev<{ total: number; hidden: number; ex: string[]; anims: number; kit: boolean; moving: number }>(HIDDEN);
          if (after) {
            add({ id: "qa-reveal", group: "Motion", status: after.hidden ? "fail" : "ok", label: `${page}: everything that animates in really appears`, detail: after.hidden ? `${after.hidden} of ${after.total} element(s) stay invisible after scrolling past them, e.g. ${after.ex.join("; ")}.` : `${after.total} animated element(s), all visible after scrolling${before?.hidden ? ` (${before.hidden} were waiting below the first screen)` : ""}.` });
            add({ id: "qa-alive", group: "Motion", status: after.total + after.moving === 0 ? "warn" : "ok", label: `${page}: the page has motion`, detail: after.total + after.moving === 0 ? "Nothing on the page animates." : `${after.total} entrance(s), ${after.moving} moving part(s) (marquees, typing, flows, tabs, art...), ${after.anims} animation(s) running at the end.` });
          }
          const gap = await ev<{ empty: { y: number; where: string }[]; n: number }>(EMPTY);
          if (gap) add({ id: "qa-empty", group: "Responsive", status: gap.n ? "fail" : "ok", label: `${page}: no empty screens while scrolling`,
            detail: gap.n ? `${gap.n} scroll position(s) at 1440px show nothing at all (no text, picture or background picture), e.g. ${gap.empty.map((e) => `at ${e.y}px [${e.where}] empty`).join(", ")}. A pinned or sticky band whose content scrolled away, a very tall empty block or a picture that did not load leaves a blank screen: make the band no taller than its content, or keep its content in view while it is pinned.` : "Every screen shows something." });
          await open(url, 1440, true);
          const calm = await ev<{ total: number; hidden: number; ex: string[] }>(HIDDEN);
          if (calm) add({ id: "qa-reduced", group: "Motion", status: calm.hidden ? "fail" : "ok", label: `${page}: with "reduce motion" on, nothing stays hidden`, detail: calm.hidden ? `${calm.hidden} element(s) are invisible without scrolling for a visitor who turned motion off, e.g. ${calm.ex.join("; ")}.` : "Everything is visible at once when motion is reduced." });
        }
      }
    });
  } catch (e) { add({ id: "qa-error", group: "Responsive", status: "warn", label: "The final check could not finish", detail: (e as Error).message }); }
  finally { await b.close().catch(() => {}); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
  const bad = checks.filter((c) => c.status !== "ok");
  const bySection = siteBp ? sectionReport(siteBp, checks, o.ref) : "";
  const text = `FINAL CHECK (${pages.length} page(s), phone 390 / tablet 768 / desktop 1440, motion and reduced motion): ${checks.length - bad.length} of ${checks.length} ok.${bad.length ? "\n" + bad.map((c) => `- [${c.status}] ${c.label}: ${c.detail}`).join("\n") : ""}${bySection ? `\n\n${bySection}` : ""}`;
  return { available: true, checks, text };
}

/** What kinds of component a section has, read from its blueprint line (the same words for the reference and the site). */
export function kindsOf(x: BpSection): string[] {
  const all = [...x.controls, ...x.media, ...x.motion].join(" ").toLowerCase(); const k: string[] = [];
  if (/\btabs?\b/.test(all)) k.push("tabs"); if (/accordion/.test(all)) k.push("accordion"); if (/marquee/.test(all)) k.push("moving strip");
  if (/slider|carousel/.test(all)) k.push("slider"); if (/toggle|radio/.test(all)) k.push("toggle"); if (/form with/.test(all)) k.push("form");
  if (/phone/.test(all)) k.push("phone mock-up"); if (/floating card/.test(all)) k.push("floating cards"); if (/sticky/.test(all)) k.push("sticky part");
  if (/canvas/.test(all)) k.push("drawn art"); if (/ticked list/.test(all)) k.push("ticks"); if (x.groups.some((g) => g.n >= 3)) k.push("card row");
  if (x.dark) k.push("dark band");
  return k;
}

/** The final check read section by section: what each section of the site holds and what was found in it, then what the reference has that the site lacks. */
export function sectionReport(site: Blueprint, checks: QaCheck[], ref?: Blueprint): string {
  // each finding is a list of "[Section heading] element ..." items: every item goes to its own section, tagged with what kind of finding it is
  const items: { sec: string; what: string }[] = [];
  for (const c of checks.filter((x) => x.status !== "ok")) {
    const kind = c.id.startsWith("qa-wide") ? `too wide at ${c.id.split("-").pop()}px` : c.id.startsWith("qa-small") ? `small text at ${c.id.split("-").pop()}px` : c.id === "qa-taps" ? "too small to tap on a phone" : c.id === "qa-empty" ? "empty screen" : c.id === "qa-reveal" ? "stays invisible" : c.id === "qa-reduced" ? "hidden with reduced motion" : c.id === "qa-pictures" ? "broken picture" : c.label;
    for (const m of c.detail.matchAll(/\[([^\]]+)\]\s*([^,;|]+)/g)) items.push({ sec: m[1], what: `${kind}: ${m[2].trim().slice(0, 60)}` });
  }
  const lines = site.sections.map((x) => {
    const h = x.heading?.text ?? "section"; const key = h.slice(0, 40);
    const mine = items.filter((it) => it.sec === key).map((it) => it.what);
    return `S${x.i} "${h.slice(0, 60)}"${x.dark ? " (dark)" : ""}: ${kindsOf(x).join(", ") || "text"}. ${mine.length ? "FOUND: " + [...new Set(mine)].join("; ") : "nothing wrong found"}.`;
  });
  const foot = items.filter((it) => it.sec === "Footer" || it.sec === "Header").map((it) => `${it.sec} - ${it.what}`);
  const loose = items.filter((it) => it.sec === "section").map((it) => it.what);
  const out = [`SECTION BY SECTION (${site.sections.length} sections)`, ...lines, ...(foot.length ? [`Header and footer: FOUND: ${[...new Set(foot)].join("; ")}.`] : []), ...(loose.length ? [`Outside a titled section: ${[...new Set(loose)].join("; ")}.`] : [])];
  if (ref?.sections.length) {
    const count = (bp: Blueprint) => { const m = new Map<string, number>(); for (const x of bp.sections) for (const k of kindsOf(x)) m.set(k, (m.get(k) ?? 0) + 1); return m; };
    const r = count(ref), m = count(site); const gaps: string[] = [];
    if (site.sections.length < ref.sections.length) gaps.push(`${ref.sections.length - site.sections.length} fewer section(s) than the reference (${ref.sections.length})`);
    for (const [k, n] of r) if ((m.get(k) ?? 0) < n) gaps.push(`${k}: reference ${n}, site ${m.get(k) ?? 0}`);
    out.push("", `AGAINST THE REFERENCE: ${gaps.length ? "missing or fewer: " + gaps.join("; ") : "every kind of component the reference has is in the site"}.`);
  }
  return out.join("\n");
}
