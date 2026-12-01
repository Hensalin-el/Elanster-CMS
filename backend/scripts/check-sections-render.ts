/* Renders every section design of the Add Section library in a real browser, on a phone (390px) and on a desktop (1440px), with the
   motion kit running, and reports the ones that break: sideways scrolling, a collapsed (near-empty) section, or a part wider than the
   screen. Usage: npx tsx scripts/check-sections-render.ts [all]   (default: only the new w* designs) */
import { SECTION_LIBRARY } from "../src/lib/sections";
import { kitInline, kitNeeds } from "../src/lib/motionkit";
import { evalInSite } from "../src/lib/rendercheck";
import type { DraftFile } from "../src/db/schema";

const onlyNew = process.argv[2] !== "all";
const TOKENS = ":root{--primary:#0f3d4a;--accent:#c2410c;--background:#fdf8ee;--surface:#f4ecdb;--text:#10242b;--muted:#4f6268;--border:#e3dac6;--bg:#fdf8ee;--ink:#10242b;--line:#e3dac6;--bg-alt:#f4ecdb}body{margin:0;font-family:system-ui,sans-serif}";
const types = SECTION_LIBRARY.filter((t) => t.place !== "header" && t.place !== "footer").map((t) => ({ key: t.key, vs: t.variants.filter((v) => !onlyNew || /^w[a-g]\d/.test(v.id)) })).filter((t) => t.vs.length);
// a broken design on purpose (wider than a phone, and collapsed), so a run that reports nothing is known to be able to see a problem
if (process.env.SANITY) types.unshift({ key: "sanity", vs: [{ id: "broken", name: "x", description: "x", html: `<section style="height:40px"><div style="width:900px">too wide</div></section>` }] });
const ids = [...new Set(types.flatMap((t) => t.vs.flatMap((v) => kitNeeds(v.html))))]; const kit = kitInline(ids);
const MEASURE = `(async()=>{const W=innerWidth;for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}await new Promise(r=>setTimeout(r,900));scrollTo(0,0);
const out=[];for(const s of document.querySelectorAll('[data-v]')){const sec=s.firstElementChild;if(!sec)continue;const r=sec.getBoundingClientRect();const id=s.getAttribute('data-v');
if(r.height<120)out.push(id+': collapsed ('+Math.round(r.height)+'px tall)');
let wide=0;for(const e of sec.querySelectorAll('*')){const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+4&&getComputedStyle(e).position!=='fixed'){let clip=false;for(let p=e.parentElement;p&&p!==s;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o!=='visible'){clip=true;break}}if(!clip){wide++;}}}
if(wide)out.push(id+': '+wide+' part(s) wider than the screen')}
if(document.documentElement.scrollWidth>W+4)out.push('PAGE scrolls sideways ('+document.documentElement.scrollWidth+'px)');return out})()`;

(async () => {
  const problems: string[] = []; let n = 0;
  for (const t of types) {
    const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${kit.css}${TOKENS}</style></head><body>${t.vs.map((v) => `<div data-v="${t.key}/${v.id}">${v.html}</div>`).join("\n")}<script>${kit.js.replace(/<\//g, "<\\/")}</script></body></html>`;
    for (const width of [390, 1440]) {
      const r = await evalInSite([{ path: "index.html", content: html }] as DraftFile[], MEASURE, { width, height: 900, timeoutMs: 90_000 });
      if (r.error) problems.push(`${t.key} @${width}: could not render (${r.error.slice(0, 80)})`);
      for (const p of (r.value as string[] | undefined) ?? []) problems.push(`@${width} ${p}`);
    }
    n += t.vs.length; process.stdout.write(`${t.key} (${t.vs.length}) `);
  }
  console.log(`\n${n} designs checked at 390px and 1440px; ${problems.length} problem(s)`);
  for (const p of problems) console.log("- " + p);
  process.exit(0);
})();
