"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, FileText, LayoutTemplate, Pencil, Rocket, Sparkles } from "lucide-react";
import { api } from "@/components/ui";
import type { Ref } from "@/lib/gallery";

/* The Super Admin home, below the start cards: one calm stage that shows how a website is made. On the left a brief is typed and the AI works
   through four steps; on the right one real reference design sits in a browser window and the stage moves on to the next. Nothing else on the page. */

const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const QS: { q: string; o: string[]; pick: number }[] = [
  { q: "What kind of website is it?", o: ["Business", "Church", "Restaurant", "Portfolio"], pick: 2 },
  { q: "Which mood fits you?", o: ["Calm", "Bold", "Playful", "Elegant"], pick: 1 },
  { q: "Which colours?", o: ["Orange", "Blue", "Green", "Black & white"], pick: 0 },
  { q: "Which pages do you need?", o: ["Home", "About", "Services", "Contact"], pick: 3 },
];
const STEPS: [string, React.ReactNode][] = [
  ["Pick a reference design", <LayoutTemplate size={14} key="a" />],
  ["Answer a few questions", <FileText size={14} key="b" />],
  ["Edit the draft in the design tool", <Pencil size={14} key="c" />],
  ["Publish to GitHub", <Rocket size={14} key="d" />],
];

const CSS = `
.bs{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(300px,.75fr) 1.6fr;gap:14px}
.bs-l{display:flex;flex-direction:column;gap:12px;min-height:0;padding:18px 20px;border-radius:22px;color:#fff;overflow:hidden;
  background:radial-gradient(120% 90% at 100% 0%,rgba(242,111,44,.5),transparent 55%),linear-gradient(160deg,#0f1019,#1b1226)}
.bs-l h2{margin:0;font-size:15px;display:flex;align-items:center;gap:8px;color:#ffd9c4}
.bs-p{flex:none;min-height:96px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);font-size:15px;line-height:1.35}
.bs-p small{display:block;color:#ffb48a;font-size:11.5px;margin-bottom:2px}.bs-p b{display:block;font-size:15px;margin-bottom:8px}.bs-o{display:flex;gap:6px;flex-wrap:wrap}.bs-o span{padding:5px 11px;border-radius:99px;border:1px solid rgba(255,255,255,.22);font-size:12.5px;transition:all .3s}.bs-o span.on{background:linear-gradient(135deg,#ff8a4c,#f26f2c);border-color:transparent;transform:scale(1.06)}
.bs-pX i{display:inline-block;width:2px;height:1em;margin-left:2px;vertical-align:-2px;background:#ff8a4c;animation:bs-b 1s steps(2) infinite}
@keyframes bs-b{50%{opacity:0}}
.bs-s{display:grid;gap:7px;margin:0;padding:0;list-style:none}
.bs-s li{display:flex;align-items:center;gap:10px;font-size:13.5px;color:#8f94ad;transition:color .3s}
.bs-s li>span{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.1);transition:background .3s}
.bs-s li .ck{margin-left:auto;opacity:0;color:#4ade80;transition:opacity .3s}
.bs-s li.d{color:#fff}.bs-s li.d>span{background:linear-gradient(135deg,#ff8a4c,#f26f2c)}.bs-s li.d .ck{opacity:1}
.bs-go{margin-top:auto;display:flex;gap:8px;flex-wrap:wrap}
.bs-go a{display:inline-flex;align-items:center;gap:7px;padding:10px 16px;border-radius:99px;font-weight:700;font-size:13.5px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#ff8a4c,#f26f2c);box-shadow:0 10px 24px -10px rgba(242,111,44,.9)}
.bs-go a.g{background:rgba(255,255,255,.1);box-shadow:none;border:1px solid rgba(255,255,255,.2)}
.bs-r{position:relative;min-height:0;border-radius:22px;border:1px solid var(--line);overflow:hidden;container-type:size;
  background-color:var(--panel,#f6f7fb);background-image:radial-gradient(circle,rgba(120,120,150,.22) 1.2px,transparent 1.4px);background-size:22px 22px}
.bs-w{position:absolute;left:50%;top:46%;width:min(72cqw,calc((100cqh - 100px) * 1.6));aspect-ratio:16/10.6;border-radius:12px;overflow:hidden;background:#fff;display:block;
  box-shadow:0 40px 80px -30px rgba(50,30,120,.5),0 0 0 1px rgba(20,24,40,.1);transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .9s}
.bs-w.c{transform:translate(-50%,-50%);z-index:3}
.bs-w.p{transform:translate(-118%,-50%) scale(.7);opacity:.55;z-index:1}
.bs-w.x{transform:translate(18%,-50%) scale(.7);opacity:.55;z-index:1}
.bs-bar{display:flex;align-items:center;gap:5px;height:24px;padding:0 10px;background:#f3f4f8;border-bottom:1px solid rgba(20,24,40,.07)}
.bs-bar i{width:8px;height:8px;border-radius:50%;background:#d6d8e2}.bs-bar span{margin-left:8px;max-width:60%;padding:2px 10px;border-radius:99px;background:#fff;font-size:10.5px;color:#7b8197;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bs-w img{display:block;width:100%;height:calc(100% - 24px);object-fit:cover;object-position:top}
.bs-cap{position:absolute;left:0;right:0;bottom:12px;z-index:4;text-align:center;font-size:13px;color:#4b5168}.bs-cap b{color:#161a26}
@media (max-width:1180px),(max-height:760px){.bs{grid-template-columns:1fr;min-height:520px}}
`;

export function DesignWall() {
  const [items, setItems] = useState<Ref[]>([]);
  const [i, setI] = useState(0); const [picked, setPicked] = useState(false); const [step, setStep] = useState(0);
  useEffect(() => { api<{ items?: Ref[] }>("/api/v1/admin/inspiration").then((x) => {
    const all = (x.items ?? []).filter((r) => r.thumb); const seen: Record<string, number> = {}; const pick: Ref[] = [];
    for (const r of [...all].sort((p, q) => hash(p.slug) - hash(q.slug))) { const c = r.categoryLabels?.[0] ?? "x"; if ((seen[c] = (seen[c] ?? 0) + 1) <= 2) pick.push(r); if (pick.length >= 24) break; }
    setItems(pick); }).catch(() => {}); }, []);
  // one round: a question appears, an answer is chosen, the steps tick one by one, the finished design is held, then the next reference comes
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { timers.push(setTimeout(() => { setPicked(true); setStep(4); }, 0)); return () => timers.forEach(clearTimeout); }
    timers.push(setTimeout(() => { setPicked(false); setStep(0); }, 0));
    timers.push(setTimeout(() => setPicked(true), 1500));
    [800, 2400, 4000, 5600].forEach((t, k) => timers.push(setTimeout(() => setStep(k + 1), t)));
    timers.push(setTimeout(() => setI((x) => x + 1), 8000));
    return () => timers.forEach(clearTimeout);
  }, [i]);
  const n = items.length;
  const wins = useMemo(() => n ? [-1, 0, 1].map((k) => ({ k, r: items[(((i + k) % n) + n) % n] })) : [], [n, i, items]);
  const cur = wins.find((w) => w.k === 0)?.r;
  return (<section className="bs" aria-label="How a website is made"><style>{CSS}</style>
    <div className="bs-l">
      <h2><Sparkles size={16} fill="currentColor" aria-hidden="true" /> Our flow: design, questions, draft, publish</h2>
      <div className="bs-p" aria-hidden="true"><small>Question {i % QS.length + 1} of {QS.length}</small><b>{QS[i % QS.length].q}</b><div className="bs-o">{QS[i % QS.length].o.map((o, k) => <span key={o} className={picked && k === QS[i % QS.length].pick ? "on" : ""}>{o}</span>)}</div></div>
      <ul className="bs-s">{STEPS.map(([t, ic], k) => <li key={t} className={step > k ? "d" : ""}><span>{ic}</span>{t}<Check size={16} className="ck" aria-hidden="true" /></li>)}</ul>
      <div className="bs-go"><Link href="/ai"><Sparkles size={15} aria-hidden="true" /> Try it with AI</Link><Link className="g" href="/templates"><LayoutTemplate size={15} aria-hidden="true" /> Browse designs</Link></div>
    </div>
    <div className="bs-r">
      {wins.map(({ k, r }) => <Link key={r.slug} href={`/inspiration/${r.slug}`} className={"bs-w " + (k === 0 ? "c" : k < 0 ? "p" : "x")} aria-label={r.name} tabIndex={k === 0 ? 0 : -1}>
        <div className="bs-bar"><i /><i /><i /><span>{r.name}</span></div>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote marketplace picture, any host */}
        <img src={r.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" /></Link>)}
      {cur && <div className="bs-cap"><b>{cur.name}</b> · {cur.categoryLabels?.[0] ?? "Design"} · the reference your site starts from</div>}
    </div>
  </section>);
}
