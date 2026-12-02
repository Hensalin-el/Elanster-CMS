"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FileText, FolderOpen, Globe2, LayoutTemplate, Pencil, Plus, Rocket, Sparkles } from "lucide-react";
import { api, fmt } from "@/components/ui";
import type { Ref } from "@/lib/gallery";

/* The Super Admin home follows the real flow of the product, left to right:
   1 pick a reference design, 2 answer the AI's questions, 3 edit the draft in the design tool, 4 publish and stay connected.
   Each step is one card with the real numbers. Content management is one slim strip underneath. */

export type FlowProps = {
  name?: string; designs: number;
  drafts: { id: string; name: string; websiteId: string | null; updatedAt: string }[];
  live: string; linked: boolean | null; viaGit: boolean; websites: number;
  published: number; review: number; articleDrafts: number; pages: number; users: number;
  activity: { id: string; summary: string | null; createdAt: string; user?: { name: string } | null }[];
};

const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

const CSS = `
.fh{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:14px}
.fh-top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;flex:none}
.fh-top h1{margin:6px 0 0;font-size:clamp(26px,2.8vw,40px);line-height:1.05}
.fh-top p{margin:6px 0 0;color:var(--muted);font-size:14.5px}
.fh-flow{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:30px;grid-template-rows:minmax(0,500px);align-content:center;padding:28px 16px;border-radius:26px;border:1px solid var(--line);background-color:var(--panel,#f6f7fb);background-image:radial-gradient(circle,rgba(120,120,150,.25) 1.2px,transparent 1.4px);background-size:22px 22px}
.fh-c{position:relative;display:flex;flex-direction:column;min-height:0;padding:18px 20px;border-radius:24px;background:var(--card,#fff);border:1px solid var(--line);color:var(--ink);text-decoration:none;overflow:hidden;
  box-shadow:0 18px 40px -30px rgba(40,30,90,.35);transition:transform .25s,box-shadow .25s}
.fh-c:hover{transform:translateY(-4px);box-shadow:0 26px 46px -26px rgba(40,30,90,.45)}
.fh-c:not(:last-child):after{content:"";position:absolute;right:-31px;top:50%;width:30px;border-top:2px dashed #f26f2c;z-index:2}
.fh-n{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.fh-n b{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#f26f2c;color:#fff;font-size:13px;letter-spacing:0}
.fh-c h2{margin:10px 0 2px;font-size:20px}
.fh-big{font-size:clamp(30px,3.2vw,46px);font-weight:800;line-height:1;margin:2px 0}.fh-big small{font-size:14px;font-weight:600;color:var(--muted);margin-left:6px}
.fh-c p{margin:4px 0 0;color:var(--muted);font-size:13px;line-height:1.35}
.fh-body{flex:1;min-height:0;margin-top:12px;position:relative}
.fh-cta{margin-top:auto;display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13.5px;color:#c2410c;padding-top:10px}
.fh-fan{position:absolute;inset:0}
.fh-fan img{position:absolute;bottom:6%;width:76%;aspect-ratio:16/10;object-fit:cover;object-position:top;border-radius:10px;border:1px solid rgba(20,24,40,.12);box-shadow:0 16px 30px -14px rgba(40,30,90,.5);background:#eef0f6;transition:transform .35s}
.fh-fan img:nth-child(1){left:-6%;transform:rotate(-8deg) translateY(-30px)}.fh-fan img:nth-child(2){left:14%;z-index:2;transform:translateY(-4px)}.fh-fan img:nth-child(3){right:-8%;transform:rotate(8deg) translateY(-34px)}
.fh-c:hover .fh-fan img:nth-child(1){transform:rotate(-10deg) translate(-8px,-14px)}.fh-c:hover .fh-fan img:nth-child(3){transform:rotate(10deg) translate(8px,-10px)}
.fh-ai{color:#fff;border-color:transparent;background:radial-gradient(120% 90% at 100% 100%,rgba(242,111,44,.9),transparent 60%),linear-gradient(160deg,#0f1019,#1d1018)}
.fh-ai .fh-n{color:#ffb48a}.fh-ai p{color:#c9cde0}.fh-ai .fh-cta{color:#fff}
.fh-q{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start}.fh-q span{padding:5px 11px;border-radius:99px;border:1px solid rgba(255,255,255,.25);font-size:12.5px}.fh-q span.on{background:linear-gradient(135deg,#ff8a4c,#f26f2c);border-color:transparent}
.fh-l{display:grid;gap:6px;align-content:start}.fh-l div{display:flex;justify-content:space-between;gap:8px;min-width:0;font-size:13px;padding:6px 10px;border-radius:10px;background:var(--panel,#f6f7fb)}
.fh-l b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fh-l small{color:var(--muted);white-space:nowrap;flex:none}
.fh-st{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700}
.fh-st.ok{background:#e3f6ea;color:#1a7a43}.fh-st.bad{background:#fdebd9;color:#b45309}
.fh-bot{flex:none;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:12px 18px;border-radius:18px;background:var(--card,#fff);border:1px solid var(--line)}
.fh-bot>b{font-size:14px}.fh-bot a.m{display:inline-flex;gap:6px;align-items:center;color:var(--muted);font-size:13px;text-decoration:none}.fh-bot a.m b{color:var(--ink);font-size:15px}
.fh-bot .sp{flex:1}
.fh-act{color:var(--muted);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34ch}
@media (max-width:1180px),(max-height:760px){.fh-flow{grid-template-columns:1fr 1fr;gap:14px;min-height:560px}.fh-c:after{display:none}}
@media (max-width:640px){.fh-flow{grid-template-columns:1fr}}
`;

export function FlowHome(p: FlowProps) {
  const [covers, setCovers] = useState<Ref[]>([]);
  useEffect(() => { api<{ items?: Ref[] }>("/api/v1/admin/inspiration").then((x) => setCovers((x.items ?? []).filter((r) => r.thumb).sort((a, b) => hash(a.slug) - hash(b.slug)).slice(0, 3))).catch(() => {}); }, []);
  const first = p.name ? p.name.split(" ")[0] : "there";
  const inProgress = p.drafts.filter((d) => !d.websiteId);
  const host = p.live ? p.live.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  return (<section className="fh" aria-label="Your flow"><style>{CSS}</style>
    <div className="fh-top"><div><span className="role-chip">Super Admin</span><h1>Hi, {first}! What are we building today?</h1><p>Follow the flow, left to right. Everything for each step is in its card.</p></div>
      <Link className="btn dark" href="/templates"><Plus size={15} aria-hidden="true" /> New website</Link></div>
    <div className="fh-flow">
      <Link className="fh-c" href="/templates"><div className="fh-n"><b>1</b> Design</div><h2>Pick a reference</h2><div className="fh-big">{p.designs.toLocaleString()}<small>designs</small></div><p>Framer and Webflow sites to start from.</p>
        <div className="fh-body"><div className="fh-fan" aria-hidden="true">{covers.map((c) => /* eslint-disable-next-line @next/next/no-img-element -- remote marketplace picture */ <img key={c.slug} src={c.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" />)}</div></div>
        <span className="fh-cta"><LayoutTemplate size={15} aria-hidden="true" /> Browse designs <ArrowRight size={14} aria-hidden="true" /></span></Link>
      <Link className="fh-c fh-ai" href="/ai"><div className="fh-n"><b>2</b> Questions</div><h2>The AI asks, you answer</h2><div className="fh-big">4<small>quick questions</small></div><p>Your answers and the reference become a full website draft.</p>
        <div className="fh-body"><div className="fh-q" aria-hidden="true"><span>Restaurant</span><span className="on">Bold</span><span>Orange</span><span>Home</span><span>About</span><span className="on">Contact</span></div></div>
        <span className="fh-cta"><Sparkles size={15} fill="currentColor" aria-hidden="true" /> Create with AI <ArrowRight size={14} aria-hidden="true" /></span></Link>
      <Link className="fh-c" href="/drafts"><div className="fh-n"><b>3</b> Draft</div><h2>Edit like a design tool</h2><div className="fh-big">{inProgress.length}<small>in progress</small></div><p>Click any text, picture or section to change it.</p>
        <div className="fh-body"><div className="fh-l">{inProgress.slice(0, 4).map((d) => <div key={d.id}><b>{d.name}</b><small>{fmt(d.updatedAt)}</small></div>)}{!inProgress.length && <div><b>No drafts yet</b></div>}</div></div>
        <span className="fh-cta"><Pencil size={15} aria-hidden="true" /> Open drafts <ArrowRight size={14} aria-hidden="true" /></span></Link>
      <Link className="fh-c" href="/websites"><div className="fh-n"><b>4</b> Live</div><h2>Publish and stay connected</h2><div className="fh-big">{p.websites}<small>{p.websites === 1 ? "website" : "websites"}</small></div><p>{p.drafts.filter((d) => d.websiteId).length} designs published to GitHub.</p>
        <div className="fh-body">{host ? <div className="fh-l"><div><b>{host}</b></div><div style={{ background: "none", padding: 0 }}><span className={"fh-st " + (p.linked ? "ok" : "bad")}>{p.linked ? (p.viaGit ? "Connected · GitHub" : "Connected") : p.viaGit ? "Publishing failed" : "Not connected yet"}</span></div></div> : <p>No website address set yet.</p>}</div>
        <span className="fh-cta"><Rocket size={15} aria-hidden="true" /> Manage websites <ArrowRight size={14} aria-hidden="true" /></span></Link>
    </div>
    <div className="fh-bot"><b><FileText size={15} aria-hidden="true" style={{ verticalAlign: -2 }} /> Content</b>
      <Link className="m" href="/content"><b>{p.published}</b> live articles</Link><Link className="m" href="/content"><b>{p.review}</b> to review</Link><Link className="m" href="/content"><b>{p.articleDrafts}</b> drafts</Link><Link className="m" href="/users"><b>{p.users}</b> people</Link>
      <span className="sp" />{p.activity[0] && <span className="fh-act" title={p.activity[0].summary ?? ""}><Globe2 size={12} aria-hidden="true" style={{ verticalAlign: -1 }} /> {p.activity[0].summary}</span>}
      <Link className="btn sm" href="/content?new=1"><Plus size={14} aria-hidden="true" /> New article</Link><Link className="btn sm" href="/content"><FolderOpen size={14} aria-hidden="true" /> Open content</Link></div>
  </section>);
}
