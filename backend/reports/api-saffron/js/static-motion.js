(function(){
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,IO="IntersectionObserver" in window;
function hidden(el){var s=el.getAttribute("style")||"";if(/opacity:\s*0\.001/.test(s))return true;if(!/opacity:\s*0(;|$)/.test(s))return false;if(el.tagName==="CANVAS"||el.closest("nav,[data-framer-name*='Nav'],[data-framer-name*='Menu']"))return false;if(/position:\s*absolute/.test(s)&&/background/.test(s))return false;return /transform|will-change|transform-origin/.test(s)}
function show(el,i){var word=getComputedStyle(el).display==="inline-block"&&el.tagName==="SPAN";el.style.transition="opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1)";el.style.transitionDelay=(Math.min(i,word?30:8)*(word?40:90))+"ms";el.style.opacity="1";el.style.transform="none"}
var all=[].slice.call(document.querySelectorAll("[style*='opacity']")).filter(hidden);
all.forEach(function(el){var s=el.getAttribute("style")||"";if(/opacity:\s*0\.001/.test(s)&&!/translate[XY]\((?!0px)/.test(s))el.style.transform="translateY(14px)"});
if(reduce||!IO){all.forEach(function(el){el.style.opacity="1";el.style.transform="none"})}
else{var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var el=e.target,p=el.parentElement,sib=p?[].slice.call(p.children).filter(function(c){return all.indexOf(c)>=0}):[el];show(el,Math.max(0,sib.indexOf(el)));io.unobserve(el)})},{threshold:0.1,rootMargin:"0px 0px -5% 0px"});all.forEach(function(el){io.observe(el)})}
[].slice.call(document.querySelectorAll("li.ticker-item")).map(function(li){return li.parentElement}).filter(function(ul,i,a){return a.indexOf(ul)===i}).forEach(function(ul){
var col=getComputedStyle(ul).flexDirection.indexOf("column")===0;ul.style.opacity="1";ul.style.transform="none";if(reduce)return;
[].slice.call(ul.children).forEach(function(li){var c=li.cloneNode(true);c.setAttribute("aria-hidden","true");ul.appendChild(c)});
var box=ul.parentElement;if(box)box.style.overflow="hidden";ul.style.animation=(col?"sm-up":"sm-left")+" "+Math.max(14,ul.children.length*3)+"s linear infinite";
ul.addEventListener("mouseenter",function(){ul.style.animationPlayState="paused"});ul.addEventListener("mouseleave",function(){ul.style.animationPlayState="running"})});
var st=document.createElement("style");st.textContent="@keyframes sm-left{to{transform:translateX(-50%)}}@keyframes sm-up{to{transform:translateY(-50%)}}";document.head.appendChild(st);
var btns=[].slice.call(document.querySelectorAll("[data-framer-name='Hamburger'],[data-framer-name*='Hamburger Icon']"));
var menus=[].slice.call(document.querySelectorAll("[data-framer-name='Mobile Nav Links']"));
function bg(el){for(var e=el;e;e=e.parentElement){var c=getComputedStyle(e).backgroundColor;if(c&&c!=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c}return "#fff"}
menus.forEach(function(m){m.style.transition="opacity .25s";m.style.pointerEvents="none";var c=getComputedStyle(m).backgroundColor;if(!c||c==="transparent"||/,\s*0\)$/.test(c))m.style.backgroundColor=bg(m.parentElement)||bg(document.body)});
btns.forEach(function(b){b.style.cursor="pointer";b.setAttribute("role","button");b.setAttribute("tabindex","0");b.setAttribute("aria-label","Open menu");b.setAttribute("aria-expanded","false");
function t(){var open=b.getAttribute("aria-expanded")!=="true";btns.forEach(function(x){x.setAttribute("aria-expanded",String(open))});menus.forEach(function(m){m.style.opacity=open?"1":"0";m.style.pointerEvents=open?"auto":"none";
var p=m.parentElement;for(var i=0;i<6&&p&&p!==document.body;i++,p=p.parentElement){if(open){if(p.dataset.smH===undefined){p.dataset.smH=p.style.height;p.dataset.smO=p.style.overflow}var cs=getComputedStyle(p);if(cs.overflow!=="visible"||/px$/.test(p.style.height)){p.style.height="auto";p.style.overflow="visible"}}else if(p.dataset.smH!==undefined){p.style.height=p.dataset.smH;p.style.overflow=p.dataset.smO}
if(/nav|navigation|header/i.test(p.getAttribute("data-framer-name")||"")&&getComputedStyle(p).position!=="static")break}})}
b.addEventListener("click",t);b.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();t()}})});
})();
