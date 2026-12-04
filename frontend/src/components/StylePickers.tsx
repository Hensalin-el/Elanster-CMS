"use client";
/* Two no-code pickers for the editor's Edit panel:
   - GradientPicker: a gradient made by choosing, never typed: straight or round, the direction as arrows, 2 or 3 colours, ready-made
     gradients from the site's own colours, and a live preview. It writes a plain CSS gradient the server checks again (lib/elementstyle.ts).
   - ShapePicker: picture and box shapes as small drawn buttons (rounded, circle, pill, arch, blob, hexagon, diamond, slant). The server
     turns the shape's name into fixed CSS. */
import { useMemo, useState } from "react";

export type Grad = { kind: "linear" | "radial"; angle: number; stops: string[]; own?: boolean };
export const gradCss = (g: Grad) => g.kind === "radial"
  ? `radial-gradient(circle at center, ${g.stops.map((c, i) => `${c} ${Math.round((i / (g.stops.length - 1)) * 100)}%`).join(", ")})`
  : `linear-gradient(${g.angle}deg, ${g.stops.map((c, i) => `${c} ${Math.round((i / (g.stops.length - 1)) * 100)}%`).join(", ")})`;
const DIRS: [number, string, string][] = [[0, "↑", "To the top"], [45, "↗", "To the top right"], [90, "→", "To the right"], [135, "↘", "To the bottom right"], [180, "↓", "To the bottom"], [225, "↙", "To the bottom left"], [270, "←", "To the left"], [315, "↖", "To the top left"]];
const hex6 = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : /^#[0-9a-f]{3}$/i.test(c) ? "#" + c.slice(1).split("").map((x) => x + x).join("").toLowerCase() : "#000000");

/** Ready-made gradients: from the site's own colours first (so they match the brand), then a few calm general ones. */
const hsl = (h: string) => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); return { s, l }; };
/** A colour mixed toward white (amt > 0) or black (amt < 0), for a one-colour brand's second stop. */
const shade = (h: string, amt: number) => "#" + [16, 8, 0].map((sh) => { const c = (parseInt(h.slice(1), 16) >> sh) & 255; return Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt)).toString(16).padStart(2, "0"); }).join("");
function presets(siteColours: string[]): Grad[] {
  // the brand's colourful colours first: a site's stylesheet usually lists its near-black backgrounds and near-white text before its accent
  const all = [...new Set(siteColours.map(hex6))];
  const c = all.filter((x) => { const { s, l } = hsl(x); return s > 0.3 && l > 0.2 && l < 0.85; }).sort((a, b) => hsl(b).s - hsl(a).s).slice(0, 3);
  const dark = all.find((x) => hsl(x).l < 0.15) ?? "#111111";
  const own: Grad[] = [];
  if (c.length >= 2) own.push({ kind: "linear", angle: 135, stops: [c[0], c[1]] });
  if (c.length >= 3) own.push({ kind: "linear", angle: 90, stops: [c[0], c[1], c[2]] });
  if (c.length >= 1) own.push({ kind: "linear", angle: 135, stops: [c[0], shade(c[0], 0.35)] }, { kind: "linear", angle: 180, stops: [c[0], dark] }, { kind: "radial", angle: 0, stops: [c[0], dark] });
  const general: Grad[] = [{ kind: "linear", angle: 135, stops: ["#ff7a59", "#ffb36b"] }, { kind: "linear", angle: 135, stops: ["#5b6cff", "#9b5bff"] }, { kind: "linear", angle: 180, stops: ["#0f2027", "#2c5364"] },
    { kind: "linear", angle: 135, stops: ["#11998e", "#38ef7d"] }, { kind: "radial", angle: 0, stops: ["#fdfbfb", "#e2d1c3"] }];
  return [...own.map((g) => ({ ...g, own: true })), ...general].slice(0, 8);
}

export function GradientPicker({ label, siteColours, onApply, onRemove, text = false }: { label: string; siteColours: string[]; onApply: (css: string) => void; onRemove: () => void; text?: boolean }) {
  const ready = useMemo(() => presets(siteColours), [siteColours]);
  const [g, setG] = useState<Grad>(ready[0] ?? { kind: "linear", angle: 135, stops: ["#ff7a59", "#5b6cff"] });
  const css = gradCss(g);
  const setStop = (i: number, c: string) => setG((x) => ({ ...x, stops: x.stops.map((s, k) => (k === i ? c : s)) }));
  return (<div className="gp" role="group" aria-label={label}>
    <style>{`.gp{display:grid;gap:8px}.gp-prev{height:46px;border-radius:10px;border:1px solid var(--line);display:grid;place-items:center;font:800 22px system-ui,sans-serif}
.gp-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.gp-sw{width:30px;height:30px;border-radius:8px;border:1px solid var(--line);cursor:pointer;padding:0}.gp-sw:hover,.gp-sw:focus-visible{outline:2px solid var(--orange);outline-offset:1px}
.gp-dir{width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--card);cursor:pointer;font-size:15px;line-height:1;color:var(--ink)}.gp-dir[aria-pressed=true]{background:var(--dark);color:#fff;border-color:var(--dark)}
.gp-seg{display:inline-flex;border:1px solid var(--line);border-radius:9px;overflow:hidden}.gp-seg button{border:0;background:var(--card);padding:5px 10px;font:600 12px system-ui,sans-serif;cursor:pointer;color:var(--ink)}.gp-seg button[aria-pressed=true]{background:var(--dark);color:#fff}
.gp input[type=color]{width:38px;height:30px;padding:2px;border-radius:8px}`}</style>
    <div className="gp-prev" style={text ? { background: css, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : { background: css }} aria-hidden="true">{text ? "Aa Gradient" : ""}</div>
    <div className="gp-row" aria-label="Ready-made gradients">{ready.map((p, i) => <button key={i} type="button" className="gp-sw" style={{ background: gradCss(p) }} title="Use this gradient" aria-label={`Ready-made gradient ${i + 1}${p.own ? " (from your site's colours)" : ""}`} onClick={() => setG(p)} />)}</div>
    <div className="gp-row"><span className="gp-seg" role="group" aria-label="Gradient type"><button type="button" aria-pressed={g.kind === "linear"} onClick={() => setG((x) => ({ ...x, kind: "linear" }))}>Straight</button><button type="button" aria-pressed={g.kind === "radial"} onClick={() => setG((x) => ({ ...x, kind: "radial" }))}>Round</button></span></div>
    {g.kind === "linear" && <div className="gp-row" role="group" aria-label="Direction">{DIRS.map(([a, arrow, name]) => <button key={a} type="button" className="gp-dir" aria-pressed={g.angle === a} title={name} aria-label={name} onClick={() => setG((x) => ({ ...x, angle: a }))}>{arrow}</button>)}</div>}
    <div className="gp-row" aria-label="Colours">{g.stops.map((s, i) => <input key={i} type="color" aria-label={`Colour ${i + 1}`} value={hex6(s)} onChange={(e) => setStop(i, e.target.value)} />)}
      {g.stops.length < 3 ? <button type="button" className="btn sm" onClick={() => setG((x) => ({ ...x, stops: [...x.stops, x.stops[x.stops.length - 1]] }))}>+ Colour</button>
        : <button type="button" className="btn sm" onClick={() => setG((x) => ({ ...x, stops: x.stops.slice(0, 2) }))}>− Colour</button>}</div>
    <div className="gp-row"><button type="button" className="btn dark sm" onClick={() => onApply(css)}>Use this gradient</button><button type="button" className="btn sm" onClick={onRemove}>Remove gradient</button></div>
  </div>);
}

const SHAPE_LIST: [string, string, React.CSSProperties][] = [
  ["none", "Original", { borderRadius: 2 }], ["rounded", "Rounded", { borderRadius: 7 }], ["circle", "Circle", { borderRadius: "50%" }], ["pill", "Pill", { borderRadius: 999, height: 18, alignSelf: "center" }],
  ["arch", "Arch", { borderRadius: "999px 999px 0 0", height: 30 }], ["blob", "Blob", { borderRadius: "42% 58% 63% 37% / 41% 44% 56% 59%" }],
  ["hexagon", "Hexagon", { clipPath: "polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)" }], ["diamond", "Diamond", { clipPath: "polygon(50% 0,100% 50%,50% 100%,0 50%)" }],
  ["slant", "Slanted edge", { clipPath: "polygon(0 0,100% 0,100% 80%,0 100%)" }],
];
export function ShapePicker({ onPick }: { onPick: (shape: string) => void }) {
  return (<div role="group" aria-label="Shape" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
    {SHAPE_LIST.map(([id, name, look]) => <button key={id} type="button" title={name} aria-label={name} onClick={() => onPick(id)}
      style={{ display: "grid", justifyItems: "center", gap: 3, padding: "6px 2px", border: "1px solid var(--line)", borderRadius: 10, background: "var(--card)", cursor: "pointer", color: "var(--ink)", font: "600 10.5px system-ui,sans-serif" }}>
      <span aria-hidden="true" style={{ width: 26, height: 26, display: "flex" }}><span style={{ width: 26, height: 26, background: "linear-gradient(135deg,var(--orange),#f6b48f)", ...look }} /></span>{name}</button>)}
  </div>);
}
