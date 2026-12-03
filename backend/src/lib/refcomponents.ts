/* Which section components a live reference is made of. A probe runs in the scanned page (ES5, never throws) and looks for the patterns our kit already has as ready
   components (motionkit-components.ts and motionkit-signature.ts): a living particle background, huge muted section titles, a row of tiles with one open, a looping
   ticker, words that fill as you scroll, floating 3D shapes. The result becomes plain instructions for the build ("this reference has X: use the kit's data-Y"), so a
   site built from a reference gets the same component, not a fresh guess. Only structure is reported: never the reference's words, files or pictures. */

export type SeenComponent = { id: "dust" | "bigtitle" | "accordion" | "marquee" | "scrollwords" | "poly" | "layerstack"; why: string; mode?: string };

export const COMPONENT_PROBE = String.raw`(function(){var out=[];try{
var vw=innerWidth,vh=innerHeight;
function R(e){return e.getBoundingClientRect()}
function lum(c){var m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c||'');return m?(+m[1]*.299+ +m[2]*.587+ +m[3]*.114)/255:.5}
/* dust: a canvas that fills a large part of a screen, or a looping animation on many small round elements */
var cv=document.querySelectorAll('canvas'),big=0,full=0;for(var i=0;i<cv.length;i++){var r=R(cv[i]);if(r.width>vw*.5&&r.height>vh*.4){big++;if(r.height>vh*.9)full++}}
if(big)out.push({id:'dust',why:big+' large canvas(es) fill a section',mode:full?'wave':'bokeh'});
/* bigtitle: very large text, not the page headline, in a muted colour */
var tx=document.querySelectorAll('h1,h2,h3,p,div,span'),bt=0,h1=document.querySelector('h1');
for(var j=0;j<tx.length&&j<1500;j++){var e=tx[j];if(e===h1||(h1&&h1.contains(e)))continue;if(e.children.length>2)continue;var t=(e.textContent||'').trim();if(t.length<3||t.length>36)continue;var s=getComputedStyle(e),fs=parseFloat(s.fontSize);if(fs>=vw*.06&&lum(s.color)<.72&&lum(s.color)>.25&&R(e).top>vh*.8)bt++}
if(bt>=2)out.push({id:'bigtitle',why:bt+' huge muted section titles'});
/* accordion: a flex row of 3 to 6 tiles whose widths differ a lot, the widest in a strong colour */
var rows=document.querySelectorAll('div,section,ul'),acc=0;
for(var k=0;k<rows.length&&k<1500&&!acc;k++){var p=rows[k],ch=p.children;if(ch.length<3||ch.length>7)continue;if(getComputedStyle(p).display.indexOf('flex')<0)continue;var ws=[],mx=0,mn=1e9,wi=-1;for(var q=0;q<ch.length;q++){var w=R(ch[q]).width;ws.push(w);if(w>mx){mx=w;wi=q}if(w>20&&w<mn)mn=w}
if(mx>mn*2.2&&mn>20){var bg=getComputedStyle(ch[wi]).backgroundColor,m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(bg);if(m&&Math.max(+m[1],+m[2],+m[3])-Math.min(+m[1],+m[2],+m[3])>90)acc=1}}
if(acc)out.push({id:'accordion',why:'a row of tiles where one is open in an accent colour and the rest are collapsed'});
/* marquee: an animation that runs forever and moves something wider than the screen sideways */
var an=document.getAnimations?document.getAnimations():[],mq=0;for(var a=0;a<an.length;a++){try{var ef=an[a].effect,tg=ef&&ef.target,tm=ef&&ef.getTiming();if(tg&&tm&&tm.iterations===Infinity&&R(tg).width>vw*1.4)mq++}catch(x){}}
if(mq)out.push({id:'marquee',why:mq+' endlessly looping strip(s) wider than the screen'});
/* scrollwords: a block of words in separate elements with different opacities (filling as you scroll) */
var sw=0;var bl=document.querySelectorAll('h1,h2,p,div');for(var b=0;b<bl.length&&b<800&&!sw;b++){var el=bl[b];if(el.children.length<6||el.children.length>40)continue;var ops={},n=0;for(var c2=0;c2<el.children.length;c2++){var o=parseFloat(getComputedStyle(el.children[c2]).opacity).toFixed(1);if(!ops[o]){ops[o]=1;n++}}if(n>=2&&(el.textContent||'').length>25&&R(el).top>vh*.5)sw=1}
if(sw)out.push({id:'scrollwords',why:'a large statement whose words are lit one by one'});
/* poly: inline svg with several filled polygons in one strong colour, moving */
var pg=document.querySelectorAll('svg polygon'),ps=0;if(pg.length>=6)ps=1;if(ps)out.push({id:'poly',why:'faceted shapes drawn from polygons'});
/* layerstack: a tall drawing pinned (sticky) beside a column of 3 or more headed text blocks that scroll past it */
var ls=0,st=document.querySelectorAll('div,section,figure,aside');for(var si=0;si<st.length&&si<4000&&!ls;si++){var se=st[si];if(getComputedStyle(se).position!=='sticky')continue;var sr=R(se);if(sr.height<vh*.4||sr.width<vw*.2||sr.width>vw*.7||!se.querySelector('svg,img,canvas'))continue;var sa=se.parentElement;for(var su=0;su<5&&sa&&!ls;su++,sa=sa.parentElement){if(R(sa).height<sr.height*1.5)continue;var shs=sa.querySelectorAll('h2,h3,h4'),sc=0;for(var sz=0;sz<shs.length;sz++)if(!se.contains(shs[sz]))sc++;if(sc>=3)ls=sc}}
if(ls)out.push({id:'layerstack',why:'a drawing pinned while '+ls+' text blocks scroll past it, the matching part lighting up'});
}catch(err){}return out})()`;

const HOW: Record<SeenComponent["id"], (c: SeenComponent) => string> = {
  dust: (c) => `use the kit's data-dust="${c.mode ?? "bokeh"}" on the ${c.mode === "wave" ? "full-screen statement section" : "hero"} (dark field, content above it)`,
  bigtitle: () => `put <p class="t-big" data-bigtitle aria-hidden="true">Section name</p> (huge, muted, about 9vw) above the real heading of each major section, with a small numbered row (001, 002) under it`,
  accordion: () => `use the kit's data-accordion with data-acc-item tiles for the services (one open in the accent colour, a feature panel on the right)`,
  marquee: () => `add a looping ticker with data-marquee (two rows running opposite ways, big words) before the footer`,
  scrollwords: () => `use data-scrollwords on the big statement so its words light up as you scroll`,
  poly: () => `use data-poly="3" on the statement or hero for the floating faceted shapes`,
  layerstack: () => `build that section with the kit's data-layerstack: text blocks with data-layer="1"..., and an INLINE svg in data-layer-art whose layers are <g data-layer-part="1">... so the layer matching the text in view lights up as you scroll (never a still <img>)`,
};

/** Plain instructions for the build prompt. Empty when nothing was seen. */
export function componentLines(found: SeenComponent[] | null | undefined): string[] {
  if (!Array.isArray(found) || !found.length) return [];
  const seen = new Set<string>(); const out = ["COMPONENTS SEEN ON THE REFERENCE (build them with the kit's ready components, same style, not a fresh invention):"];
  for (const c of found) { if (!c || !HOW[c.id] || seen.has(c.id)) continue; seen.add(c.id); out.push(`- ${c.id}: the reference has ${String(c.why).slice(0, 120)}; ${HOW[c.id](c)}.`); }
  return out.length > 1 ? out : [];
}
