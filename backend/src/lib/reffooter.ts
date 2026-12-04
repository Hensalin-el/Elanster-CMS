/* The reference's FOOTER: the closing band a plain rebuild turns into a thin strip of links. A probe runs in the scanned page (ES5, never throws) and measures the
   page's footer (the <footer> element, else the last full-width block): its height, a canvas or large picture behind it, the largest type in it (a huge business
   name), panels with their own background, a sign-up form, social icons, a turning round badge and a legal row. The result becomes plain instructions for the
   foundation step, which writes _footer.html once for every page. Only geometry and kinds are reported: never the reference's words, files or pictures. */

export type Footer = {
  h: number;                     // height on a 1440px screen
  canvas?: boolean;              // a canvas (particles, waves) behind or inside it
  picture?: boolean;             // a large photo or video in it
  big?: { px: number; accent: boolean; wide: boolean; art?: boolean };   // art: a wide wordmark drawn as a picture there   // the largest type: size, a strong colour, spans most of the width
  panels?: number;               // boxes with their own background or outline
  groups?: number;               // link groups (columns of links)
  form?: boolean;                // a sign-up or contact form
  icons?: number;                // small icons in links (social)
  badge?: boolean;               // a round badge with text on a circle, turning
  legal?: boolean;               // a copyright / privacy / terms row
  dark?: boolean;                // its own background is dark
};

export const FOOTER_PROBE = String.raw`(function(){try{
var W=innerWidth,H=document.documentElement.scrollHeight,cs=getComputedStyle;
function rect(e){var r=e.getBoundingClientRect();return {t:r.top+scrollY,l:r.left,w:r.width,h:r.height,b:r.top+scrollY+r.height}}
function rgb(c){var m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(',').map(parseFloat);if(p.length>3&&p[3]<0.1)return null;return p}
function bgOf(e){while(e&&e.nodeType===1){var c=rgb(cs(e).backgroundColor);if(c)return c;e=e.parentElement}return [255,255,255]}
function lum(c){return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255}
function sat(c){var mx=Math.max(c[0],c[1],c[2]),mn=Math.min(c[0],c[1],c[2]);return mx===0?0:(mx-mn)/mx}
var f=null,list=[].slice.call(document.querySelectorAll('footer,[role=contentinfo]'));
for(var i=list.length-1;i>=0;i--){var q=rect(list[i]);if(q.h>=80&&q.w>=W*0.8){f=list[i];break}}
if(!f){var all=[].slice.call(document.querySelectorAll('body *'),0,4000);for(var j=all.length-1;j>=0;j--){var e=all[j],r=rect(e);if(r.w>=W*0.9&&r.h>=120&&r.h<=2400&&r.b>=H-40&&cs(e).position!=='fixed'){f=e;while(f.parentElement&&f.parentElement!==document.body){var pr=rect(f.parentElement);if(pr.h>r.h*1.3)break;f=f.parentElement}break}}}
if(!f)return null;
var R=rect(f),o={h:Math.round(R.h)};
var fb=bgOf(f);o.dark=lum(fb)<0.35;
[].slice.call(document.querySelectorAll('canvas')).forEach(function(c){var r=rect(c);if(r.w*r.h<20000)return;var ov=Math.max(0,Math.min(r.b,R.b)-Math.max(r.t,R.t));if(ov>=Math.min(r.h,R.h)*0.4)o.canvas=true});
var mark=null;[].slice.call(f.querySelectorAll('img,svg')).forEach(function(m){var r=rect(m);if(r.w>=W*0.45&&r.h>=90&&r.w>=r.h*2.5&&(!mark||r.w>mark.w))mark=r});
[].slice.call(f.querySelectorAll('img,video,picture')).forEach(function(m){var r=rect(m);if(r.w>=W*0.3&&r.h>=200&&!(mark&&Math.abs(r.w-mark.w)<2&&Math.abs(r.t-mark.t)<2))o.picture=true});
var best=null,els=[].slice.call(f.querySelectorAll('*'),0,2500);
els.forEach(function(e){var own='';for(var k=0;k<e.childNodes.length;k++){var n=e.childNodes[k];if(n.nodeType===3)own+=n.nodeValue}own=own.trim();if(own.length<2)return;var s=cs(e);if(s.visibility==='hidden'||s.display==='none')return;var px=parseFloat(s.fontSize)||0;if(!best||px>best.px)best={px:px,el:e}});
if(best&&best.px>=48){var bc=rgb(cs(best.el).color)||[0,0,0],br=rect(best.el),bw=br.w;var p=best.el.parentElement;while(p&&p!==f&&bw<W*0.5){bw=Math.max(bw,rect(p).w*(rect(p).h<best.px*1.6?1:0));p=p.parentElement}o.big={px:Math.round(best.px),accent:sat(bc)>0.45&&Math.max(bc[0],bc[1],bc[2])>90,wide:bw>=W*0.55}}
if(mark&&(!o.big||o.big.px<mark.h*0.8))o.big={px:Math.round(mark.h),accent:false,wide:true,art:true};
var panels=[];els.forEach(function(e){var r=rect(e);if(r.w<120||r.h<80||(r.w>=R.w*0.9&&r.h>=R.h*0.8))return;var s=cs(e),c=rgb(s.backgroundColor),own=c&&Math.abs(lum(c)-lum(bgOf(e.parentElement)))>0.015,line=parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderLeftWidth)>0&&rgb(s.borderTopColor)&&parseFloat(s.borderRadius)>=6;if(!own&&!line)return;for(var a=0;a<panels.length;a++)if(panels[a].contains(e))return;panels.push(e)});
if(panels.length>=2)o.panels=panels.length;
var g=0;els.forEach(function(e){var n=0;for(var k=0;k<e.children.length;k++){var c=e.children[k];if(c.tagName==='A'||(c.querySelectorAll('a').length===1&&(c.innerText||'').trim().length<40))n++}if(n>=3)g++});if(g)o.groups=g;
if(f.querySelector('form,input[type=email],input[type=text]'))o.form=true;
var ic=0;[].slice.call(f.querySelectorAll('a svg,a img')).forEach(function(s){var r=rect(s);if(r.w>0&&r.w<=48&&r.h<=48)ic++});if(ic>=2)o.icons=ic;
if(f.querySelector('textPath'))o.badge=true;
if(!o.badge)els.forEach(function(e){if(o.badge)return;var r=rect(e);if(r.w<50||r.w>320||Math.abs(r.w-r.h)>r.w*0.15)return;var an=e.getAnimations?e.getAnimations():[];for(var a=0;a<an.length;a++){try{var kf=an[a].effect&&an[a].effect.getKeyframes?an[a].effect.getKeyframes():[];if(JSON.stringify(kf).indexOf('rotate')>=0){o.badge=true;return}}catch(x){}}});
if(/©|copyright|privacy|terms|imprint|impressum/i.test(f.innerText||''))o.legal=true;
return o}catch(err){return null}})()`;

/** Plain instructions for the foundation step's _footer.html. Empty when no footer was measured. The "- footer ..." prefixes are read back by compareFooter. */
export function footerLines(f: Footer | null | undefined): string[] {
  if (!f || typeof f !== "object" || !(f.h > 0)) return [];
  const out: string[] = [`- footer height: about ${f.h}px on a 1440px screen${f.h >= 500 ? " (a full closing band, not a thin strip of links: build it as tall)" : ""}.`];
  if (f.canvas) out.push(`- footer canvas: a moving particle canvas fills the footer (or its main panel) behind the type: put data-dust="bokeh" on that box and give it a dark background (the kit draws the canvas behind the content; the content stays above it).`);
  if (f.picture && !f.canvas) out.push(`- footer picture: a large picture sits in the footer: use one of the client's picture assets in the same place if one is left over, otherwise a drawn panel in OUR colours.`);
  if (f.big && f.big.px >= 96) out.push(`- footer huge name: the business name is set huge${f.big.art ? " (a wide wordmark there)" : ""} (about ${f.big.px}px, roughly ${Math.max(8, Math.min(22, Math.round((f.big.px / 1440) * 100)))}vw)${f.big.wide ? " across almost the full width" : ""}${f.big.accent ? " in the accent colour" : ""}${f.canvas ? " over the canvas" : ""}: set the client's name the same way (font-size with clamp() and vw, tight line-height, aria-hidden copy when the name also appears as text elsewhere in the footer). The whole name must fit inside its box at every width, never cut off: work the size out from the box's own width and the name's length (a long name in a box narrower than the page needs a smaller vw), and check the widest screen.`);
  if (f.panels && f.panels >= 3) out.push(`- footer panels: the footer is split into ${f.panels} boxes with their own background or outline (a bento grid): build it as a grid of the same number of panels (rounded, OUR surface colour, gaps between), one each for the name, the link groups, the contact facts and the legal row.`);
  if (f.groups) out.push(`- footer link groups: ${f.groups} group(s) of links: use the same number of groups with the site's own pages and the client's contacts.`);
  if (f.form) out.push(`- footer form: a short sign-up or contact form: include it only if the brief offers a newsletter or a contact address to send to; otherwise put a contact panel (tel, mailto from the brief) in its place.`);
  if (f.icons) out.push(`- footer icons: ${f.icons} small icon links (social): use small drawn icons only for the social links the brief gives.`);
  if (f.badge) out.push(`- footer badge: a round badge with a short line of text set on a circle turns slowly: draw it as an inline svg (textPath on a circle) turning with a CSS animation (about 12s a turn, stopped for prefers-reduced-motion), the client's own words. The words must go once round the circle without overlapping their own start: set textLength on the textPath to the circle's length (2 x pi x r) with lengthAdjust="spacing", and keep the line short enough for that.`);
  if (f.legal) out.push(`- footer legal row: a row with the copyright line and the legal links at the bottom.`);
  if (f.dark) out.push(`- footer dark: the footer has a dark background.`);
  return ["FOOTER MEASURED ON THE REFERENCE (build _footer.html this way, with the client's facts only and OUR colours):", ...out];
}

/** The footer block out of a facts text (the facts can be cut short where they are passed on, so the foundation step is given this block on its own). */
export function footerBlock(facts: string): string {
  const m = (facts || "").match(/FOOTER MEASURED ON THE REFERENCE[^\n]*(?:\n- footer [^\n]*)*/);
  return m ? m[0] : "";
}

type G = { id: string; severity: "high" | "medium" | "low"; what: string; ref: string; mine: string; fix: string };
const KEYS: { id: string; re: RegExp; what: string; fix: string }[] = [
  { id: "compare-footer-canvas", re: /^- footer canvas:/m, what: "The footer has no moving canvas behind it", fix: "Put data-dust=\"bokeh\" on the footer (dark background) in _footer.html." },
  { id: "compare-footer-name", re: /^- footer huge name:/m, what: "The footer lacks the huge business name", fix: "Set the business name huge across the footer (clamp() with vw) in _footer.html." },
  { id: "compare-footer-panels", re: /^- footer panels:/m, what: "The footer is not split into panels", fix: "Build the footer as a grid of panels with their own background in _footer.html." },
  { id: "compare-footer-badge", re: /^- footer badge:/m, what: "The footer lacks the turning round badge", fix: "Add a round svg badge with text on a circle that turns slowly in _footer.html." },
];
/** What the reference's footer has and the build's lacks. Low severity: reported, not sent to the page fix step, which cannot change the shared footer on every page alike. */
export function compareFooter(refFacts: string, mineFacts: string): G[] {
  const out: G[] = [];
  const tall = (t: string) => Number((t.match(/^- footer height: about (\d+)px/m) ?? [])[1] ?? 0);
  for (const k of KEYS) if (k.re.test(refFacts) && !k.re.test(mineFacts)) out.push({ id: k.id, severity: "low", what: k.what, ref: "present", mine: "missing", fix: k.fix });
  const rh = tall(refFacts), mh = tall(mineFacts);
  if (rh >= 500 && mh && mh < rh * 0.55) out.push({ id: "compare-footer-height", severity: "low", what: "The footer is much shorter than the reference's", ref: `${rh}px`, mine: `${mh}px`, fix: "Build the footer as a full closing band in _footer.html." });
  return out;
}
