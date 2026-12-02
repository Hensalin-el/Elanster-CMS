"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FileText, FolderOpen, Globe2, LayoutTemplate, MousePointer2, Pencil, Plus, Rocket, Sparkles, Users } from "lucide-react";
import { api } from "@/components/ui";
import { type Ref } from "@/lib/gallery";

/* The Super Admin home: a wall of website designs drawn like thumbnails in a design tool, slowly sliding past in three rows (instant, nothing to load),
   a short "how the design tool works" strip, and the numbers. One screen, no scrolling. */

const PAL: Record<string, [string, string, string]> = { // [background, accent, ink]
  aurora: ["#14102b", "#8a5cf6", "#f4f1ff"], bento: ["#f4f1ea", "#f26f2c", "#1d1a16"], gradient: ["#ffe7f1", "#d6457a", "#2a1020"], minimal: ["#ffffff", "#161a26", "#161a26"],
  midnight: ["#0d1522", "#18a0b5", "#e9f6f9"], soft: ["#eef3ff", "#3b7bf2", "#14203d"], neo: ["#fff6c9", "#161a26", "#161a26"], olive: ["#eef3e2", "#5a7a2a", "#1c2610"],
  gold: ["#fbf3df", "#c28a00", "#2a2108"], berry: ["#fdebf3", "#b0245f", "#2a0f1b"], indigo: ["#eceaff", "#4a3fd1", "#16123d"], plum: ["#f5e9fb", "#8a3fb0", "#25102f"],
  ember: ["#2a1410", "#f26f2c", "#fff1ea"], forest: ["#e7f2ea", "#1f9d55", "#0f2a1a"],
};
const FALL: [string, string, string][] = [["#fff4ec", "#f26f2c", "#2a160a"], ["#eef6ff", "#3b7bf2", "#10203d"], ["#f1fbf3", "#1f9d55", "#0f2a1a"], ["#faf0ff", "#8a3fb0", "#25102f"], ["#fffbe9", "#c28a00", "#2a2108"]];
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const pal = (c: Ref) => PAL[Object.keys(PAL)[hash(c.slug) % Object.keys(PAL).length]] ?? FALL[hash(c.slug) % FALL.length];

const line = (w: number, ink: string, o = .75, h = 4) => <i style={{ display: "block", width: `${w}%`, height: h, borderRadius: 3, background: ink, opacity: o }} />;

/** The creator's own cover picture of the design (loaded straight from the listing, never stored); the drawn page stands in until it arrives or if it fails. */
function Cover({ r }: { r: Ref }) {
  const [ok, setOk] = useState(true), [on, setOn] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element -- remote marketplace picture, any host
  return ok ? <img className={"dw-img" + (on ? " on" : "")} src={r.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={() => setOn(true)} onError={() => setOk(false)} /> : null;
}

/** One website drawn as a small page: a bar on top, then one of six layouts. */
function Mock({ c }: { c: Ref }) {
  const [bg, ac, ink] = pal(c); const k = hash(c.slug) % 6;
  const nav = <div className="dw-nav"><b style={{ background: ac }} /><span style={{ background: ink }} /><span style={{ background: ink }} /><span style={{ background: ink }} /><em style={{ background: ac }} /></div>;
  const btn = <em className="dw-btn" style={{ background: ac }} />;
  const img = (r = 10): React.CSSProperties => ({ background: `linear-gradient(135deg, ${ac}, ${ink})`, opacity: .85, borderRadius: r });
  let body: React.ReactNode;
  if (k === 0) body = <div className="dw-b dw-l"><div className="dw-t">{line(80, ink, .9, 7)}{line(60, ink, .9, 7)}{line(85, ink, .35)}{line(70, ink, .35)}{btn}</div><div className="dw-im" style={img(12)} /></div>;
  else if (k === 1) body = <div className="dw-b dw-c"><div className="dw-t" style={{ alignItems: "center" }}>{line(70, ink, .9, 7)}{line(45, ink, .35)}{btn}</div><div className="dw-row">{[0, 1, 2].map((i) => <div key={i} style={{ background: ink, opacity: .09 + i * .03, borderRadius: 6 }} />)}</div></div>;
  else if (k === 2) body = <div className="dw-b dw-bento"><div style={{ background: ac, gridRow: "span 2", borderRadius: 8 }} /><div style={{ background: ink, opacity: .12, borderRadius: 8 }} /><div style={{ ...img(8), opacity: .6 }} /><div style={{ background: ink, opacity: .08, gridColumn: "span 2", borderRadius: 8 }} /></div>;
  else if (k === 3) body = <div className="dw-b dw-s"><div style={{ ...img(0), borderRadius: 0, margin: "-1px 0 -1px -1px" }} /><div className="dw-t" style={{ padding: "8px 10px" }}>{line(75, ink, .9, 6)}{line(90, ink, .35)}{line(60, ink, .35)}{btn}</div></div>;
  else if (k === 4) body = <div className="dw-b dw-bl"><div style={{ ...img(6), height: 30 }} />{[0, 1, 2].map((i) => <div key={i} className="dw-li"><span style={{ background: ac, opacity: .7 }} />{line(70 - i * 8, ink, .45)}</div>)}</div>;
  else body = <div className="dw-b dw-c"><div style={{ position: "absolute", right: -20, top: 14, width: 90, height: 90, borderRadius: "50%", background: `radial-gradient(circle at 30% 30%, ${ac}, transparent 70%)` }} /><div className="dw-t" style={{ position: "relative" }}>{line(65, ink, .95, 8)}{line(48, ink, .95, 8)}{line(55, ink, .35)}{btn}</div></div>;
  return <div className="dw-mock" style={{ background: bg }}>{nav}{body}</div>;
}

const CSS = `
.dw{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:12px}
.dw-top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.dw-top h1{margin:6px 0 0;font-size:clamp(24px,2.6vw,36px);line-height:1.05}
.dw-top p{margin:6px 0 0;color:var(--muted);font-size:14px;max-width:520px}
.dw-act{display:flex;gap:8px;flex-wrap:wrap}
.dw-wall:is(*)>.dw-glow{position:absolute;inset:-20%;z-index:0;pointer-events:none;background:radial-gradient(40% 50% at 20% 30%,rgba(242,111,44,.28),transparent 70%),radial-gradient(40% 50% at 80% 70%,rgba(106,76,255,.24),transparent 70%)}
.dw-tools{position:absolute;inset:0;z-index:4;pointer-events:none}
.dw-tools>span{position:absolute;display:flex;align-items:center;gap:6px;padding:6px 11px;border-radius:12px;background:rgba(255,255,255,.95);color:#161a26;border:1px solid rgba(20,24,40,.1);font-size:12px;font-weight:600;box-shadow:0 14px 30px -14px rgba(60,40,120,.45);backdrop-filter:blur(8px);animation:dw-fl 6s ease-in-out infinite}
.dw-pal{left:5%;bottom:9%}.dw-pal i{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.25)}
.dw-font{right:6%;top:9%;animation-delay:-2s !important}.dw-font b{font-size:16px;font-family:Georgia,serif}
.dw-ai{right:9%;bottom:10%;color:#fff !important;border:0 !important;background:linear-gradient(135deg,#ff8a4c,#ff3d9a) !important;animation-delay:-4s !important}
.dw-sel{left:30%;top:11%;width:19%;height:34%;padding:0 !important;background:transparent !important;border:2px solid #4c8bf5;border-radius:4px !important;box-shadow:none !important;animation:none !important;backdrop-filter:none !important;align-items:flex-start}
.dw-sel em{position:absolute;top:-24px;left:-2px;padding:2px 8px;border-radius:5px 5px 5px 0;background:#4c8bf5;color:#fff;font-style:normal;font-size:11px;white-space:nowrap}
.dw-sel:before,.dw-sel:after{content:"";position:absolute;width:9px;height:9px;background:#fff;border:2px solid #4c8bf5;border-radius:2px;left:-6px;top:-6px}.dw-sel:after{left:auto;right:-6px;top:auto;bottom:-6px}
@keyframes dw-fl{50%{transform:translateY(-8px)}}
.dw-tilt{position:absolute;inset:-6% -4%;display:flex;flex-direction:column;justify-content:space-evenly;transform:perspective(1600px) rotateX(10deg) rotateZ(-3deg) scale(1.05);transform-origin:50% 40%}
.dw-wall{position:relative;flex:1 1 0;min-height:200px;overflow:hidden;border-radius:22px;border:1px solid var(--line);display:flex;flex-direction:column;justify-content:space-evenly;
  background-color:var(--panel,#f6f7fb);background-image:radial-gradient(circle,rgba(120,120,150,.25) 1.2px,transparent 1.4px);background-size:22px 22px;
  -webkit-mask-image:none}
.dw-wall:before,.dw-wall:after{content:"";position:absolute;top:0;bottom:0;width:90px;z-index:2;pointer-events:none}
.dw-wall:before{left:0;background:linear-gradient(90deg,var(--panel,#f6f7fb),transparent)}.dw-wall:after{right:0;background:linear-gradient(270deg,var(--panel,#f6f7fb),transparent)}
.dw-row{display:flex;gap:16px;width:max-content;animation:dw-go 80s linear infinite}
.dw-row.r{animation-direction:reverse;animation-duration:95s}.dw-row:nth-child(2){animation-duration:70s}
.dw-wall:hover .dw-row{animation-play-state:paused}
@keyframes dw-go{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.dw-row{animation:none}}
.dw-card{flex:none;display:grid;gap:5px;width:clamp(190px,17vw,270px);color:var(--ink);text-decoration:none}
.dw-card>small{display:flex;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:600;white-space:nowrap;overflow:hidden}
.dw-card>small span{font-weight:500;color:var(--muted);overflow:hidden;text-overflow:ellipsis}
.dw-fr{position:relative;border-radius:9px}.dw-fr>.dw-mock{aspect-ratio:16/10}.dw-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:9px;opacity:0;transition:opacity .5s}.dw-img.on{opacity:1}
.dw-live{position:absolute;inset:0;overflow:hidden;border-radius:9px;pointer-events:none}.dw-live iframe{position:absolute;left:0;top:0;width:1280px;height:800px;border:0;transform-origin:0 0;background:#fff;opacity:0;transition:opacity .6s}.dw-live iframe.on{opacity:1}
.dw-mock{aspect-ratio:16/10;border-radius:9px;overflow:hidden;box-shadow:0 10px 24px -14px rgba(40,30,90,.5),0 0 0 1px rgba(20,24,40,.08);padding:6%;display:flex;flex-direction:column;gap:6%;transition:transform .25s,box-shadow .25s;position:relative}
.dw-card:hover .dw-fr{transform:translateY(-5px) scale(1.03);box-shadow:0 22px 34px -16px rgba(40,30,90,.6),0 0 0 2px var(--orange,#f26f2c)}.dw-fr{transition:transform .25s,box-shadow .25s}
.dw-card:hover .dw-mockX{transform:translateY(-5px) scale(1.03);box-shadow:0 22px 34px -16px rgba(40,30,90,.6),0 0 0 2px var(--orange,#f26f2c)}
.dw-nav{display:flex;align-items:center;gap:5%;height:7%;min-height:5px;flex:none}
.dw-nav b{width:9%;height:100%;border-radius:2px}.dw-nav span{width:9%;height:60%;border-radius:2px;opacity:.35}.dw-nav em{margin-left:auto;width:14%;height:100%;border-radius:99px}
.dw-b{flex:1;min-height:0;display:grid;gap:6%;position:relative}
.dw-l{grid-template-columns:1.1fr 1fr;align-items:center}.dw-s{grid-template-columns:1fr 1fr;align-items:center;margin:0 -6% -6%}
.dw-c{grid-template-rows:auto 1fr;align-content:center}.dw-bento{grid-template-columns:1.2fr 1fr;grid-template-rows:1fr 1fr 1fr}
.dw-bl{grid-template-rows:auto 1fr 1fr 1fr;align-content:start;gap:5px}.dw-li{display:flex;align-items:center;gap:6px}.dw-li span{width:10px;height:10px;border-radius:3px;flex:none}
.dw-t{display:flex;flex-direction:column;gap:5px}.dw-btn{display:block;width:34%;height:7px;border-radius:99px;margin-top:3px}
.dw-im{align-self:stretch;margin:2px 0}.dw-row2,.dw-b .dw-row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;animation:none;width:auto}
.dw-b .dw-row{min-height:30%}
.dw-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:stretch}
.dw-st{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;align-items:center;padding:9px 12px;border-radius:14px;background:var(--card,#fff);border:1px solid var(--line);position:relative}
.dw-st>span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;color:#fff}
.dw-st b{display:block;font-size:13.5px}.dw-st small{display:block;color:var(--muted);font-size:12px;line-height:1.25}
.dw-st:not(:last-of-type):after{content:"";position:absolute;right:-11px;top:50%;width:12px;border-top:2px dashed var(--line)}
.dw-facts{display:flex;gap:6px;flex-direction:column;justify-content:center}
.dw-facts a{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);text-decoration:none;white-space:nowrap}.dw-facts a b{color:var(--ink);font-size:14px}
.dw-cur{position:absolute;z-index:3;left:46%;top:46%;pointer-events:none;color:#161a26;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));animation:dw-cur 7s ease-in-out infinite}
.dw-cur span{display:inline-block;margin:0 0 0 12px;padding:3px 9px;border-radius:99px;background:var(--orange,#f26f2c);color:#fff;font-size:11.5px;font-weight:600}
@keyframes dw-cur{0%,100%{transform:translate(0,0)}30%{transform:translate(120px,-30px)}60%{transform:translate(-90px,30px)}}
@media (max-width:1180px),(max-height:760px){.dw-wall{min-height:380px}.dw-steps{grid-template-columns:1fr 1fr}.dw-st:after{display:none}}
`;

export function DesignWall() {
  const [items, setItems] = useState<Ref[]>([]);
  useEffect(() => { api<{ items?: Ref[] }>("/api/v1/admin/inspiration").then((x) => {
    const all = (x.items ?? []).filter((i) => i.thumb); const seen: Record<string, number> = {}; const pick: Ref[] = [];
    for (const i of [...all].sort((p, q) => hash(p.slug) - hash(q.slug))) { const c = i.categoryLabels?.[0] ?? "x"; if ((seen[c] = (seen[c] ?? 0) + 1) <= 3) pick.push(i); if (pick.length >= 48) break; }
    setItems(pick); }).catch(() => {}); }, []);
  const rows = useMemo(() => {
    if (!items.length) return [[], [], []] as Ref[][];
    // mix categories so neighbouring cards differ
    const mixed = items;
    return [0, 1, 2].map((r) => mixed.filter((_, i) => i % 3 === r));
  }, [items]);
  const steps: [string, string, React.ReactNode, string][] = [
    ["Pick a design", "From the wall, or ask the AI.", <LayoutTemplate size={17} key="a" />, "#6a4cff"],
    ["AI fills it in", "Your words and pictures.", <Sparkles size={17} key="b" />, "#f26f2c"],
    ["Edit on the page", "Click text, pictures, sections.", <Pencil size={17} key="c" />, "#18a0b5"],
    ["Publish", "One click, live via GitHub.", <Rocket size={17} key="d" />, "#1f9d55"],
  ];
  return (<section className="dw" aria-label="Website designs"><style>{CSS}</style>
    <div className="dw-wall">
      <div className="dw-glow" aria-hidden="true" />
      <div className="dw-tools" aria-hidden="true"><span className="dw-pal"><i style={{ background: "#161a26" }} /><i style={{ background: "#f26f2c" }} /><i style={{ background: "#8a5cf6" }} /><i style={{ background: "#18a0b5" }} /><i style={{ background: "#fff" }} /></span><span className="dw-font"><b>Aa</b> Inter · 64 / 72</span><span className="dw-sel"><em>Hero · 1280 × 800</em></span><span className="dw-ai"><Sparkles size={13} fill="currentColor" /> Make it bolder</span></div>
      <div className="dw-tilt">
      <div className="dw-cur" aria-hidden="true"><MousePointer2 size={22} fill="currentColor" /><span>You</span></div>
      {rows.map((r, i) => r.length ? <div key={i} className={"dw-row" + (i === 1 ? " r" : "")}>{[...r, ...r].map((c, j) => <Link key={c.slug + j} className="dw-card" href={`/inspiration/${c.slug}`} aria-label={c.name} tabIndex={j >= r.length ? -1 : 0}><div className="dw-fr"><Mock c={c} /><Cover r={c} /></div><small>{c.name}<span>{c.categoryLabels?.[0] ?? ""}</span></small></Link>)}</div> : null)}
      </div>
    </div>
    <div className="dw-steps">
      {steps.map(([t, d, ic, col], i) => <div className="dw-st" key={t}><span style={{ background: col }}>{ic}</span><div><b>{i + 1}. {t}</b><small>{d}</small></div></div>)}
    </div>
  </section>);
}
