import type { KitModule } from "./motionkit";

/* Section components found by watching premium SaaS references scroll (plat-form.framer.ai and the family of templates like it), written here as our own kit modules.
   The builder no longer redraws these from nothing on every site: it puts a data attribute on a box and the kit supplies the motion and the look.
     dust       the banner's living background: drifting specks and soft glowing discs on black (mode "bokeh"), or a dense band that flows in slow waves around a bright core (mode "wave")
     accordion  a row of tiles where one is open (the accent colour) and the others are collapsed numbers; it changes on hover, focus or click and cycles by itself
     bigtitle   the huge muted section title that rises into place when it is seen
   Like every kit module: driven by data attributes, the content is simply shown without JavaScript, everything stands still for reduced motion, colours come from the site's own variables. */

export const COMPONENT_KIT: KitModule[] = [
  { id: "dust", use: "the banner's living background: slow drifting specks and soft glowing discs on a dark field (bokeh), or a dense band of specks flowing in waves around a bright core (wave); our own drawn stand-in for the reference's particle background",
    doc: `data-dust="bokeh" or data-dust="wave" on a hero or statement section (give it a dark background; --bg-dark if defined, else the section's own background shows through). The kit puts a canvas behind the content and keeps the content above it. "bokeh": about 150 tiny specks and 35 big soft discs drift slowly, twinkling, and shift a little as the page scrolls; best for heroes. "wave": about 600 specks in a diagonal band that ripple in sine waves around a pulsing core; best for a full-screen statement (min-height:100vh, text at the bottom). Optional data-dust-count="300" sets how many specks. The canvas pauses when off screen and shows one still frame for reduced motion.`,
    js: String.raw`function dust(){each('[data-dust]',function(box){if(box.__dust)return;box.__dust=1;var mode=box.getAttribute('data-dust')==='wave'?'wave':'bokeh',cv=d.createElement('canvas');cv.className='dust-cv';cv.setAttribute('aria-hidden','true');box.insertBefore(cv,box.firstChild);var ctx=cv.getContext('2d');if(!ctx)return;var W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,1.5),ps=[],on=false,want=parseInt(box.getAttribute('data-dust-count'),10)||0,sy=window.scrollY;function gauss(){return(Math.random()+Math.random()+Math.random()+Math.random()-2)/2}
function build(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.max(1,W*dpr);cv.height=Math.max(1,H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ps=[];var n=want||(mode==='wave'?(W<700?260:620):(W<700?60:150)),i,u,cy,big;
for(i=0;i<n;i++){if(mode==='wave'){u=Math.random();cy=H*.58-Math.sin(u*Math.PI)*H*.06;big=Math.random()<.07;ps.push({bx:u*W,by:cy+gauss()*H*(Math.random()<.35?.42:.13),r:big?5+Math.random()*11:.5+Math.random()*1.5,a:big?.1+Math.random()*.22:.18+Math.random()*.6,sp:.5+Math.random()*1.2,ph:Math.random()*6.28,amp:10+Math.random()*34,big:big})}else{ps.push({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*1.7,a:.15+Math.random()*.6,vx:(Math.random()-.3)*.2,vy:(Math.random()-.55)*.18,ph:Math.random()*6.28,big:false})}}
if(mode==='bokeh'){for(i=0;i<(W<700?14:36);i++)ps.push({x:Math.random()*W,y:Math.random()*H,r:6+Math.random()*20,a:.12+Math.random()*.3,vx:(Math.random()-.3)*.15,vy:(Math.random()-.55)*.12,ph:Math.random()*6.28,big:true})}}
function disc(x,y,r,a){var g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(235,232,228,'+a.toFixed(3)+')');g.addColorStop(1,'rgba(235,232,228,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill()}
function draw(t){ctx.clearRect(0,0,W,H);var dy=window.scrollY-sy,pulse=.8+.2*Math.sin(t/1800),k,p,x,y,tw;sy=window.scrollY;
if(mode==='wave'){var core=ctx.createRadialGradient(W/2,H*.56,0,W/2,H*.56,Math.min(W,H)*.42);core.addColorStop(0,'rgba(210,214,224,'+(.2*pulse).toFixed(3)+')');core.addColorStop(.35,'rgba(120,125,140,'+(.07*pulse).toFixed(3)+')');core.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=core;ctx.fillRect(0,0,W,H)}
for(k=0;k<ps.length;k++){p=ps[k];tw=.65+.35*Math.sin(t/1100+p.ph);
if(mode==='wave'){x=p.bx+Math.sin(t*.0005*p.sp+p.by*.008+p.ph)*p.amp+Math.cos(t*.0003+p.bx*.004)*8;y=p.by+Math.cos(t*.0004*p.sp+p.bx*.006+p.ph)*p.amp*.7+Math.sin(t*.0008+p.bx*.01)*10}
else{p.x+=p.vx;p.y+=p.vy-dy*(p.big?.1:.04);if(p.x<-30)p.x=W+30;if(p.x>W+30)p.x=-30;if(p.y<-30)p.y=H+30;if(p.y>H+30)p.y=-30;x=p.x;y=p.y}
if(p.big)disc(x,y,p.r,p.a*tw);else{ctx.fillStyle='rgba(240,236,232,'+(p.a*tw).toFixed(3)+')';ctx.fillRect(x,y,p.r,p.r)}}
if(mode==='wave'){ctx.fillStyle='rgba(255,255,255,'+(.7*pulse).toFixed(3)+')';ctx.beginPath();ctx.arc(W/2,H*.56,1.8,0,6.283);ctx.fill()}}
build();window.addEventListener('resize',build);if(rm){draw(0);return}
var o=io(function(es){on=es[0].isIntersecting});if(o)o.observe(box);else on=true;(function loop(t){requestAnimationFrame(loop);if(on&&!d.hidden)draw(t)})(0)})}`,
    css: String.raw`[data-dust]{position:relative;isolation:isolate}
.dust-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1}` },
  { id: "accordion", use: "a row of tiles where one is open in the accent colour and the rest are collapsed numbers; it changes on hover, focus or click and cycles by itself (the reference's services block)",
    doc: `<div data-accordion> with children <article data-acc-item tabindex="0"> that each hold <span class="acc-n">01</span>, an <h3> and a <p>, plus optionally one <aside class="acc-panel"> (a wide feature panel on the right) and a <b data-acc-count>1/4</b> anywhere inside. The first item gets is-on on its own. Open item: flex-grows and fills with the accent colour (text uses --on-accent); closed items show only their number. Hover, focus or click opens an item; when nobody is pointing it moves to the next one every 3.2 s while on screen. Set a height on the box (about 400px); below 820px the tiles stack.`,
    js: String.raw`function accordion(){each('[data-accordion]',function(box){if(box.__acc)return;box.__acc=1;var items=[].slice.call(box.querySelectorAll('[data-acc-item]'));if(!items.length)return;var cnt=box.querySelector('[data-acc-count]'),cur=0,hold=false,seen=false;function open(i){cur=i;items.forEach(function(el,k){el.classList.toggle('is-on',k===i);el.setAttribute('aria-expanded',k===i?'true':'false')});if(cnt)cnt.textContent=(i+1)+'/'+items.length}
items.forEach(function(el,k){el.addEventListener('mouseenter',function(){hold=true;open(k)});el.addEventListener('focus',function(){open(k)});el.addEventListener('click',function(){open(k)})});box.addEventListener('mouseleave',function(){hold=false});open(0);
var o=io(function(es){seen=es[0].isIntersecting});if(o)o.observe(box);if(!rm)setInterval(function(){if(seen&&!hold)open((cur+1)%items.length)},3200)})}`,
    css: String.raw`[data-accordion]{display:flex;gap:8px}
[data-acc-item]{position:relative;flex:1 1 0;min-width:0;background:var(--bg-alt,#f4f4f5);color:var(--ink,#111);border-radius:12px;padding:22px;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;transition:flex .7s cubic-bezier(.22,.8,.2,1),background .45s,color .45s}
[data-acc-item].is-on{flex:3.6 1 0;background:var(--accent,#2563eb);color:var(--on-accent,#fff)}
[data-acc-item] .acc-n{position:absolute;left:22px;top:20px;font-size:clamp(28px,3vw,44px);letter-spacing:-.05em;color:var(--muted,#777);transition:left .5s,color .4s}
[data-acc-item].is-on .acc-n{left:22px;color:inherit;opacity:.8}
[data-acc-item] h3,[data-acc-item] p{margin:0;opacity:0;max-height:0;overflow:hidden;transition:opacity .4s,max-height .6s}
[data-acc-item].is-on h3{opacity:1;max-height:80px;margin-bottom:8px;transition-delay:.15s}
[data-acc-item].is-on p{opacity:1;max-height:140px;transition-delay:.2s}
[data-accordion] .acc-panel{flex:4.4 1 0;background:var(--bg-alt,#f4f4f5);border-radius:12px;padding:22px;display:flex;flex-direction:column;justify-content:space-between}
@media (max-width:820px){[data-accordion]{flex-direction:column}[data-acc-item]{flex:none;min-height:72px}[data-acc-item].is-on{min-height:230px}[data-accordion] .acc-panel{flex:none}}
@media (prefers-reduced-motion:reduce){[data-acc-item],[data-acc-item] h3,[data-acc-item] p{transition:none}}` },
  { id: "bigtitle", use: "a huge muted section title (the reference's 'Our Services' style) that rises into place when it is seen",
    doc: `<p class="t-big" data-bigtitle aria-hidden="true">Our Services</p> above each section's real <h2>: the huge title is decoration (aria-hidden) and the h2 stays the heading. Style it yourself at about clamp(54px,9.5vw,150px), weight 400, letter-spacing -.055em, colour a muted grey; the kit only moves it: it rises 70px and fades in when 8% of the screen into view, once.`,
    js: String.raw`function bigtitle(){each('[data-bigtitle]',function(el){if(rm){el.classList.add('is-in');return}var o=io(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');o.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});if(o)o.observe(el);else el.classList.add('is-in')})}`,
    css: String.raw`.js [data-bigtitle]{opacity:0;transform:translateY(70px);transition:opacity .9s ease,transform .9s cubic-bezier(.22,.8,.2,1)}
.js [data-bigtitle].is-in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.js [data-bigtitle]{opacity:1;transform:none;transition:none}}` },
  { id: "pixels", use: "a product picture or product screen that appears square by square: a grid of blocks in the page's ground colour covers it and the blocks vanish one at a time in random order when it scrolls into view (the reference's featured product and article cards)",
    doc: `data-pixels on the box that holds a product picture, a drawn product screen (data-mockscreen, canvas data-art, data-isocube) or the client's photo: <figure data-pixels><img ...></figure>. Optional data-pixels="70" sets the block size in pixels (default 70; 40 to 90 looks right), data-pixels-color="#16171a" the block colour (default: the section's background, else --bg). The kit lays the blocks over the box (the content underneath is complete and unchanged, so without JavaScript or for reduced motion it simply shows), and when the box is a fifth in view they vanish one by one in random order over about 1.1 s. Use it on every product picture and card picture of the section the reference does this in, not on text.`,
    js: String.raw`function pixels(){each('[data-pixels]',function(box){if(box.__px||rm)return;box.__px=1;var sz=Math.max(24,Math.min(160,parseInt(box.getAttribute('data-pixels'),10)||70)),col=box.getAttribute('data-pixels-color');if(!col){var p=box.parentElement;while(p&&!col){var c=getComputedStyle(p).backgroundColor;if(c&&c!=='transparent'&&!/rgba\([^)]*,\s*0\)$/.test(c))col=c;p=p.parentElement}col=col||(getComputedStyle(d.documentElement).getPropertyValue('--bg')||'#fff').trim()}
if(getComputedStyle(box).position==='static')box.style.position='relative';var g=d.createElement('div');g.className='px-grid';g.setAttribute('aria-hidden','true');box.appendChild(g);var cells=[];function lay(){var r=box.getBoundingClientRect(),cs=Math.ceil(r.width/sz),rs=Math.ceil(r.height/sz),n=Math.min(cs*rs,900);g.style.gridTemplateColumns='repeat('+cs+','+sz+'px)';g.style.gridAutoRows=sz+'px';while(cells.length<n){var c=d.createElement('i');c.style.background=col;g.appendChild(c);cells.push(c)}while(cells.length>n)g.removeChild(cells.pop())}lay();addEventListener('resize',function(){if(g.parentNode)lay()});
var o=io(function(es){if(!es[0].isIntersecting)return;o.unobserve(box);var order=cells.slice();for(var i=order.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=order[i];order[i]=order[j];order[j]=t}var step=1100/Math.max(1,order.length);order.forEach(function(c,k){setTimeout(function(){c.style.opacity='0'},k*step)});setTimeout(function(){if(g.parentNode)g.parentNode.removeChild(g)},1500)},{threshold:.2});if(o)o.observe(box);else g.parentNode.removeChild(g)})}`,
    css: String.raw`[data-pixels]{overflow:hidden}
.px-grid{position:absolute;inset:0;display:grid;pointer-events:none;z-index:2}
.px-grid i{display:block;transition:opacity .12s linear}
@media (prefers-reduced-motion:reduce){.px-grid{display:none}}
@media print{.px-grid{display:none}}` },
];

/** The data attribute that triggers each component module (merged into motionkit's TRIGGERS). */
export const COMPONENT_TRIGGERS: Record<string, string> = { dust: "data-dust", accordion: "data-accordion", bigtitle: "data-bigtitle", pixels: "data-pixels" };
