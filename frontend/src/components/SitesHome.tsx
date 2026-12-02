"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Globe2, LayoutTemplate, Pencil, Plus, Sparkles } from "lucide-react";
import { api, fmt } from "@/components/ui";
import { srcDoc, type DFile } from "@/components/DraftPreview";

/* The home screen of the CMS, built like a site studio (the way Wix opens on "My sites"): the websites are the main thing, each one
   shown as a live picture of its home page with an Edit button. Starting a new website is one clear button. No charts or counters. */

type Draft = { id: string; name: string; kind: string; updatedAt: string; websiteId: string | null };
type Site = { id: string; name?: string | null; domain?: string | null; active: boolean; gitRepo?: string | null };
type Activity = { id: string; summary: string | null; createdAt: string; user?: { name: string } | null };

const CSS = `
.sh{display:grid;gap:28px;padding-bottom:40px}
.sh-top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.sh-top h1{margin:0;font-size:clamp(30px,4vw,46px);line-height:1.05;letter-spacing:-.02em}
.sh-top p{margin:6px 0 0;color:var(--muted);font-size:15px}
.sh-new{position:relative}
.sh-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:20;min-width:270px;padding:8px;background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:0 18px 44px rgba(0,0,0,.16);display:grid;gap:2px}
.sh-menu a{display:grid;grid-template-columns:36px 1fr;gap:2px 12px;align-items:center;padding:10px;border-radius:12px;color:var(--ink);text-decoration:none}
.sh-menu a:hover,.sh-menu a:focus-visible{background:var(--panel)}
.sh-menu a>span{grid-row:span 2;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:var(--panel)}
.sh-menu small{color:var(--muted)}
.sh-chips{display:flex;gap:8px;flex-wrap:wrap}
.sh-chip{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:7px 14px;font:600 13.5px inherit;cursor:pointer}
.sh-chip[aria-pressed=true]{background:var(--ink);color:var(--bg,#fff);border-color:var(--ink)}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:22px}
.sh-card{display:grid;gap:12px;color:var(--ink);text-decoration:none}
.sh-shot{position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:var(--panel);box-shadow:0 1px 2px rgba(0,0,0,.04);transition:box-shadow .2s,transform .2s}
.sh-card:hover .sh-shot,.sh-card:focus-visible .sh-shot{box-shadow:0 16px 36px -14px rgba(0,0,0,.28);transform:translateY(-2px)}
.sh-edit{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,12,20,.34);opacity:0;transition:opacity .2s}
.sh-card:hover .sh-edit,.sh-card:focus-visible .sh-edit{opacity:1}
.sh-edit b{display:inline-flex;align-items:center;gap:8px;background:#fff;color:#111;border-radius:999px;padding:10px 18px;font-size:14px}
.sh-meta{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:0 4px}
.sh-meta b{display:block;font-size:16px;line-height:1.25}
.sh-meta small{color:var(--muted)}
.sh-tag{flex:none;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700}
.sh-tag.live{background:#e3f6ea;color:#17703f}.sh-tag.draft{background:var(--panel);color:var(--muted)}
.sh-add{display:grid;place-content:center;justify-items:center;gap:12px;min-height:240px;border:2px dashed var(--line);border-radius:16px;padding:20px;text-align:center}
.sh-add .plus{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--orange,#f26f2c);color:#fff}
.sh-add div{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sh-sec h2{margin:0 0 12px;font-size:18px}
.sh-live{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.sh-site{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
.sh-site>span{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:var(--panel);flex:none}
.sh-site div{min-width:0;flex:1}.sh-site b,.sh-site small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-site small{color:var(--muted)}
.sh-act{display:grid;gap:0}
.sh-act li{display:flex;justify-content:space-between;gap:14px;padding:10px 2px;border-bottom:1px solid var(--line);font-size:14px;list-style:none}
.sh-act small{color:var(--muted);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.sh-shot,.sh-edit{transition:none}.sh-card:hover .sh-shot{transform:none}}
`;

/** A live picture of a draft's home page: the page is built in a small frame and scaled down, and is only fetched when the card scrolls into view. */
function Shot({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null); const [w, setW] = useState(0); const [doc, setDoc] = useState(""); const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return; io.disconnect();
      api<{ files: DFile[] }>(`/api/v1/admin/drafts/${id}`).then((r) => {
        const page = r.files.find((f) => f.path === "index.html") ?? r.files.find((f) => /\.html?$/i.test(f.path)); if (!page) { setFailed(true); return; }
        setDoc(srcDoc(r.files, page.path));
      }).catch(() => setFailed(true));
    }, { rootMargin: "240px" });
    io.observe(el); return () => { ro.disconnect(); io.disconnect(); };
  }, [id]);
  const k = w / 1280;
  return (<div ref={box} className="sh-shot" style={{ aspectRatio: "16 / 10" }}>
    {doc && w > 0 ? <iframe title="" aria-hidden="true" tabIndex={-1} sandbox="allow-scripts" srcDoc={doc} loading="lazy" style={{ position: "absolute", left: 0, top: 0, width: 1280, height: 800, border: 0, transform: `scale(${k})`, transformOrigin: "0 0", pointerEvents: "none", background: "#fff" }} />
      : <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "var(--muted)", fontSize: 13 }}>{failed ? "No preview" : "Loading preview…"}</div>}
    <div className="sh-edit"><b><Pencil size={15} aria-hidden="true" /> Edit website</b></div>
  </div>);
}

export default function SitesHome({ name, activity }: { name?: string; activity: Activity[] }) {
  const [drafts, setDrafts] = useState<Draft[] | null>(null); const [sites, setSites] = useState<Site[]>([]);
  const [filter, setFilter] = useState<"all" | "draft" | "live">("all"); const [menu, setMenu] = useState(false);
  useEffect(() => { api<Draft[]>("/api/v1/admin/drafts").then(setDrafts).catch(() => setDrafts([])); api<Site[]>("/api/v1/admin/websites").then(setSites).catch(() => {}); }, []);
  useEffect(() => { if (!menu) return; const h = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); }; document.addEventListener("keydown", h); return () => document.removeEventListener("keydown", h); }, [menu]);
  const shown = useMemo(() => (drafts ?? []).filter((d) => filter === "all" || (filter === "live" ? !!d.websiteId : !d.websiteId)), [drafts, filter]);
  const live = (drafts ?? []).filter((d) => d.websiteId).length;
  const first = name?.split(" ")[0];
  return (<div className="sh">
    <style>{CSS}</style>
    <header className="sh-top">
      <div><h1>Your websites</h1><p>{first ? `Hi ${first}. ` : ""}Open a website to change it, or start a new one.</p></div>
      <div className="sh-new">
        <button type="button" className="btn dark" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)} style={{ padding: "12px 20px", fontSize: 15 }}><Plus size={17} aria-hidden="true" /> Create new website</button>
        {menu && <div className="sh-menu" role="menu" onClick={() => setMenu(false)}>
          <Link role="menuitem" href="/ai"><span><Sparkles size={18} aria-hidden="true" /></span><b>Build with AI</b><small>Answer a few questions</small></Link>
          <Link role="menuitem" href="/templates"><span><LayoutTemplate size={18} aria-hidden="true" /></span><b>Start from a design</b><small>Browse thousands of templates</small></Link>
        </div>}
      </div>
    </header>

    <div className="sh-chips" role="group" aria-label="Show">
      {([["all", `All (${drafts?.length ?? 0})`], ["draft", `In progress (${(drafts?.length ?? 0) - live})`], ["live", `Published (${live})`]] as const).map(([k, l]) =>
        <button key={k} type="button" className="sh-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
    </div>

    {drafts === null ? <div className="sh-grid" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="sh-shot" style={{ aspectRatio: "16 / 10" }} />)}</div>
      : <div className="sh-grid">
        <div className="sh-add"><span className="plus"><Plus size={24} aria-hidden="true" /></span><b>Start a new website</b>
          <div><Link className="btn dark sm" href="/ai">Build with AI</Link><Link className="btn sm" href="/templates">Pick a design</Link></div></div>
        {shown.map((d) => (<Link key={d.id} className="sh-card" href={`/drafts/${d.id}`} aria-label={`Edit ${d.name}`}>
          <Shot id={d.id} />
          <div className="sh-meta"><div><b>{d.name}</b><small>{d.kind === "ai" ? "Made with AI" : "From a design"} · edited {fmt(d.updatedAt)}</small></div>
            <span className={"sh-tag " + (d.websiteId ? "live" : "draft")}>{d.websiteId ? "Published" : "In progress"}</span></div>
        </Link>))}
      </div>}
    {drafts !== null && !shown.length && drafts.length > 0 && <p className="mut">No websites in this view.</p>}

    {sites.length > 0 && <section className="sh-sec" aria-label="Live websites"><h2>Live websites</h2>
      <div className="sh-live">{sites.map((w) => (<div key={w.id} className="sh-site"><span><Globe2 size={20} aria-hidden="true" /></span>
        <div><b>{w.name || w.domain || "Website"}</b><small>{w.domain ? w.domain.replace(/^https?:\/\//, "").replace(/\/$/, "") : "No address yet"}</small></div>
        {w.domain && <a className="btn sm" href={w.domain.startsWith("http") ? w.domain : `https://${w.domain}`} target="_blank" rel="noreferrer" aria-label={`Open ${w.name || w.domain}`}><ArrowUpRight size={15} aria-hidden="true" /></a>}
        <Link className="btn sm" href="/websites">Manage</Link></div>))}</div></section>}

    {activity.length > 0 && <section className="sh-sec" aria-label="Recent changes"><h2>Recent changes</h2>
      <ul className="sh-act" style={{ margin: 0, padding: 0 }}>{activity.slice(0, 5).map((a) => <li key={a.id}><span>{a.summary ? a.summary[0].toUpperCase() + a.summary.slice(1) : ""}{a.user?.name ? ` · ${a.user.name}` : ""}</span><small>{fmt(a.createdAt)}</small></li>)}</ul></section>}
  </div>);
}
