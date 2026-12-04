import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assertPublicUrl } from "./netguard";
import { fontsReady, openBrowser } from "./rendercheck";
import { compareTimelines, recordTimeline, type Timeline } from "./motionrecord";

/* FRAME-BY-FRAME MOTION COMPARE. A page is replayed in a real browser the same way every time: open at 1440x900, then scroll to evenly spaced stops; right after each stop
   the page is sampled every 100 ms for about 1.5 seconds. For every visible element the opacity, the offset (translate) and the scale are recorded at each sample. An
   element that ends somewhere other than where it started (it faded in, rose, slid, scaled) is an ENTRANCE; for each one the side it came from, how far, whether it faded and
   how long it took to settle are derived. The summary per page (how many entrances of each kind, median distance, median time) is compared between the reference and the
   build, and every difference becomes a gap for the fix step. Structure and numbers only: never the reference's words, files or pictures. */

export type Kind = "up" | "down" | "left" | "right" | "scale" | "fade";
export type Entrance = { kind: Kind; dist: number; fade: boolean; ms: number };
export type MotionSummary = { stops: number; total: number; byKind: Partial<Record<Kind, { n: number; dist: number; ms: number }>>; /** what happens while scrolling, per section (motionrecord.ts) */ timeline?: Timeline | null };
export type MotionGap = { id: string; severity: "high" | "medium" | "low"; what: string; ref: string; mine: string; fix: string };

/** in-page: snapshot of the visible elements (ES5, never throws, writes nothing to the page except one marker attribute) */
export const SAMPLER = String.raw`(function(){var out=[];try{
var vw=innerWidth,vh=innerHeight,all=document.querySelectorAll('body *'),n=Math.min(all.length,3000),c=0;
for(var i=0;i<n&&c<260;i++){var e=all[i],r=e.getBoundingClientRect();
 if(r.width<24||r.height<10||r.bottom<0||r.top>vh||r.right<0||r.left>vw)continue;
 var tg=e.tagName;if(tg==='HTML'||tg==='BODY'||tg==='SCRIPT'||tg==='STYLE')continue;
 var own=0;for(var k=0;k<e.childNodes.length;k++){if(e.childNodes[k].nodeType===3&&e.childNodes[k].nodeValue.replace(/\s/g,'').length>1)own=1}
 if(!(own||tg==='IMG'||tg==='SVG'||tg==='svg'||tg==='CANVAS'||tg==='BUTTON'||tg==='A'&&e.children.length===0||e.children.length===0&&r.height>40))continue;
 var cs=getComputedStyle(e),op=parseFloat(cs.opacity),a=1,tx=0,ty=0,m=/matrix\(([^)]+)\)/.exec(cs.transform||'');
 if(m){var p=m[1].split(',');a=parseFloat(p[0]);tx=parseFloat(p[4]);ty=parseFloat(p[5])}else{var m3=/matrix3d\(([^)]+)\)/.exec(cs.transform||'');if(m3){var q=m3[1].split(',');a=parseFloat(q[0]);tx=parseFloat(q[12]);ty=parseFloat(q[13])}}
 var par=e.parentElement,po=1;for(var d=0;d<4&&par;d++){po*=parseFloat(getComputedStyle(par).opacity);par=par.parentElement}
 var key=e.getAttribute('data-md');if(!key){key='e'+i;e.setAttribute('data-md',key)}
 out.push([key,Math.round(op*po*100)/100,Math.round(tx),Math.round(ty),Math.round(a*100)/100,Math.round(r.top)]);c++}
}catch(err){}return out})()`;

type Snap = [string, number, number, number, number, number];

/** from samples taken over time, the entrances (pure, tested) */
export function entrancesFrom(samples: { t: number; els: Snap[] }[], seen: Set<string> = new Set()): Entrance[] {
  const byKey = new Map<string, { t: number; s: Snap }[]>();
  for (const sm of samples) for (const s of sm.els) { const a = byKey.get(s[0]) ?? []; a.push({ t: sm.t, s }); byKey.set(s[0], a); }
  const out: Entrance[] = [];
  for (const [key, arr] of byKey) {
    if (seen.has(key) || arr.length < 3) continue;
    const f = arr[0].s, l = arr[arr.length - 1].s;
    const dop = l[1] - f[1], dx = f[2] - l[2], dy = f[3] - l[3], dsc = f[4] - l[4];
    const moved = Math.abs(dx) > 6 || Math.abs(dy) > 6, scaled = Math.abs(dsc) > 0.05, faded = Math.abs(dop) > 0.2;
    if (!moved && !scaled && !faded) continue;
    // settle time: the first sample after which the element stays within 4% of its final state
    let settle = arr[arr.length - 1].t;
    for (let i = arr.length - 1; i >= 0; i--) { const s = arr[i].s; if (Math.abs(s[1] - l[1]) > 0.04 || Math.abs(s[3] - l[3]) > 2 || Math.abs(s[2] - l[2]) > 2 || Math.abs(s[4] - l[4]) > 0.02) break; settle = arr[i].t; }
    const kind: Kind = moved ? (Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? "down" : "up") : dx < 0 ? "left" : "right") : scaled ? "scale" : "fade";
    out.push({ kind, dist: Math.round(Math.max(Math.abs(dx), Math.abs(dy))), fade: faded, ms: Math.max(0, settle - arr[0].t) });
    seen.add(key);
  }
  return out;
}

const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

export function summarize(ents: Entrance[], stops: number): MotionSummary {
  const byKind: MotionSummary["byKind"] = {};
  for (const k of ["up", "down", "left", "right", "scale", "fade"] as Kind[]) {
    const e = ents.filter((x) => x.kind === k); if (e.length) byKind[k] = { n: e.length, dist: median(e.map((x) => x.dist)), ms: median(e.map((x) => x.ms)) };
  }
  return { stops, total: ents.length, byKind };
}

const WORD: Record<Kind, string> = { up: "drops in from above", down: "rises from below", left: "slides in from the left", right: "slides in from the right", scale: "scales in", fade: "only fades in" };
const ATTR: Record<Kind, string> = { up: 'data-from="up" data-dist="<px>"', down: 'data-from="down" data-dist="<px>"', left: 'data-from="left" data-dist="<px>"', right: 'data-from="right" data-dist="<px>"', scale: 'data-reveal="scale"', fade: 'data-reveal="fade"' };

export function compareMotion(ref: MotionSummary, mine: MotionSummary): MotionGap[] {
  const out: MotionGap[] = [];
  if (ref.total >= 3 && mine.total < ref.total * 0.35) out.push({ id: "compare-motion-amount", severity: "high", what: "Far fewer elements animate in than on the reference", ref: `${ref.total} entrances`, mine: `${mine.total} entrances`, fix: "Give headings, paragraphs, cards, pictures and buttons an entrance, as the reference does (data-from, data-reveal, data-stagger, data-words)." });
  for (const k of Object.keys(ref.byKind) as Kind[]) {
    const r = ref.byKind[k]!, m = mine.byKind[k];
    if (!m) { if (r.n >= 2) out.push({ id: `compare-motion-${k}-missing`, severity: "medium", what: `Nothing ${WORD[k]}, the reference does`, ref: `${r.n} element(s), about ${r.dist}px, ${r.ms}ms`, mine: "none", fix: `Give about ${r.n} elements this entrance: ${ATTR[k].replace("<px>", String(r.dist || 30))}.` }); continue; }
    if (r.dist >= 12 && (m.dist < r.dist * 0.6 || m.dist > r.dist * 1.6)) out.push({ id: `compare-motion-${k}-distance`, severity: "low", what: `The distance of the "${WORD[k]}" entrance is off`, ref: `${r.dist}px`, mine: `${m.dist}px`, fix: `Set data-dist to about ${r.dist} on the elements that ${WORD[k]}.` });
    if (r.ms >= 150 && (m.ms < r.ms * 0.6 || m.ms > r.ms * 1.6)) out.push({ id: `compare-motion-${k}-time`, severity: "low", what: `The speed of the "${WORD[k]}" entrance is off`, ref: `${r.ms}ms`, mine: `${m.ms}ms`, fix: `Set the duration to about ${r.ms}ms (data-dur or the kit's duration variable) for these elements.` });
  }
  if (ref.timeline && mine.timeline) out.push(...compareTimelines(ref.timeline, mine.timeline));
  for (const k of Object.keys(mine.byKind) as Kind[]) { const m = mine.byKind[k]!; if (!ref.byKind[k] && ref.total >= 3 && m.n / Math.max(1, mine.total) > 0.6) out.push({ id: `compare-motion-${k}-everywhere`, severity: "low", what: `Almost everything ${WORD[k]}, the reference mixes sides`, ref: Object.keys(ref.byKind).join(", "), mine: `${m.n} of ${mine.total}`, fix: "Vary the entrances like the reference: different sides and distances for different kinds of element." }); }
  return out;
}

/** replay a page in a real browser and summarise its entrances */
/** one retry: a browser that failed to start or load once must not silently switch the animation check off */
export async function measureMotion(url: string, o: { allowLocal?: boolean; stops?: number; timeline?: boolean } = {}): Promise<MotionSummary | null> {
  return (await measureOnce(url, o)) ?? (await measureOnce(url, o));
}

async function measureOnce(url: string, o: { allowLocal?: boolean; stops?: number; timeline?: boolean } = {}): Promise<MotionSummary | null> {
  try { const u = new URL(url); if (!o.allowLocal) { if (u.protocol !== "https:") return null; await assertPublicUrl(u, true); } } catch { return null; }
  const dir = await mkdtemp(join(tmpdir(), "elanstercms-motion-")); await mkdir(join(dir, "p"), { recursive: true });
  const b = await openBrowser(join(dir, "p"), true); if (!b) { await rm(dir, { recursive: true, force: true }).catch(() => {}); return null; }
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  try {
    const { cdp, sessionId } = b;
    const evalv = async <T>(expression: string): Promise<T | undefined> => ((await cdp.send("Runtime.evaluate", { expression, returnByValue: true }, sessionId)) as { result?: { value?: T } }).result?.value;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
    const loaded = new Promise<void>((r) => { const off = cdp.on("Page.loadEventFired", () => { off(); r(); }); setTimeout(() => { off(); r(); }, 20_000); });
    await cdp.send("Page.navigate", { url }, sessionId); await loaded; await fontsReady((m, p, s) => cdp.send(m, p, s), sessionId); await wait(2500);
    const height = (await evalv<number>("document.documentElement.scrollHeight")) ?? 900;
    const stops = Math.min(o.stops ?? 9, Math.max(2, Math.ceil((height - 900) / 700) + 1));
    const seen = new Set<string>(); const ents: Entrance[] = [];
    for (let i = 0; i < stops; i++) {
      const y = i === 0 ? 0 : Math.round(((height - 900) * i) / (stops - 1));
      const samples: { t: number; els: Snap[] }[] = [];
      if (i > 0) await evalv(`window.scrollTo(0,${y})`);
      const t0 = Date.now();
      for (let s = 0; s < 15; s++) { const els = (await evalv<Snap[]>(SAMPLER)) ?? []; samples.push({ t: Date.now() - t0, els }); await wait(90); }
      ents.push(...entrancesFrom(samples, seen));
    }
    const timeline = o.timeline === false ? null : await recordTimeline(evalv).catch(() => null);
    return { ...summarize(ents, stops), timeline };
  } catch { return null; } finally { await b.close(); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
