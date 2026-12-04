import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path, { join } from "node:path";
import { assertPublicUrl } from "./netguard";
import { fontsReady, openBrowser } from "./rendercheck";
import { BOT_WALL_PROBE, isLauncher } from "./botwall";
import { SECTIONS_PROBE } from "./motionrecord";

/* DESIGN PROFILES. The taste matcher used to read only a reference's listing text ("Church website template listed on ThemeForest"), so every church reference
   earned the same points and the answers about style, colour, type and motion changed nothing. A design profile is what a real browser MEASURES on the
   reference's live page: the ground colours down the whole page (dark or light, warm or cool, how saturated), the accent colour of its buttons and links, the
   heading font (serif or not), the hero (full screen, split, centred), how many sections, gradients, photos and drawings, and its motion (entrances waiting
   below the fold, smooth scrolling, carousels, running animations). The library is scanned once (scripts/profile-refs.ts) and the result is kept in
   data/ref-profiles.json; the matcher scores the answers against these facts and shows them as the reasons. A page that answers with a security check is
   saved as blocked, so it is never picked as a reference the AI could see. Nothing of the reference's words or pictures is kept. */

export type DesignProfile = {
  v: 1; at: string; url: string; blocked?: boolean; error?: string;
  /** share of the sampled page area on a dark ground (0..1) */ darkShare: number; dark: boolean;
  /** the main ground colour, area weighted: hue (degrees), saturation and lightness (0..1) */ bgHue: number; bgSat: number; bgLight: number;
  /** the accent: most used saturated colour of buttons and links */ accent: string | null; accentHue: number; accentSat: number; accentLight: number;
  headFont: string; serifHead: boolean; /** thick against thin stroke of the heading face (about 1 for even strokes, 2 and more for elegant high-contrast faces) */ headContrast: number; bodyFont: string; h1px: number; h1weight: number;
  fullHero: boolean; centredHero: boolean; splitHero: boolean; sections: number;
  gradients: number; blur: number; photos: number; svgArt: number; canvas: number;
  revealCount: number; reveal: boolean; smooth: boolean; carousel: boolean; running: number; libs: string[];
};

const SERIF = /^(serif|playfair|cormorant|lora|merriweather|garamond|eb garamond|georgia|baskerville|libre baskerville|fraunces|times|crimson|prata|marcellus|cinzel|caslon|libre caslon|bodoni|didot|dm serif|noto serif|source serif|pt serif|spectral|cardo|gilda|abril|yeseva|instrument serif|newsreader|young serif|gloock|bitter|zilla|roboto slab|domine|vollkorn|alegreya$|tinos|cormorant garamond|bellefair|forum|italiana|rozha|lustria|old standard|unna|rufina|sorts mill|petrona|literata|besley|brygada|castoro|ibarra|junicode|recoleta|canela|tiempos|ogg|editorial new|gt sectra|freight|reckless|ivy|chronicle|minion|adobe garamond|kepler|mrs eaves|big caslon|hoefler)/i;
/** True when a CSS font-family's first family is a serif face. */
export function isSerifFamily(family: string): boolean {
  const first = (family.split(",")[0] ?? "").trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (!first || /sans|mono|grotesk|grotesque|gothic/.test(first)) return false;
  return SERIF.test(first);
}

/* in-page, once at the top (before scrolling, so entrances still wait in their hidden start state): fonts, hero, accent, gradients, pictures, motion clues */
const PAGE_PROBE = String.raw`(function(){var o={};try{
var vw=innerWidth,vh=innerHeight;function R(e){return e.getBoundingClientRect()}function cs(e){return getComputedStyle(e)}
function rgb(c){var m=/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c||'');if(!m)return null;if(m[4]!==undefined&&+m[4]<.5)return null;return [+m[1],+m[2],+m[3]]}
function hsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,s,l]}
var h1=document.querySelector('h1')||document.querySelector('h2');var hs=[].slice.call(document.querySelectorAll('h1,h2,h3')).filter(function(e){var r=R(e);return r.width>0&&r.height>0});
var fam={};hs.forEach(function(e){var f=cs(e).fontFamily;fam[f]=(fam[f]||0)+(e.tagName==='H3'?1:2)});var bf='',bn=0;for(var k in fam)if(fam[k]>bn){bn=fam[k];bf=k}
o.headFont=bf;
/* serif or not, read from the letter itself: an "I" drawn in the heading font has feet much wider than its stem when the face has serifs (font names alone miss display faces) */
try{var hd=hs[0];if(hd){var hst=cs(hd),cvs=document.createElement('canvas');cvs.width=160;cvs.height=200;var x2=cvs.getContext('2d');x2.fillStyle='#000';x2.font=(hst.fontStyle||'normal')+' '+(hst.fontWeight||'400')+' 140px '+hst.fontFamily;x2.textBaseline='top';x2.fillText('I',40,20);
 var px=x2.getImageData(0,0,160,200).data;function rowW(y){var a=-1,b=-1;for(var xx=0;xx<160;xx++){if(px[(y*160+xx)*4+3]>128){if(a<0)a=xx;b=xx}}return a<0?0:b-a+1}
 var y0=-1,y1=-1;for(var yy=0;yy<200;yy++){if(rowW(yy)>0){if(y0<0)y0=yy;y1=yy}}
 if(y1-y0>40){var stem=rowW(Math.round((y0+y1)/2)),foot=Math.max(rowW(y0+2),rowW(y1-2));o.serifInk=stem>0?foot>stem*1.5:null}
 /* stroke contrast from an "O": the side stroke against the top stroke; elegant display faces (Didone, high-contrast) are thick and thin */
 x2.clearRect(0,0,160,200);x2.fillText('O',20,20);px=x2.getImageData(0,0,160,200).data;var oy0=-1,oy1=-1;for(var y3=0;y3<200;y3++){if(rowW(y3)>0){if(oy0<0)oy0=y3;oy1=y3}}
 if(oy1-oy0>40){var mid=Math.round((oy0+oy1)/2),side=0,xx3=0;while(xx3<160&&px[(mid*160+xx3)*4+3]<=128)xx3++;while(xx3<160&&px[(mid*160+xx3)*4+3]>128){side++;xx3++}
  var cx3=-1,l3=-1,r3=-1;for(var x4=0;x4<160;x4++){if(px[(mid*160+x4)*4+3]>128){if(l3<0)l3=x4;r3=x4}}cx3=Math.round((l3+r3)/2);var topw=0,y4=0;while(y4<200&&px[(y4*160+cx3)*4+3]<=128)y4++;while(y4<200&&px[(y4*160+cx3)*4+3]>128){topw++;y4++}
  if(side>0&&topw>0)o.contrastInk=+(side/topw).toFixed(2)}}}catch(e2){}
var p=document.querySelector('p');o.bodyFont=p?cs(p).fontFamily:cs(document.body).fontFamily;
if(h1){var s=cs(h1),r=R(h1);o.h1px=parseFloat(s.fontSize)||0;o.h1weight=parseInt(s.fontWeight,10)||400;var cx=r.left+r.width/2;o.centredHero=s.textAlign==='center'||(Math.abs(cx-vw/2)<vw*.08&&r.width<vw*.8);
 var art=[].slice.call(document.querySelectorAll('img,video,canvas,svg,picture')).filter(function(e){var q=R(e);return q.top<vh&&q.bottom>0&&q.width>vw*.25&&q.height>vh*.3&&q.width<vw*.8});
 o.splitHero=!o.centredHero&&art.some(function(e){var q=R(e),ax=q.left+q.width/2;return (ax-vw/2)*(cx-vw/2)<0});
 var full=false,a=h1;while(a&&a!==document.body){var q=R(a);if(q.top+scrollY<vh*.25&&q.height>=vh*.85&&q.width>=vw*.9){full=true;break}a=a.parentElement}o.fullHero=full}
var acc={},all=document.querySelectorAll('a,button,[role=button],input[type=submit]');for(var i=0;i<all.length&&i<800;i++){var e=all[i],q=R(e);if(q.width<20||q.height<14)continue;var st=cs(e),c=rgb(st.backgroundColor),w=3;if(!c||hsl(c)[1]<.25){c=rgb(st.color);w=1}if(!c)continue;var hh=hsl(c);if(hh[1]<.25||hh[2]<.12||hh[2]>.92)continue;var key=c.join(',');acc[key]=(acc[key]||0)+w}
var ak='',an=0;for(var k2 in acc)if(acc[k2]>an&&!/^(0,0,238|0,0,255|85,26,139)$/.test(k2)){an=acc[k2];ak=k2}o.accent=ak?ak.split(',').map(Number):null;
var gr=0,bl=0,ph=0,sv=0,cv=0,hid=0,els=document.querySelectorAll('body *');
for(var j=0;j<els.length&&j<6000;j++){var el=els[j],t=el.tagName,rr=R(el),area=rr.width*rr.height;if(!area)continue;var sx=cs(el);
 if(area>40000&&/gradient\(/.test(sx.backgroundImage))gr++;if(area>20000&&/blur/.test(sx.backdropFilter||sx.webkitBackdropFilter||''))bl++;
 if(t==='IMG'&&area>60000&&!/\.svg(\?|$)/i.test(el.currentSrc||el.src||''))ph++;else if(t==='IMG'&&area>40000)sv++;else if(t==='svg'&&area>40000)sv++;else if(t==='CANVAS'&&area>vw*vh*.2)cv++;
 else if(t==='DIV'&&area>60000&&/url\(/.test(sx.backgroundImage)&&!/\.svg/i.test(sx.backgroundImage))ph++;
 if(rr.top>vh*1.05&&el.children.length<8&&(+sx.opacity<.05||/matrix/.test(sx.transform)&&Math.abs(+(sx.transform.split(',')[5]||'0').replace(')',''))>15))hid++}
o.gradients=gr;o.blur=bl;o.photos=ph;o.svgArt=sv;o.canvas=cv;o.hidden=hid;
var W=window,libs=[];if(W.gsap||W.TweenMax)libs.push('gsap');if(W.ScrollTrigger)libs.push('scrolltrigger');if(W.Lenis||W.lenis||document.documentElement.className.indexOf('lenis')>=0)libs.push('lenis');if(W.LocomotiveScroll||document.querySelector('[data-scroll-container]'))libs.push('locomotive');
if(W.AOS||document.querySelector('[data-aos]'))libs.push('aos');if(W.Swiper||document.querySelector('.swiper,.swiper-container'))libs.push('swiper');if(document.querySelector('.slick-slider,.owl-carousel,.splide,.flickity-enabled'))libs.push('carousel');
var mk=document.querySelectorAll('[data-aos],.wow,.elementor-invisible,[data-framer-appear-id],[data-w-id],[data-animate],[data-sal],.reveal,.fade-up').length;o.marked=mk;o.libs=libs;
o.running=document.getAnimations?document.getAnimations().filter(function(x){return x.playState==='running'}).length:0;
}catch(err){o.err=String(err)}return o})()`;

/* in-page, at each scroll position: the ground colour under a grid of points (the first opaque background walking up from the element there) */
const VIEW_SAMPLE = String.raw`(function(){var out=[];try{var vw=innerWidth,vh=innerHeight;
function rgb(c){var m=/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c||'');if(!m)return null;if(m[4]!==undefined&&+m[4]<.6)return null;return [+m[1],+m[2],+m[3]]}
for(var y=1;y<=4;y++)for(var x=1;x<=5;x++){var e=document.elementFromPoint(vw*x/6,vh*y/5),c=null,img=0;while(e){if(e.tagName==='IMG'||e.tagName==='VIDEO'||e.tagName==='CANVAS'){img=1}var s=getComputedStyle(e);if(/url\(/.test(s.backgroundImage)&&!/\.svg/i.test(s.backgroundImage))img=1;c=rgb(s.backgroundColor);if(c)break;e=e.parentElement}
 if(!c)c=rgb(getComputedStyle(document.documentElement).backgroundColor)||[255,255,255];out.push([c[0],c[1],c[2],img])}}catch(err){}return out})()`;

const hslOf = (c: number[]): [number, number, number] => {
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [Math.round(h), +s.toFixed(3), +l.toFixed(3)];
};
const hex = (c: number[]) => "#" + c.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");

type PageRaw = { contrastInk?: number; serifInk?: boolean | null; headFont?: string; bodyFont?: string; h1px?: number; h1weight?: number; centredHero?: boolean; splitHero?: boolean; fullHero?: boolean; accent?: number[] | null; gradients?: number; blur?: number; photos?: number; svgArt?: number; canvas?: number; hidden?: number; marked?: number; libs?: string[]; running?: number };

/** Turns the raw measurements into a profile. Pure, so it is tested without a browser. Samples are [r,g,b,picture] under a grid of points down the page; a point over a photo does not count for the ground colour. */
/** Corrections that also apply to profiles saved earlier: the browser's default link colours are not a design accent, and a face named sans, grotesk, gothic or mono is never a serif. */
const DEFAULT_LINK = /^#(0000ee|0000ff|551a8b|0645ad|0b0080)$/i;
export function tidy(p: DesignProfile): DesignProfile {
  let q = p;
  if (q.accent && DEFAULT_LINK.test(q.accent)) q = { ...q, accent: null, accentHue: 0, accentSat: 0, accentLight: 0 };
  if (q.serifHead && /sans|grotesk|grotesque|gothic|mono/i.test(q.headFont)) q = { ...q, serifHead: false };
  if (typeof q.headContrast !== "number") q = { ...q, headContrast: 0 };
  return q;
}
export function buildProfile(url: string, page: PageRaw, samples: number[][], sections: number): DesignProfile {
  const ground = samples.filter((s) => !s[3]); const use = ground.length >= 6 ? ground : samples;
  const hs = use.map(hslOf); const n = Math.max(1, hs.length);
  const darkShare = +(hs.filter((x) => x[2] < 0.35).length / n).toFixed(2);
  // the main ground colour: the most common colour (rounded), so a big tinted band is not averaged away into grey
  const counts = new Map<string, number>(); for (const s of use) { const k = s.slice(0, 3).map((x) => Math.round(x / 8) * 8).join(","); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "255,255,255";
  const [bgHue, bgSat, bgLight] = hslOf(top.split(",").map(Number));
  const acc = page.accent && page.accent.length >= 3 ? page.accent : null; const [accentHue, accentSat, accentLight] = acc ? hslOf(acc) : [0, 0, 0];
  const libs = page.libs ?? []; const revealCount = Math.max(page.hidden ?? 0, page.marked ?? 0);
  return tidy({ v: 1, at: new Date().toISOString(), url, darkShare, dark: darkShare >= 0.5, bgHue, bgSat, bgLight, accent: acc ? hex(acc) : null, accentHue, accentSat, accentLight,
    headFont: (page.headFont ?? "").split(",")[0].trim().replace(/^["']|["']$/g, ""), serifHead: typeof page.serifInk === "boolean" ? page.serifInk : isSerifFamily(page.headFont ?? ""), headContrast: page.contrastInk ?? 0, bodyFont: (page.bodyFont ?? "").split(",")[0].trim().replace(/^["']|["']$/g, ""),
    h1px: Math.round(page.h1px ?? 0), h1weight: page.h1weight ?? 400, fullHero: !!page.fullHero, centredHero: !!page.centredHero, splitHero: !!page.splitHero, sections,
    gradients: page.gradients ?? 0, blur: page.blur ?? 0, photos: page.photos ?? 0, svgArt: page.svgArt ?? 0, canvas: page.canvas ?? 0,
    revealCount, reveal: revealCount >= 4 || libs.includes("aos") || libs.includes("gsap"), smooth: libs.includes("lenis") || libs.includes("locomotive"), carousel: libs.includes("swiper") || libs.includes("carousel"), running: page.running ?? 0, libs });
}

/** Opens one live reference in a real browser and measures its design. A security check or launcher page is returned as blocked. */
export async function scanProfile(url: string): Promise<DesignProfile> {
  const empty = (extra: Partial<DesignProfile>): DesignProfile => ({ ...buildProfile(url, {}, [], 0), ...extra });
  if (isLauncher(url)) return empty({ blocked: true, error: "a marketplace launcher, not the design" });
  try { const u = new URL(url); if (u.protocol !== "https:") return empty({ error: "only https pages are opened" }); await assertPublicUrl(u, true); } catch (e) { return empty({ error: (e as Error).message }); }
  const dir = await mkdtemp(join(tmpdir(), "elanstercms-profile-")); await mkdir(join(dir, "p"), { recursive: true });
  const b = await openBrowser(join(dir, "p"), true); if (!b) { await rm(dir, { recursive: true, force: true }).catch(() => {}); return empty({ error: "no browser" }); }
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  try {
    const { cdp, sessionId } = b;
    const evalv = async <T>(expression: string): Promise<T | undefined> => ((await cdp.send("Runtime.evaluate", { expression, returnByValue: true }, sessionId)) as { result?: { value?: T } }).result?.value;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
    const loaded = new Promise<void>((r) => { const off = cdp.on("Page.loadEventFired", () => { off(); r(); }); setTimeout(() => { off(); r(); }, 25_000); });
    await cdp.send("Page.navigate", { url }, sessionId); await loaded; await fontsReady((m, p, s) => cdp.send(m, p, s), sessionId); await wait(2500);
    if (await evalv<boolean>(BOT_WALL_PROBE)) { await wait(6000); if (await evalv<boolean>(BOT_WALL_PROBE)) return empty({ blocked: true, error: "a security check page answered" }); }
    const page = (await evalv<PageRaw>(PAGE_PROBE)) ?? {};
    const sections = ((await evalv<number[][]>(SECTIONS_PROBE)) ?? []).length;
    const height = (await evalv<number>("document.documentElement.scrollHeight")) ?? 900;
    const steps = Math.min(12, Math.max(1, Math.ceil(height / 900))); const samples: number[][] = [];
    for (let i = 0; i < steps; i++) { await evalv(`window.scrollTo(0, ${Math.round((Math.max(0, height - 900) * i) / Math.max(1, steps - 1))})`); await wait(450); samples.push(...((await evalv<number[][]>(VIEW_SAMPLE)) ?? [])); }
    if (samples.length < 10) return empty({ error: "the page showed almost nothing" });
    return buildProfile(url, page, samples, sections);
  } catch (e) { return empty({ error: (e as Error).message }); }
  finally { await b.close(); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
}

/* the saved profiles, by reference slug; re-read when the file changes */
const FILE = path.join(process.cwd(), "data", "ref-profiles.json");
let cache: { at: number; map: Record<string, DesignProfile> } | null = null;
export function loadProfiles(): Record<string, DesignProfile> {
  let at = 0; try { at = statSync(FILE).mtimeMs; } catch { return {}; }
  if (cache && cache.at === at) return cache.map;
  try { const raw = JSON.parse(readFileSync(FILE, "utf8")) as Record<string, DesignProfile>; const map: Record<string, DesignProfile> = {}; for (const [k, v] of Object.entries(raw)) map[k] = tidy(v); cache = { at, map }; return map; } catch { return {}; }
}
export function saveProfile(slug: string, p: DesignProfile) {
  const map = { ...loadProfiles(), [slug]: p }; mkdirSync(path.dirname(FILE), { recursive: true }); writeFileSync(FILE, JSON.stringify(map, null, 1)); cache = null;
}
