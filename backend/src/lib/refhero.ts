/* Frame-by-frame measurement of the opening animation of a live reference. A script injected before the page's own code records, every animation frame for the first
   4.5 seconds, where each visible element is and how opaque it is. From that this module works out, per element: how far and from which side it travels, when it starts
   (relative to the first thing that moves), how long it takes and whether it fades. These are the exact numbers an AI (or a person) needs to reproduce the opening
   sequence, instead of guessing "fade up". Only structure is returned (tag and class), never the reference's words. */

export type HeroTrack = { els: string[]; rows: Array<Array<number | number[]>> };   // rows[frame] = [timeMs, [left, top, opacity, width], ...]

/** Runs before the page's own code (ES5). Collects up to 500 visible elements once the DOM has content, then samples them on every frame for 4.5 s into window.__heroTrack. */
export const HERO_TRACK = String.raw`(function(){var L=window.__heroTrack={els:[],rows:[]},t0=performance.now(),tracked=null;
function hint(e){try{var c=String(e.getAttribute('class')||'').trim().split(/\s+/)[0]||'';return e.tagName.toLowerCase()+(c?'.'+c.slice(0,24):'')}catch(x){return 'el'}}
function pick(){var all=document.querySelectorAll('main *, a, button, canvas'),out=[];for(var i=0;i<all.length&&out.length<500;i++){var e=all[i],r=e.getBoundingClientRect();if(r.width<14||r.height<8||r.top>innerHeight+200)continue;var own=0;for(var c=e.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&c.nodeValue.trim())own=1;var t=e.tagName;if(own||t==='IMG'||t==='CANVAS'||t==='A'||t==='BUTTON'||t==='svg'||t==='SVG')out.push(e)}return out}
function frame(){var t=performance.now()-t0;if(!tracked&&document.body&&document.querySelectorAll('main *').length>40){tracked=pick();L.els=tracked.map(hint)}
if(tracked){var row=[Math.round(t)];for(var i=0;i<tracked.length;i++){var r=tracked[i].getBoundingClientRect(),s=getComputedStyle(tracked[i]);row.push([Math.round(r.left),Math.round(r.top),+s.opacity,Math.round(r.width)])}L.rows.push(row)}
if(t<4500)requestAnimationFrame(frame)}
requestAnimationFrame(frame)})()`;

export type HeroMove = { target: string; from: "left" | "right" | "above" | "below" | "none"; distance: number; fade: boolean; startMs: number; durationMs: number; count: number };

/** Per element: the travel from its first tracked frame to its final position, and when that began and ended. Elements that never settle (continuous motion) or only
 *  shift because styles had not loaded yet (the very first frames) are left out. */
export function heroMoves(tr: HeroTrack | null | undefined): HeroMove[] {
  if (!tr || !Array.isArray(tr.rows) || tr.rows.length < 20 || !tr.els?.length) return [];
  const rows = tr.rows; const lastT = rows[rows.length - 1][0] as number;
  const startFrame = Math.max(1, rows.findIndex((r) => (r[0] as number) >= 350));   // before ~350 ms the stylesheet may not have applied: the first frames are unstyled
  const raw: HeroMove[] = [];
  tr.els.forEach((target, i) => {
    const seq = rows.map((r) => r[i + 1] as number[]); const fin = seq[seq.length - 1]; const f0 = seq[startFrame];
    if (!fin || !f0) return;
    const dx = f0[0] - fin[0], dy = f0[1] - fin[1], dop = f0[2] - fin[2];
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && Math.abs(dop) < 0.1) return;
    const dist = (r: number[]) => Math.abs(r[0] - fin[0]) + Math.abs(r[1] - fin[1]) + Math.abs(r[2] - fin[2]) * 100;
    const d0 = dist(f0); let begin = -1, end = -1;
    for (let k = startFrame; k < rows.length; k++) { const v = dist(seq[k]); const t = rows[k][0] as number; if (begin < 0 && Math.abs(v - d0) > 3) begin = t; if (v > 1.5) end = t; }
    if (begin < 0 || end < 0 || end >= lastT - 60 || end - begin < 120) return;   // never settled, or a blip
    const side = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "above" : "below");
    const distance = Math.round((side === "left" || side === "right" ? Math.abs(dx) : Math.abs(dy)) / 5) * 5;
    raw.push({ target, from: distance >= 6 ? side : "none", distance, fade: f0[2] < fin[2] - 0.1, startMs: begin, durationMs: Math.round((end - begin) / 50) * 50, count: 1 });
  });
  if (!raw.length) return [];
  const t0 = Math.min(...raw.map((m) => m.startMs));
  const groups = new Map<string, HeroMove>();
  for (const m of raw) {
    const start = Math.round((m.startMs - t0) / 50) * 50;
    const key = `${m.target}|${m.from}|${Math.round(m.distance / 20) * 20}|${m.fade}|${Math.round(start / 100)}`;
    const g = groups.get(key); if (g) g.count++; else groups.set(key, { ...m, startMs: start });
  }
  return [...groups.values()].sort((a, b) => a.startMs - b.startMs || b.count - a.count).slice(0, 24);
}

/** The sequence as plain sentences for the build prompt, in the order it plays. */
export function heroTimelineLines(moves: HeroMove[]): string[] {
  if (!moves.length) return [];
  const out = ["MEASURED OPENING SEQUENCE (frame by frame; times are after the first element starts moving; reproduce these distances, order and durations, not a generic fade up):"];
  for (const m of moves) {
    const way = m.from === "none" ? "fades in place" : `travels ${m.distance}px in from the ${m.from === "above" ? "top" : m.from === "below" ? "bottom" : m.from}`;
    out.push(`- ${m.target}${m.count > 1 ? ` (${m.count} like it)` : ""}: ${way}${m.fade && m.from !== "none" ? " while fading" : m.from !== "none" ? ", no fade" : ""}; starts +${m.startMs} ms, takes about ${m.durationMs} ms.`);
  }
  return out;
}
