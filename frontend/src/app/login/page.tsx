"use client";
import { LogoMark } from "@/components/Logo";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutTemplate, Pencil, Rocket, Sparkles } from "lucide-react";
import { api } from "@/components/ui";
import { CDN, COVERS } from "@/lib/covers";

/* Sign in: on the left the story of the product (a calm, dark-to-orange panel with website designs drifting past), on the right the form. */

function Cover({ c }: { c: [string, string] }) {
  const [ok, setOk] = useState(true);
  // eslint-disable-next-line @next/next/no-img-element -- remote marketplace picture, any host
  return <div className="lg-site">{ok && <img src={CDN + c[1]} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setOk(false)} />}</div>;
}

const CSS = `
.lg{min-height:100vh;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(360px,.85fr);background:var(--bg,#f6f4f1)}
.lg-art{position:relative;overflow:hidden;color:#fff;padding:44px clamp(24px,4vw,56px);display:flex;flex-direction:column;justify-content:space-between;
  background:radial-gradient(90% 70% at 100% 100%,rgba(242,111,44,.75),transparent 60%),radial-gradient(70% 60% at 0% 0%,rgba(106,76,255,.35),transparent 60%),#0d0e16}
.lg-cols{position:absolute;inset:-10% -4% -10% 52%;display:grid;grid-template-columns:repeat(2,1fr);gap:16px;transform:rotate(8deg);opacity:.95;pointer-events:none}
.lg-col{display:flex;flex-direction:column;gap:16px;animation:lg-up 60s linear infinite}.lg-col.r{animation-direction:reverse;animation-duration:75s}
@keyframes lg-up{to{transform:translateY(-50%)}}
.lg-site{aspect-ratio:16/10.5;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#2a2440,#3a2a2a);box-shadow:0 22px 40px -22px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.1)}.lg-site img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.lg-fade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#0d0e16 34%,rgba(13,14,22,.7) 54%,transparent 80%)}
.lg-top,.lg-mid,.lg-foot{position:relative;z-index:2}
.lg-brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:17px}
.lg-mid h2{margin:0;font-size:clamp(30px,3.6vw,50px);line-height:1.04;letter-spacing:-.02em;max-width:11em}
.lg-mid h2 span{background:linear-gradient(100deg,#ffb48a,#ff6a3d 55%,#ff3d9a);-webkit-background-clip:text;background-clip:text;color:transparent}
.lg-mid p{margin:14px 0 0;color:#c4c8dc;max-width:30em;font-size:15px;line-height:1.5}
.lg-steps{display:flex;gap:10px;flex-wrap:wrap}
.lg-steps span{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:99px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);font-size:13px;backdrop-filter:blur(8px)}
.lg-steps svg{color:#ff9b66}
.lg-form{display:grid;place-items:center;padding:28px}
.lg-form form{width:min(400px,100%);background:#fff;border:1px solid var(--line);border-radius:24px;padding:34px;box-shadow:0 30px 60px -36px rgba(60,40,120,.35)}
.lg-form h1{font-size:28px;margin:0}
.lg-form .btn.dark{background:linear-gradient(135deg,#ff8a4c,#f26f2c);border-color:transparent;color:#fff;padding:12px 16px;font-size:15px;box-shadow:0 14px 28px -14px rgba(242,111,44,.9)}
@media (max-width:900px){.lg{grid-template-columns:1fr}.lg-art{min-height:260px;padding:26px}.lg-cols{inset:-10% -10% -10% 30%}.lg-mid h2{font-size:28px}.lg-foot{display:none}}
@media (prefers-reduced-motion:reduce){.lg-col{animation:none}}
`;

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api("/api/v1/auth/login", { method: "POST", body: { email, password } }); router.push("/"); router.refresh(); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  const a = [...COVERS, ...COVERS], b = [...COVERS.slice(7), ...COVERS.slice(0, 7), ...COVERS.slice(7), ...COVERS.slice(0, 7)];
  return (
    <div className="lg"><style>{CSS}</style>
      <aside className="lg-art" aria-label="About Elanster CMS">
        <div className="lg-cols" aria-hidden="true"><div className="lg-col">{a.map((s, i) => <Cover key={i} c={s} />)}</div><div className="lg-col r">{b.map((s, i) => <Cover key={i} c={s} />)}</div></div>
        <div className="lg-fade" aria-hidden="true" />
        <div className="lg-top"><div className="lg-brand"><LogoMark size={30} /> Elanster CMS</div></div>
        <div className="lg-mid"><h2>Pick a design. <span>Make it yours.</span> Publish.</h2><p>Start from a real website design, answer a few questions, edit the draft like a design tool, and publish to GitHub. Your articles and pages live in the same place.</p></div>
        <div className="lg-foot lg-steps"><span><LayoutTemplate size={15} aria-hidden="true" /> Design</span><span><Sparkles size={15} aria-hidden="true" /> AI draft</span><span><Pencil size={15} aria-hidden="true" /> Edit</span><span><Rocket size={15} aria-hidden="true" /> Publish</span></div>
      </aside>
      <main className="lg-form">
        <form onSubmit={submit}>
          <h1>Welcome back</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Sign in to manage your websites and content.</p>
          <div className="field"><label htmlFor="e">Email</label><input id="e" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="p">Password</label><input id="p" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {err && <p className="err-text" role="alert">{err}</p>}
          <button className="btn dark" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <p style={{ textAlign: "center", marginTop: 14 }}>New here? <Link href="/signup"><b>Create an account</b></Link></p>
        </form>
      </main>
    </div>
  );
}
