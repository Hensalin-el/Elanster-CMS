import type { DraftFile } from "@/db/schema";
import { evalInSite } from "./rendercheck";
import type { Check } from "./sitecheck";

/* The motion test: opens the BUILT site in a real browser, scrolls it from top to bottom the way a visitor does, and proves that what should move did move.
   Static checks can only see that animation code exists; this one sees elements that start hidden or offset and then arrive, words that fill with the scroll,
   shapes that glide against the page, and the dock that follows the sections. It runs the published page: the editor's Edit view pauses some motion on purpose
   (scrambled, typed and word-by-word text is switched off so it can be edited), so what the editor shows is calmer than this test and that is expected. */

const MOTION_EXPR = String.raw`(async function(){
var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return {reduced:true};
function st(e){var s=getComputedStyle(e),tx=0,ty=0,sc=1,tr=s.translate;if(tr&&tr!=='none'){var p=tr.split(/\s+/);tx=parseFloat(p[0])||0;ty=parseFloat(p[1])||0}
 var m=s.transform;if(m&&m!=='none'){var mm=/^matrix\(([^)]+)\)/.exec(m);if(mm){var a=mm[1].split(',');sc=parseFloat(a[0])||1;tx+=parseFloat(a[4])||0;ty+=parseFloat(a[5])||0}}
 return {tx:tx,ty:ty,sc:sc,op:parseFloat(s.opacity)}}
function away(s){return Math.abs(s.tx)>3||Math.abs(s.ty)>3||Math.abs(s.sc-1)>.02||s.op<.95}
var vh=innerHeight,h=document.documentElement.scrollHeight;
var marked=document.querySelectorAll('[data-reveal],[data-stagger],[data-from],[data-scrollwords],[data-poly],[data-drift],[data-parallax],[data-words],[data-count],[data-dock],[data-tilt],[data-marquee]').length;
var pre=[],all=document.querySelectorAll('body *');
for(var i=0;i<all.length&&i<3000&&pre.length<500;i++){var e=all[i];try{var r=e.getBoundingClientRect();if(r.width<16||r.height<10||r.top<vh*.9)continue;var s=st(e);if(away(s))pre.push({e:e,pre:s})}catch(x){}}
var sw=[].slice.call(document.querySelectorAll('.sw-w'));var swBefore=sw.filter(function(x){return parseFloat(getComputedStyle(x).opacity)>.9}).length;
var drift=[].slice.call(document.querySelectorAll('[data-drift],[data-parallax],.poly-s')).slice(0,20);var d0=drift.map(function(x){var s=st(x);return s.ty+'|'+getComputedStyle(x).getPropertyValue('--py')+getComputedStyle(x).getPropertyValue('--drift')});
var dockEl=document.querySelector('.dock-t'),dockTexts={};if(dockEl)dockTexts[dockEl.textContent]=1;
var step=Math.max(300,Math.round(vh*.7)),peak=0;
for(var y=0;y<=h;y+=step){scrollTo(0,y);await wait(330);if(dockEl)dockTexts[dockEl.textContent]=1;
 var cur=sw.filter(function(x){return parseFloat(getComputedStyle(x).opacity)>.9}).length;if(cur>peak)peak=cur}
await wait(900);
var sides={left:0,right:0,above:0,below:0,none:0},arrived=0;
pre.forEach(function(o){try{var s=st(o.e);if(away(s))return;arrived++;var dx=o.pre.tx,dy=o.pre.ty;if(Math.abs(dx)>=Math.abs(dy)&&Math.abs(dx)>3)sides[dx<0?'left':'right']++;else if(Math.abs(dy)>3)sides[dy<0?'above':'below']++;else sides.none++}catch(x){}});
var d1=drift.map(function(x){var s=st(x);return s.ty+'|'+getComputedStyle(x).getPropertyValue('--py')+getComputedStyle(x).getPropertyValue('--drift')});
var moved=0;for(var k=0;k<drift.length;k++)if(d0[k]!==d1[k])moved++;
scrollTo(0,0);
return {marked:marked,hidden:pre.length,arrived:arrived,sides:sides,sw:sw.length,swBefore:swBefore,swPeak:peak,drift:drift.length,driftMoved:moved,dockTexts:Object.keys(dockTexts).length,dock:!!dockEl,height:h}})()`;

type Result = { reduced?: boolean; marked: number; hidden: number; arrived: number; sides: Record<string, number>; sw: number; swBefore: number; swPeak: number; drift: number; driftMoved: number; dockTexts: number; dock: boolean; height: number };

/** Pure: turns what the browser measured into checks (kept separate so it can be tested without a browser). */
export function motionChecks(r: Result, want?: { entrances?: number }): Check[] {
  const out: Check[] = [];
  const mk = (id: string, status: Check["status"], label: string, detail: string) => out.push({ id, group: "Animation", status, label, detail });
  if (r.reduced) { mk("motion-test", "warn", "Motion test", "The browser reported reduced motion, so the motion test was skipped. Run it again with animations on."); return out; }
  const sidesUsed = Object.entries(r.sides).filter(([k, n]) => k !== "none" && n > 0);
  const sideText = sidesUsed.map(([k, n]) => `${n} from the ${k === "above" ? "top" : k === "below" ? "bottom" : k}`).join(", ");
  if (!r.hidden && !r.marked) mk("motion-enter", "fail", "Elements enter as you scroll", `Nothing below the first screen starts hidden or offset, and no element carries a motion attribute, so scrolling the page shows no entrance motion at all (page height ${r.height}px).`);
  else if (!r.hidden) mk("motion-enter", "fail", "Elements enter as you scroll", `${r.marked} element(s) carry motion attributes, but none of them starts hidden or offset below the first screen, so nothing visibly enters when scrolled to. Check that the kit's script runs (the page needs the js class) and that the elements are not already visible by their own styles.`);
  else {
    const ratio = r.arrived / r.hidden;
    mk("motion-enter", ratio >= 0.7 ? "ok" : ratio >= 0.4 ? "warn" : "fail", "Elements enter as you scroll", `${r.hidden} element(s) below the first screen start hidden or offset; ${r.arrived} arrived when scrolled to (${Math.round(ratio * 100)}%).${ratio < 0.7 ? " The rest stayed hidden or offset: check their trigger or remove the hiding." : ""}`);
    if (r.arrived >= 6) {
      const target = want?.entrances ?? 0;
      mk("motion-direction", sidesUsed.length >= 2 ? "ok" : "warn", "Entrances come from different sides", sidesUsed.length >= 2 ? `Entrances start from different sides (${sideText}).` : `All ${r.arrived} entrances come the same way${sideText ? ` (${sideText})` : ""}. The reference mixes sides (headings from the left, buttons from the right, cards from below): use data-from with different sides${target ? ` (the reference has ${target} measured entrance groups)` : ""}.`);
    }
  }
  if (r.sw > 0) mk("motion-scrollwords", r.swPeak > r.swBefore + 2 ? "ok" : "fail", "Words fill as you scroll", r.swPeak > r.swBefore + 2 ? `The scroll-linked statements fill word by word (${r.swBefore} of ${r.sw} words lit at the top, ${r.swPeak} at the most while scrolling).` : `${r.sw} words are set to fill with the scroll but their brightness did not change while scrolling.`);
  if (r.drift > 0) mk("motion-scroll-linked", r.driftMoved > 0 ? "ok" : "fail", "Shapes and mock-ups glide while scrolling", r.driftMoved > 0 ? `${r.driftMoved} of ${r.drift} drifting or parallax element(s) moved against the page while scrolling.` : `${r.drift} element(s) are meant to glide with the scroll, but none moved.`);
  if (r.dock) mk("motion-dock", r.dockTexts >= 3 ? "ok" : "warn", "Dock follows the sections", r.dockTexts >= 3 ? `The call-to-action text changed ${r.dockTexts - 1} time(s) while scrolling.` : `The dock's call to action showed ${r.dockTexts} text(s) over the whole page; it should change with the section (data-dock on each section).`);
  return out;
}

/** Scrolls the built site in a real browser and checks that motion happened. Returns no checks when no browser is installed (the caller says so). */
export async function motionTest(files: DraftFile[], want?: { entrances?: number }): Promise<{ available: boolean; checks: Check[]; error?: string }> {
  const r = await evalInSite(files, MOTION_EXPR, { width: 1440, height: 900, timeoutMs: 90_000 });
  if (!r.available) return { available: false, checks: [] };
  if (r.error || !r.value) return { available: true, checks: [{ id: "motion-test", group: "Animation", status: "warn", label: "Motion test", detail: `The motion test could not finish: ${r.error ?? "no result"}` }], error: r.error };
  return { available: true, checks: motionChecks(r.value as Result, want) };
}
