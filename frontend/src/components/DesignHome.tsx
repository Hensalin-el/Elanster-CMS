"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Crown, FileText, FolderOpen, Globe2, LayoutTemplate, Plus, Sparkles, UserPlus, Users } from "lucide-react";
import { api, fmt } from "@/components/ui";
import { SITES_CSS, Shot } from "@/components/SitesHome";
import type { Ref } from "@/lib/gallery";
import { CDN, COVERS } from "@/lib/covers";

/* The Super Admin home, the way a design tool opens (Canva / Figma): a big "what will you build" bar, round shortcuts,
   your recent designs as real pictures, designs to start from, and one slim line for content. */

type Draft = { id: string; name: string; updatedAt: string; websiteId: string | null };
export type DesignHomeProps = {
  name?: string; designs: number; drafts: Draft[];
  websites: number; published: number; review: number; users: number; pending: number;
  activity: { id: string; summary: string | null; createdAt: string; user?: { name: string } | null }[];
};
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

const CSS = `
.dh{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:14px}
.dh-hero{position:relative;overflow:hidden;flex:none;display:grid;gap:14px;justify-items:start;text-align:left;padding:28px clamp(22px,3vw,44px) 24px;border-radius:26px;color:#fff;isolation:isolate;
  background:radial-gradient(80% 140% at 100% 100%,rgba(242,111,44,.75),transparent 60%),radial-gradient(60% 120% at 0% 0%,rgba(106,76,255,.35),transparent 60%),#0d0e16}
.dh-hero>*{position:relative;z-index:2}
.dh-who{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.dh-role{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;font-size:12.5px;font-weight:700;color:#fff;background:linear-gradient(135deg,#ff8a4c,#ff3d9a);box-shadow:0 8px 18px -8px rgba(255,61,154,.8)}
.dh-up{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;font-size:12.5px;color:#fff;text-decoration:none;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(8px)}
.dh-up:hover{background:rgba(255,255,255,.22)}.dh-up.warn{background:rgba(255,138,76,.28);border-color:rgba(255,138,76,.6)}
.dh-cols{position:absolute!important;inset:-40% -6% -40% 60%;z-index:0!important;display:grid;grid-template-columns:repeat(2,1fr);gap:12px;transform:rotate(8deg);pointer-events:none;opacity:.9}
.dh-cols>div{display:flex;flex-direction:column;gap:12px;animation:dh-up 50s linear infinite}.dh-cols>div:nth-child(2){animation-direction:reverse;animation-duration:64s}
@keyframes dh-up{to{transform:translateY(-50%)}}
.dh-cols i{display:block;aspect-ratio:16/10.5;border-radius:10px;background:#2a2440 center top/cover;box-shadow:0 14px 26px -14px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.1)}
.dh-fade{position:absolute!important;inset:0;z-index:1!important;pointer-events:none;background:linear-gradient(90deg,#0d0e16 40%,rgba(13,14,22,.8) 55%,transparent 80%)}
@media (prefers-reduced-motion:reduce){.dh-cols>div{animation:none}}
.dh-hero h1{margin:0;font-size:clamp(28px,3.2vw,46px);line-height:1.05;letter-spacing:-.02em}.dh-hero h1 span{background:linear-gradient(100deg,#ffb48a,#ff6a3d 55%,#ff3d9a);-webkit-background-clip:text;background-clip:text;color:transparent}
.dh-bar{display:flex;align-items:center;gap:12px;width:min(600px,100%);padding:8px 8px 8px 20px;border-radius:99px;background:#fff;border:1px solid rgba(20,24,40,.08);box-shadow:0 18px 36px -22px rgba(60,40,120,.45);text-decoration:none;color:var(--muted);font-size:16px;text-align:left}
.dh-bar span{flex:1}.dh-bar b{display:inline-flex;align-items:center;gap:7px;padding:11px 20px;border-radius:99px;background:linear-gradient(135deg,#ff8a4c,#f26f2c);color:#fff;font-size:14.5px}
.dh-sc{display:flex;gap:clamp(12px,1.8vw,26px);flex-wrap:wrap;justify-content:flex-start}
.dh-sc a{display:grid;justify-items:center;gap:6px;width:84px;color:#fff;text-decoration:none;font-size:12.5px;font-weight:600;transition:transform .2s}
.dh-sc a:hover{transform:translateY(-3px)}
.dh-sc a span{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;color:#fff;box-shadow:0 10px 20px -10px rgba(40,30,90,.5)}
.dh-sec{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:8px}
.dh-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex:none}.dh-h h2{margin:0;font-size:18px;display:flex;align-items:center;gap:8px}.dh-h h2:before{content:"";width:8px;height:8px;border-radius:50%;background:#f26f2c}
.dh-row{flex:1;min-height:0;display:flex;gap:16px;overflow:hidden;align-items:flex-start}
.dh-new{flex:none;width:clamp(190px,15vw,250px);aspect-ratio:16/10;display:grid;place-content:center;justify-items:center;gap:6px;border:2px dashed #f2b08c;border-radius:16px;background:#fff7f1;color:#c2410c;text-decoration:none;font-weight:700;font-size:14px}
.dh-new span{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#f26f2c;color:#fff}
.dh-it{flex:none;width:clamp(190px,15vw,250px);min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;color:var(--ink);text-decoration:none}
.dh-it>*{min-width:0;max-width:100%}
.dh-it small{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:600;white-space:nowrap}.dh-it small span{color:var(--muted);font-weight:500;overflow:hidden;text-overflow:ellipsis;flex:none;max-width:48%}.dh-it small b{overflow:hidden;text-overflow:ellipsis;min-width:0}
.dh-img{aspect-ratio:16/10;border-radius:16px;overflow:hidden;background:#eef0f6;border:1px solid var(--line);box-shadow:0 14px 28px -20px rgba(40,30,90,.45);transition:transform .25s,box-shadow .25s}
.dh-img img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.dh-it:hover .dh-img{transform:translateY(-4px);box-shadow:0 22px 34px -18px rgba(40,30,90,.55)}
.dh-stats{display:flex;gap:10px;flex-wrap:wrap}
.dh-stats a{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:14px;color:#fff;text-decoration:none;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(8px)}
.dh-stats a b{font-size:22px;line-height:1}.dh-stats a span{font-size:12.5px;color:#d6d9ea}.dh-stats a.hot{background:rgba(255,138,76,.3);border-color:rgba(255,138,76,.65)}.dh-stats a:hover{background:rgba(255,255,255,.22)}
.dh-bot{flex:none;display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:10px 18px;border-radius:16px;background:#fff;border:1px solid var(--line)}
.dh-bot a{display:inline-flex;gap:6px;align-items:center;color:var(--muted);font-size:13px;text-decoration:none}.dh-bot a b{color:var(--ink);font-size:15px}
.dh-bot .sp{flex:1}
@media (max-width:1180px),(max-height:760px){.dh-row{overflow-x:auto}}
`;

export function DesignHome({ name, designs, drafts, websites, published, review, users, pending, activity }: DesignHomeProps) {
  const [refs, setRefs] = useState<Ref[]>([]);
  useEffect(() => { api<{ items?: Ref[] }>("/api/v1/admin/inspiration").then((x) => setRefs((x.items ?? []).filter((r) => r.thumb).sort((a, b) => hash(a.slug) - hash(b.slug)).slice(0, 8))).catch(() => {}); }, []);
  const first = name ? name.split(" ")[0] : "there";
  const sc: [string, string, React.ReactNode, string][] = [
    ["New website", "/templates", <Plus size={22} key="a" />, "linear-gradient(135deg,#ff8a4c,#f26f2c)"],
    ["Templates", "/templates", <LayoutTemplate size={22} key="b" />, "linear-gradient(135deg,#6a4cff,#b18cff)"],
    ["With AI", "/ai", <Sparkles size={22} fill="currentColor" key="c" />, "linear-gradient(135deg,#ff5c8a,#ff9a5a)"],
    ["Drafts", "/drafts", <FolderOpen size={22} key="d" />, "linear-gradient(135deg,#18a0b5,#3be6c4)"],
    ["Websites", "/websites", <Globe2 size={22} key="e" />, "linear-gradient(135deg,#3b7bf2,#7ab0ff)"],
    ["Content", "/content", <FileText size={22} key="f" />, "linear-gradient(135deg,#1f9d55,#74e0a0)"],
  ];
  return (<section className="dh" aria-label="Home"><style>{SITES_CSS}{CSS}</style>
    <div className="dh-hero">
      <div className="dh-cols" aria-hidden="true">{[0, 1].map((c) => <div key={c}>{[...COVERS.slice(c * 7), ...COVERS.slice(0, c * 7), ...COVERS.slice(c * 7), ...COVERS.slice(0, c * 7)].map((v, i) => <i key={i} style={{ backgroundImage: `url(${CDN + v[1]})` }} />)}</div>)}</div><div className="dh-fade" aria-hidden="true" />
      <div className="dh-who"><span className="dh-role"><Crown size={14} aria-hidden="true" /> Super Admin</span>
        {pending > 0 && <Link className="dh-up warn" href="/users"><UserPlus size={13} aria-hidden="true" /> {pending} account{pending > 1 ? "s" : ""} waiting for approval</Link>}
        {review > 0 && <Link className="dh-up" href="/content"><Bell size={13} aria-hidden="true" /> {review} to review</Link>}
        {activity[0] && <Link className="dh-up" href="/activity" title={activity[0].summary ?? ""}><Sparkles size={13} aria-hidden="true" /> Latest: {(activity[0].summary ?? "update").slice(0, 46)}{(activity[0].summary ?? "").length > 46 ? "…" : ""} · {fmt(activity[0].createdAt)}</Link>}</div>
      <h1>Hi, {first}! What will you <span>build today?</span></h1>
      <Link className="dh-bar" href="/ai"><Sparkles size={20} color="#f26f2c" aria-hidden="true" /><span>Describe your website and let the AI build it…</span><b><Sparkles size={15} fill="currentColor" aria-hidden="true" /> Create</b></Link>
      <div className="dh-stats"><Link href="/websites"><Globe2 size={16} aria-hidden="true" /><b>{websites}</b><span>websites</span></Link><Link href="/content"><FileText size={16} aria-hidden="true" /><b>{published}</b><span>live articles</span></Link><Link href="/content" className={review > 0 ? "hot" : ""}><Bell size={16} aria-hidden="true" /><b>{review}</b><span>to review</span></Link><Link href="/users"><Users size={16} aria-hidden="true" /><b>{users}</b><span>people</span></Link></div>
      <div className="dh-sc">{sc.map(([l, h, ic, bg]) => <Link key={l} href={h}><span style={{ background: bg }}>{ic}</span>{l}</Link>)}</div>
    </div>
    <div className="dh-sec">
      <div className="dh-h"><h2>Recent designs</h2><Link className="linkish" href="/drafts">See all</Link></div>
      <div className="dh-row">
        <Link className="dh-new" href="/templates" aria-label="New design"><span><Plus size={20} aria-hidden="true" /></span>New design</Link>
        {drafts.slice(0, 6).map((d) => <Link key={d.id} className="dh-it" href={`/drafts/${d.id}`} aria-label={`Edit ${d.name}`}><Shot id={d.id} v={d.updatedAt} /><small><b>{d.name}</b><span>{d.websiteId ? "Published" : fmt(d.updatedAt)}</span></small></Link>)}
      </div>
    </div>
    <div className="dh-sec">
      <div className="dh-h"><h2>Designs to start from</h2><Link className="linkish" href="/templates">See all {designs ? designs.toLocaleString() : ""}</Link></div>
      <div className="dh-row">
        {refs.map((r) => <Link key={r.slug} className="dh-it" href={`/inspiration/${r.slug}`}><div className="dh-img">{/* eslint-disable-next-line @next/next/no-img-element -- remote marketplace picture, any host */}<img src={r.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" /></div><small><b>{r.name}</b><span>{r.categoryLabels?.[0] ?? ""}</span></small></Link>)}
      </div>
    </div>
  </section>);
}
