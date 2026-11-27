import type { DraftFile } from "@/db/schema";
import { evalInSite } from "./rendercheck";

/* DESIGN SCORE ("boring detector").
   Every correctness check can pass and the site can still look like a template: the same label + heading + card row in every section, no big picture, a safe type scale, one colour on
   white. Nothing measured that, so the build agent had no feedback. This module measures a page in a real browser (measurePage), turns the numbers into a 0-100 score with plain-English
   reasons and concrete changes (scoreMeasurements, pure and deterministic), and formats it for the agent and the report. Design taste must never block a build, so scoreChecks only
   ever says "ok" or "warn". */

export type Ground = "light" | "dark" | "colour";
export type Alignment = "left" | "centre" | "split";
export type SectionMeasure = {
  height: number; ground: Ground; columns: number;
  /** repeated sibling blocks (a row of cards) */
  cards: number;
  /** how many pictures, graphics, canvases, videos and CSS background pictures sit in the section */
  mediaCount: number;
  /** share (0..1) of the section's area covered by those */
  mediaShare: number;
  headingPx: number;
  /** pictures cover at least 35% of the section */
  hasLargeVisual: boolean;
  textChars: number; alignment: Alignment;
};
export type MotionKind = "reveal" | "parallax" | "marquee" | "canvas" | "sticky" | "hover";
export type Measurements = {
  sections: SectionMeasure[];
  h1Px: number; bodyPx: number;
  /** hero height / viewport height (900) */
  heroHeightShare: number; heroHasVisualInFirstViewport: boolean;
  distinctFontFamilies: number;
  /** distinct 30-degree hue buckets among the saturated colours of text, backgrounds and borders */
  distinctAccentHues: number;
  animatedElements: number; motionKinds: MotionKind[]; pageHeight: number;
};
export type DesignPartId = "variety" | "scale" | "visual" | "colour" | "motion" | "hero";
export type DesignScore = {
  total: number;
  parts: { id: DesignPartId; label: string; score: number; weight: number; detail: string }[];
  boring: string[]; changes: string[]; verdict: "bold" | "solid" | "plain";
};

/* Weights (sum 100): the things a visitor notices first count most. Verdict: total >= 75 bold, >= 55 solid, otherwise plain.
   Part thresholds are documented next to each part below. */
const WEIGHTS: Record<DesignPartId, number> = { variety: 25, visual: 25, scale: 15, colour: 15, motion: 10, hero: 10 };
const LABELS: Record<DesignPartId, string> = { variety: "Layout variety", scale: "Type scale", visual: "Large visuals", colour: "Colour and contrast", motion: "Motion", hero: "Hero" };
const BOLD_AT = 75, SOLID_AT = 55;

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
/** Linear 0..100 between two thresholds (0 at or below lo, 100 at or above hi). */
const ramp = (x: number, lo: number, hi: number) => clamp(((x - lo) / (hi - lo)) * 100);
const ordinal = (i: number) => ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"][i] ?? `number ${i + 1}`;

/** One layout "signature": two sections with the same signature look the same to a visitor. */
function signature(s: SectionMeasure): string {
  return [s.columns >= 3 ? "3+" : String(Math.max(1, s.columns)), s.cards >= 3 ? "cards" : "-", s.hasLargeVisual ? "big" : s.mediaCount > 0 ? "small" : "-", s.alignment, s.ground].join("/");
}

function runStats(sigs: string[]): { longest: number; start: number; top: string; topCount: number } {
  let longest = 0, start = 0, cur = 0, curStart = 0; const counts = new Map<string, number>();
  sigs.forEach((s, i) => {
    counts.set(s, (counts.get(s) ?? 0) + 1);
    if (i > 0 && sigs[i - 1] === s) cur++; else { cur = 1; curStart = i; }
    if (cur > longest) { longest = cur; start = curStart; }
  });
  let top = "", topCount = 0; counts.forEach((c, s) => { if (c > topCount) { top = s; topCount = c; } });
  return { longest, start, top, topCount };
}

type Part = DesignScore["parts"][number];
const part = (id: DesignPartId, score: number, detail: string): Part => ({ id, label: LABELS[id], score: Math.round(clamp(score)), weight: WEIGHTS[id], detail });

export function scoreMeasurements(m: Measurements): DesignScore {
  /* Findings are collected per part and shown most important first: big pictures and layout variety matter more to the look than motion. */
  const bads: { p: DesignPartId; s: string }[] = []; const fixes: { p: DesignPartId; s: string }[] = []; let cur: DesignPartId = "variety";
  const bad = (s: string) => bads.push({ p: cur, s }); const fix = (s: string) => fixes.push({ p: cur, s });
  // Thin strips (a logo row, a divider) do not shape the feel of a page, so they are left out of the layout counts unless the page has nothing else.
  const tall = m.sections.filter((s) => s.height >= 160);
  const secs = tall.length ? tall : m.sections;
  const n = secs.length;

  cur = "variety";
  /* VARIETY (weight 25). Up to 60 points for distinct layout signatures (full marks at min(n, 6) distinct), 25 for the longest run of one signature
     (<= 2 in a row full, 3 = 12, 4 = 5, 5+ = 0), a flat 15, minus up to 15 when more than half the sections are a card row. One section cannot be judged: 40. */
  const sigs = secs.map(signature); const distinct = new Set(sigs).size; const run = runStats(sigs);
  const cardIdx = secs.map((s, i) => (s.cards >= 3 ? i : -1)).filter((i) => i >= 0);
  const cardShare = n ? cardIdx.length / n : 0;
  let variety: number; let varietyDetail: string;
  if (n === 0) { variety = 0; varietyDetail = "No sections were found on the page."; }
  else if (n === 1) { variety = 40; varietyDetail = "Only one section, so layout variety cannot be judged."; }
  else {
    const distinctPts = Math.min(1, (distinct - 1) / (Math.min(n, 6) - 1)) * 60;
    const runPts = run.longest <= 2 ? 25 : run.longest === 3 ? 12 : run.longest === 4 ? 5 : 0;
    const cardPenalty = cardShare > 0.5 ? (cardShare - 0.5) * 2 * 15 : 0;
    variety = distinctPts + runPts + 15 - cardPenalty;
    varietyDetail = `${distinct} different layouts across ${n} sections, longest repeat ${run.longest} in a row.`;
    if (run.longest >= 3) {
      bad(`${run.longest} sections in a row use the same layout.`);
      fix(`Break the repeat: give the ${ordinal(run.start + 1)} section a different layout (split with a large image, a big quote, or one full-width feature).`);
    }
    if (run.topCount >= 3 && run.topCount / n >= 0.5) bad(`${run.topCount} of ${n} sections use the same ${run.top.includes("cards") ? "card row" : "layout"}.`);
    if (cardShare >= 0.5) {
      bad(`Most sections are a heading plus a row of cards (${cardIdx.length} of ${n}).`);
      if (cardIdx.length >= 2) fix(`Turn the ${ordinal(cardIdx[1])} card row into a split layout with a large image on one side and short text on the other.`);
      if (cardIdx.length >= 4) fix(`Replace the ${ordinal(cardIdx[3])} card row with a single large feature, a timeline or a big quote.`);
    }
  }

  cur = "scale";
  /* SCALE (weight 15). 75% headline ratio h1/body (<= 2.0x = 0, 2.2x = 20, 3.2x = 80, >= 4.5x = 100), 25% spread of section heading sizes (1.0x = 0, >= 1.6x = 100). */
  const ratio = m.bodyPx > 0 ? m.h1Px / m.bodyPx : 0;
  const ratioPts = ratio < 2.2 ? ramp(ratio, 2.0, 2.2) * 0.2 : ratio < 3.2 ? 20 + ramp(ratio, 2.2, 3.2) * 0.6 : 80 + ramp(ratio, 3.2, 4.5) * 0.2;
  const heads = secs.map((s) => s.headingPx).filter((h) => h > 0);
  const spread = heads.length >= 2 ? Math.max(...heads) / Math.min(...heads) : 1;
  const scale = ratioPts * 0.75 + ramp(spread, 1, 1.6) * 0.25;
  const scaleDetail = `Main headline is ${ratio.toFixed(1)}x the body text (${Math.round(m.h1Px)}px against ${Math.round(m.bodyPx)}px); section headings vary ${spread.toFixed(1)}x.`;
  if (ratio < 3.2) {
    bad(ratio < 2.2 ? `The main headline is barely bigger than body text (${Math.round(m.h1Px)}px against ${Math.round(m.bodyPx)}px).` : `The main headline is only ${ratio.toFixed(1)}x the body text, a safe scale.`);
    fix("Make the main headline at least 3.2 times the body size, for example clamp(3rem, 7vw, 6rem) with tight line height.");
  }
  if (heads.length >= 3 && spread < 1.25) {
    bad("Every section heading is about the same size.");
    fix("Vary heading sizes: make one section headline much larger than the rest and keep the others quiet.");
  }

  cur = "visual";
  /* VISUAL (weight 25). 70 points for the share of sections with a large visual (full marks at 35% of sections), 30 for the average media area share (full at 30%).
     No large visual at all caps the part at 20: that is the single most common reason a site feels boring. */
  const large = secs.filter((s) => s.hasLargeVisual).length;
  const avgMedia = n ? secs.reduce((a, s) => a + clamp(s.mediaShare, 0, 1), 0) / n : 0;
  let visual = Math.min(1, (n ? large / n : 0) / 0.35) * 70 + Math.min(1, avgMedia / 0.3) * 30;
  if (large === 0) visual = Math.min(visual, 20);
  const visualDetail = `${large} of ${n} sections have a large visual; pictures cover ${Math.round(avgMedia * 100)}% of the average section.`;
  if (large === 0) {
    bad("No section has a large visual.");
    fix("Give at least two sections a large image, illustration or video that fills a third or more of the section.");
  } else if (n >= 4 && large / n < 0.2) fix("Add a large visual to one more section so pictures carry more of the page.");

  cur = "colour";
  /* COLOUR (weight 15). 50 points for background changes between neighbouring sections (1 = 40%, 2 = 70%, 3+ = 100% of that), 25 for a contrast moment (a dark or colour band
     of real height), 25 for accent hues used in the page (1 = 60%, 2+ = 100%). One colour on white scores about 15. */
  const flips = secs.reduce((a, s, i) => a + (i > 0 && secs[i - 1].ground !== s.ground ? 1 : 0), 0);
  const flipPts = flips === 0 ? 0 : flips === 1 ? 40 : flips === 2 ? 70 : 100;
  const darkOrColour = secs.filter((s) => s.ground !== "light").length; const lightCount = n - darkOrColour;
  // Contrast means the minority ground is present, so a mostly dark page with one light band counts too.
  const contrast = darkOrColour > 0 && lightCount > 0;
  const hues = m.distinctAccentHues; const huePts = hues <= 0 ? 0 : hues === 1 ? 60 : 100;
  const colour = flipPts * 0.5 + (contrast ? 25 : 0) + huePts * 0.25;
  const colourDetail = `${flips} background change${flips === 1 ? "" : "s"} down the page, ${contrast ? "has" : "no"} dark or accent band, ${hues} accent colour${hues === 1 ? "" : "s"}.`;
  if (n >= 3 && flips === 0) {
    bad("Every section sits on the same background.");
    fix("Add one full-width dark or accent band (a statement, a number row or a call to action) between the lighter sections.");
  }
  if (hues <= 1) {
    bad(hues === 0 ? "The page has no accent colour at all." : "One colour is used and mostly on buttons.");
    fix("Use the accent colour beyond buttons: a highlighted word in a headline, a tinted band, or coloured numbers.");
  }

  cur = "motion";
  /* MOTION (weight 10). 70 points for distinct kinds of motion (1 = 35, 2 = 65, 3 = 85, 4+ = 100), 30 for how many elements move (full at 12). Only fade-in reveals caps at 45. */
  const kinds = Array.from(new Set(m.motionKinds));
  const kindPts = [0, 35, 65, 85, 100][Math.min(kinds.length, 4)];
  let motion = kindPts * 0.7 + ramp(m.animatedElements, 0, 12) * 0.3;
  const onlyReveal = kinds.length === 1 && kinds[0] === "reveal";
  if (onlyReveal) motion = Math.min(motion, 45);
  const motionDetail = kinds.length ? `${kinds.length} kind${kinds.length === 1 ? "" : "s"} of motion (${kinds.join(", ")}) on ${m.animatedElements} elements.` : "Nothing on the page moves.";
  if (kinds.length === 0 || onlyReveal) {
    bad(kinds.length === 0 ? "Nothing on the page moves." : "The only motion is elements fading in.");
    fix("Add one different kind of motion: a sticky scroll story, a marquee strip, a parallax picture or a hover lift on cards.");
  }

  cur = "hero";
  /* HERO (weight 10). 40 points for filling the first screen (<= 40% of the viewport = 0, >= 80% = 100), 30 for a visual inside the first viewport,
     30 for a huge headline (<= 36px = 0, >= 64px = 100). */
  const hero = ramp(m.heroHeightShare, 0.4, 0.8) * 0.4 + (m.heroHasVisualInFirstViewport ? 30 : 0) + ramp(m.h1Px, 36, 64) * 0.3;
  const heroDetail = `Hero is ${Math.round(m.heroHeightShare * 100)}% of the first screen, ${m.heroHasVisualInFirstViewport ? "has" : "has no"} visual, headline ${Math.round(m.h1Px)}px.`;
  if (!m.heroHasVisualInFirstViewport) {
    bad("The first screen has no large visual.");
    fix("Make the hero visual fill at least half the first screen.");
  }
  if (m.heroHeightShare < 0.6) {
    bad("The hero is short; the first screen is mostly empty or already the next section.");
    fix("Make the hero fill at least 70% of the first screen (min-height: 80vh).");
  }
  if (m.h1Px < 56) fix("Make the hero headline at least 56px, ideally larger.");

  const parts = [part("variety", variety, varietyDetail), part("scale", scale, scaleDetail), part("visual", visual, visualDetail), part("colour", colour, colourDetail), part("motion", motion, motionDetail), part("hero", hero, heroDetail)];
  const wsum = parts.reduce((a, p) => a + p.weight, 0);
  const total = Math.round(parts.reduce((a, p) => a + p.score * p.weight, 0) / wsum);
  const verdict = total >= BOLD_AT ? "bold" : total >= SOLID_AT ? "solid" : "plain";
  const ORDER: DesignPartId[] = ["visual", "variety", "hero", "scale", "colour", "motion"];
  const ranked = (xs: { p: DesignPartId; s: string }[]) => Array.from(new Set(xs.map((x, i) => ({ ...x, i })).sort((a, b) => ORDER.indexOf(a.p) - ORDER.indexOf(b.p) || a.i - b.i).map((x) => x.s))).slice(0, 10);
  return { total, parts, boring: ranked(bads), changes: ranked(fixes), verdict };
}

/** What to send the AI when a page is plain: the signals and the concrete changes, about 900 characters at most. Empty unless the verdict is "plain". */
export function designBrief(score: DesignScore): string {
  if (score.verdict !== "plain") return "";
  const head = `The page scores ${score.total}/100 for visual design and reads as plain. `;
  let out = head + "What is boring: " + score.boring.slice(0, 4).join(" ") + " Fix: ";
  const fixes: string[] = [];
  score.changes.forEach((c, i) => { const next = `${i + 1}) ${c} `; if ((out + fixes.join("") + next).length <= 900) fixes.push(next); });
  out += fixes.join("");
  return out.length > 900 ? out.slice(0, 897).trimEnd() + "..." : out.trim();
}

/** Same item shape as the other checks. A part under 50 is a "warn" so it shows in the report; "fail" is never used because design taste must not block a build. */
export function scoreChecks(score: DesignScore): { id: string; label: string; status: "ok" | "warn" | "fail"; detail: string }[] {
  const items: { id: string; label: string; status: "ok" | "warn" | "fail"; detail: string }[] = [
    { id: "design-score", label: `Design score ${score.total}/100 (${score.verdict})`, status: score.verdict === "plain" ? "warn" : "ok", detail: score.verdict === "plain" ? score.boring.slice(0, 3).join(" ") || "The page looks plain." : `The page reads as ${score.verdict}.` },
  ];
  for (const p of score.parts) items.push({ id: `design-${p.id}`, label: `${p.label}: ${p.score}/100`, status: p.score < 50 ? "warn" : "ok", detail: p.detail });
  return items;
}

/* ---- Measuring in a real browser ---- */

/** Runs in the page, ES5 only, never throws, and caps its work on big pages. Scrolls through first so reveal effects have fired. Returns plain JSON. */
const MEASURE_SCRIPT = `(async function(){
try{
var VW=1440,VH=900,T0=Date.now();
function over(){return Date.now()-T0>20000;}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
var H=Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0);
for(var y=0,st=0;y<H&&st<30;y+=500,st++){window.scrollTo(0,y);await sleep(110);}
window.scrollTo(0,H);await sleep(150);window.scrollTo(0,0);await sleep(250);
var SY=window.pageYOffset||0;
function box(e){var r=e.getBoundingClientRect();return {x:r.left,y:r.top+SY,w:r.width,h:r.height};}
function parse(s){if(!s||s.indexOf('rgb')!==0)return null;var m=s.match(/[0-9.]+/g);if(!m||m.length<3)return null;return [+m[0],+m[1],+m[2],m.length>3?+m[3]:1];}
function hsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,h=0,s=0;if(d>0){s=d/(1-Math.abs(2*l-1));if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360;}return {h:h,s:s,l:l};}
function firstRgb(s){var i=s.indexOf('rgb');if(i<0)return null;var j=s.indexOf(')',i);return parse(s.substring(i,j+1));}
function bgOf(e){var n=e,c;for(var k=0;n&&k<12;k++,n=n.parentElement){var cs=getComputedStyle(n);c=parse(cs.backgroundColor);if(c&&c[3]>=0.5)return c;var bi=cs.backgroundImage||'';if(bi.indexOf('gradient')>-1){var g=firstRgb(bi);if(g&&g[3]>=0.5)return g;}}return [255,255,255,1];}
function groundOf(e){var c=bgOf(e),h=hsl(c);if(h.l<0.28)return 'dark';if(h.s>=0.35&&h.l<0.85)return 'colour';if(h.l<0.5)return 'dark';return 'light';}
function clip(b,t,bt){var x0=Math.max(b.x,0),x1=Math.min(b.x+b.w,VW),y0=Math.max(b.y,t),y1=Math.min(b.y+b.h,bt);return (x1>x0&&y1>y0)?(x1-x0)*(y1-y0):0;}
function isMedia(e,cs){var t=e.tagName;if(t==='IMG'||t==='VIDEO'||t==='CANVAS')return true;if(t==='SVG'||t==='svg'){var r=e.getBoundingClientRect();return r.width>=48&&r.height>=48;}var bi=cs.backgroundImage||'';return bi.indexOf('url(')>-1;}
var skip={SCRIPT:1,STYLE:1,LINK:1,TEMPLATE:1,NOSCRIPT:1,META:1,TITLE:1,HEAD:1};
function kids(p){var out=[],c=p.children;for(var i=0;i<c.length;i++){if(skip[c[i].tagName])continue;var b=box(c[i]);if(b.h>0&&b.w>0&&getComputedStyle(c[i]).display!=='none')out.push(c[i]);}return out;}
var list=kids(document.body),flat=[];
function expand(arr,depth){for(var i=0;i<arr.length;i++){var e=arr[i],b=box(e),k=kids(e);if(depth<3&&k.length>=3&&(e.tagName==='MAIN'||b.h>VH*1.6)&&e.tagName!=='FOOTER'&&e.tagName!=='NAV')expand(k,depth+1);else flat.push(e);}}
expand(list,0);
var secEls=[];for(var i=0;i<flat.length&&secEls.length<30;i++){var e=flat[i],t=e.tagName;if(t==='NAV'||t==='FOOTER')continue;var b=box(e);if(b.h<60)continue;secEls.push(e);}
function fs(e){return parseFloat(getComputedStyle(e).fontSize)||0;}
var allMedia=[];
function sectionOf(e){
var b=box(e),area=Math.max(1,b.w*b.h),all=e.querySelectorAll('*'),n=Math.min(all.length,400),cols=1,cards=0,heads=0,mcount=0,mshare=0,bigsum=0,hEl=null,sc=getComputedStyle(e);
var els=[e];for(var i=0;i<n;i++)els.push(all[i]);
for(var i=0;i<els.length&&!over();i++){var x=els[i],cs=i===0?sc:getComputedStyle(x);
if(isMedia(x,cs)){var xb=i===0?b:box(x),a=clip(xb,b.y,b.y+b.h);if(a>0){mcount++;mshare+=a;if(a>=area*0.1)bigsum+=a;allMedia.push(xb);}}
var tg=x.tagName;if(tg==='H1'||tg==='H2'||tg==='H3'||tg==='H4'){var f=parseFloat(cs.fontSize)||0;if(f>heads){heads=f;hEl=x;}}
var ch=x.children;if(ch.length>=2&&ch.length<=24){var vis=[];for(var j=0;j<ch.length&&j<24;j++){if(skip[ch[j].tagName])continue;var cb=box(ch[j]);if(cb.w>40&&cb.h>30)vis.push({e:ch[j],b:cb});}
if(vis.length>=2){var same=0,top0=vis[0].b.y;for(var j=0;j<vis.length;j++)if(Math.abs(vis[j].b.y-top0)<=10)same++;if(same>cols)cols=same;
if(vis.length>=3){var tag0=vis[0].e.tagName,w0=vis[0].b.w,cnt=0;for(var j=0;j<vis.length;j++){var v=vis[j];if(v.e.tagName===tag0&&Math.abs(v.b.w-w0)<=w0*0.15&&v.b.h<area*0.7&&((v.e.textContent||'').length>=12||v.e.querySelector('img,svg,h2,h3,h4')))cnt++;}if(cnt>cards)cards=cnt;}}}}
var share=Math.min(1,mshare/area),big=Math.min(1,bigsum/area);
var al='left';if(cols>=2&&cards<3)al='split';else if(hEl&&getComputedStyle(hEl).textAlign==='center')al='centre';
return {height:Math.round(b.h),ground:groundOf(e),columns:cols,cards:cards,mediaCount:mcount,mediaShare:Math.round(share*100)/100,headingPx:Math.round(heads),hasLargeVisual:big>=0.35||(i0(e,sc)&&share>=0.35),textChars:Math.min(99999,((e.innerText||'').length)),alignment:al};
}
function i0(e,cs){return (cs.backgroundImage||'').indexOf('url(')>-1;}
var sections=[];for(var s=0;s<secEls.length&&!over();s++)sections.push(sectionOf(secEls[s]));
var h1=document.querySelector('h1'),h1Px=h1?fs(h1):0;
if(!h1Px){var hs=document.querySelectorAll('h2,h3');for(var q=0;q<hs.length&&q<40;q++)h1Px=Math.max(h1Px,fs(hs[q]));}
var ps=document.querySelectorAll('p'),sizes=[];for(var q=0;q<ps.length&&q<200;q++)if((ps[q].textContent||'').length>30)sizes.push(fs(ps[q]));
sizes.sort(function(a,b){return a-b;});var bodyPx=sizes.length?sizes[Math.floor(sizes.length/2)]:fs(document.body);
var heroShare=sections.length?sections[0].height/VH:0;
var vpArea=0;for(var q=0;q<allMedia.length;q++)vpArea+=clip(allMedia[q],0,VH);
var heroVisual=vpArea>=VW*VH*0.12;
var pool=document.body.querySelectorAll('*'),np=Math.min(pool.length,1500);
var fonts={},hues={},animated=0,kinds={},anyAnimating=0;
for(var q=0;q<np&&!over();q++){var x=pool[q],cs=getComputedStyle(x),tg=x.tagName;
if(q<600&&x.childNodes.length){var ff=(cs.fontFamily||'').split(',')[0].replace(/["']/g,'').trim().toLowerCase();if(ff&&(x.textContent||'').trim().length>0&&tg!=='SCRIPT'&&tg!=='STYLE')fonts[ff]=1;}
if(q<800){var cl=[parse(cs.color),parse(cs.backgroundColor)];if(parseFloat(cs.borderTopWidth)>0)cl.push(parse(cs.borderTopColor));for(var z=0;z<cl.length;z++){var c=cl[z];if(c&&c[3]>=0.3){var h=hsl(c);if(h.s>=0.25&&h.l>0.12&&h.l<0.93)hues[Math.floor(h.h/30)]=1;}}}
var td=(cs.transitionDuration||'0s').split(','),hasT=false;for(var z=0;z<td.length;z++)if(parseFloat(td[z])>0)hasT=true;
var an=cs.animationName&&cs.animationName!=='none',inf=cs.animationIterationCount==='infinite';
var stl=x.getAttribute('style')||'',cls=((x.getAttribute('class')||'')+' '+(x.id||'')).toLowerCase();
var revealCls=/reveal|fade|aos|animate|in-view|appear|scroll-in/.test(cls)||x.hasAttribute('data-aos')||x.hasAttribute('data-reveal');
if(hasT&&tg!=='HTML'&&tg!=='BODY')animated++;else if(an||stl.indexOf('transform')>-1||stl.indexOf('opacity')>-1||revealCls)animated++;
if(revealCls||(an&&!inf)||stl.indexOf('opacity')>-1)kinds.reveal=1;
if(an&&inf){var w=x.getBoundingClientRect().width;if(/marquee|ticker|scroll|slide|loop|belt|track/.test(cls+' '+cs.animationName)||w>VW*1.1||x.scrollWidth>VW*1.1)kinds.marquee=1;}
if(x.hasAttribute('data-parallax')||x.hasAttribute('data-rellax')||x.hasAttribute('data-speed')||/parallax|rellax|jarallax/.test(cls)||(cs.backgroundAttachment==='fixed'&&(cs.backgroundImage||'').indexOf('url(')>-1))kinds.parallax=1;
if(tg==='CANVAS'){var cb=x.getBoundingClientRect();if(cb.width>=100&&cb.height>=100)kinds.canvas=1;}
if(cs.position==='sticky'&&tg!=='HEADER'&&tg!=='NAV'&&!x.closest('header,nav')&&x.getBoundingClientRect().height>=120)kinds.sticky=1;
}
try{var sh=document.styleSheets,seen=0;for(var q=0;q<sh.length&&seen<3000&&!kinds.hover;q++){var rules;try{rules=sh[q].cssRules;}catch(er){continue;}
var stack=[rules];while(stack.length&&!kinds.hover&&seen<3000){var rs=stack.pop();for(var z=0;z<rs.length&&seen<3000;z++){seen++;var r=rs[z];if(r.cssRules&&!r.selectorText){stack.push(r.cssRules);continue;}
if(r.selectorText&&r.selectorText.indexOf(':hover')>-1&&/transform|box-shadow|scale|translate/.test(r.cssText)){kinds.hover=1;break;}}}}}catch(er2){}
var fc=0;for(var k in fonts)fc++;var hc=0;for(var k2 in hues)hc++;var kl=[];for(var k3 in kinds)kl.push(k3);
return {sections:sections,h1Px:Math.round(h1Px),bodyPx:Math.round(bodyPx*10)/10,heroHeightShare:Math.round(heroShare*100)/100,heroHasVisualInFirstViewport:heroVisual,distinctFontFamilies:fc,distinctAccentHues:hc,animatedElements:animated,motionKinds:kl,pageHeight:H};
}catch(e){return {error:String(e&&e.message||e)};}
})()`;

const GROUNDS: Ground[] = ["light", "dark", "colour"];
const KINDS: MotionKind[] = ["reveal", "parallax", "marquee", "canvas", "sticky", "hover"];
/** The page script is trusted only as far as its shape: every field is coerced so a strange page can never crash the scorer. */
function coerce(v: unknown): Measurements | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!Array.isArray(o.sections)) return null;
  const sections: SectionMeasure[] = (o.sections as Record<string, unknown>[]).filter((s) => s && typeof s === "object").map((s) => ({
    height: num(s.height), ground: GROUNDS.includes(s.ground as Ground) ? (s.ground as Ground) : "light", columns: Math.max(1, num(s.columns, 1)), cards: num(s.cards), mediaCount: num(s.mediaCount), mediaShare: clamp(num(s.mediaShare), 0, 1),
    headingPx: num(s.headingPx), hasLargeVisual: s.hasLargeVisual === true, textChars: num(s.textChars), alignment: s.alignment === "centre" || s.alignment === "split" ? s.alignment : "left",
  }));
  return {
    sections, h1Px: num(o.h1Px), bodyPx: num(o.bodyPx, 16), heroHeightShare: num(o.heroHeightShare), heroHasVisualInFirstViewport: o.heroHasVisualInFirstViewport === true,
    distinctFontFamilies: num(o.distinctFontFamilies), distinctAccentHues: num(o.distinctAccentHues), animatedElements: num(o.animatedElements),
    motionKinds: Array.isArray(o.motionKinds) ? (o.motionKinds as unknown[]).filter((k): k is MotionKind => KINDS.includes(k as MotionKind)) : [], pageHeight: num(o.pageHeight),
  };
}

/** Opens one page of the draft at 1440x900 in the headless browser, scrolls through it so reveals fire, and measures it. available:false means no browser is installed. */
export async function measurePage(files: DraftFile[], page?: string): Promise<{ available: boolean; measurements?: Measurements; error?: string }> {
  const r = await evalInSite(files, MEASURE_SCRIPT, { width: 1440, height: 900, timeoutMs: 60_000, page });
  if (!r.available) return { available: false };
  if (r.error) return { available: true, error: r.error };
  const v = r.value as { error?: string } | undefined;
  if (v && typeof v === "object" && typeof v.error === "string") return { available: true, error: v.error };
  const m = coerce(v);
  if (!m) return { available: true, error: "The page could not be measured." };
  if (!m.sections.length) return { available: true, error: "The page has no sections to measure." };
  return { available: true, measurements: m };
}

/** Scores the home page (index.html) and up to three other pages. `text` is the short plain-English line for the agent and the report. */
export async function scoreSite(files: DraftFile[], pages: string[] = []): Promise<{ available: boolean; pages: { page: string; score: DesignScore }[]; home?: DesignScore; text: string }> {
  const others = Array.from(new Set(pages.filter((p) => p && !/^\/?index\.html$/i.test(p)))).slice(0, 3);
  const out: { page: string; score: DesignScore }[] = []; const problems: string[] = [];
  for (const p of ["index.html", ...others]) {
    const r = await measurePage(files, p === "index.html" ? undefined : p);
    if (!r.available) return { available: false, pages: [], text: "" };
    if (r.measurements) out.push({ page: p, score: scoreMeasurements(r.measurements) }); else problems.push(`${p}: ${r.error ?? "could not be measured"}`);
  }
  const home = out.find((o) => o.page === "index.html")?.score;
  if (!out.length) return { available: true, pages: [], text: `DESIGN SCORE not measured (${problems.join("; ")}).` };
  const lines = out.map(({ page, score }) => {
    const parts = score.parts.map((p) => `${p.id} ${p.score}`).join(", ");
    return `DESIGN SCORE ${score.total}/100 (${score.verdict})${out.length > 1 ? ` for ${page}` : ""}: ${parts}${score.changes.length ? `. Change: ${score.changes.slice(0, 3).join(" ")}` : ""}`;
  });
  return { available: true, pages: out, home, text: lines.join("\n") + (problems.length ? `\nNot measured: ${problems.join("; ")}.` : "") };
}
