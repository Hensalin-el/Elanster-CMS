"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Search } from "lucide-react";
import { api } from "@/components/ui";
import { RefGallery } from "@/components/inspiration/RefGallery";
import { SyncBar } from "@/components/inspiration/SyncBar";

/** Templates: Framer and Webflow marketplace designs by category, previewed live. Use one as a design reference to build an original website,
    or paste the address of any live website to use it as the reference. */
export default function Templates() {
  const [q, setQ] = useState("");
  const router = useRouter(); const [link, setLink] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const openLink = async () => {
    if (link.trim().length < 4 || busy) return; setBusy(true); setErr("");
    try { const r = await api("/api/v1/admin/inspiration/link", { method: "POST", body: { url: link.trim() } }); router.push(`/inspiration/${r.slug}/redesign`); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (<div className="mk tpl-page">
    <div className="mk-hero tpl-hero" style={{ paddingBottom: 10 }}>
      <div><span className="mk-eyebrow">Templates</span><h1 style={{ fontSize: "clamp(2.2rem,5vw,4rem)" }}>Designs to start from.</h1>
        <p>Framer and Webflow marketplace designs by category, previewed live. Pick one as a design reference and the AI builds an original website from your own content.</p></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "min(440px, 100%)", alignSelf: "flex-start" }}>
        <label className="mk-search tpl-search" style={{ flex: "0 0 auto", maxWidth: "none", width: "100%", margin: 0 }}><Search size={16} aria-hidden /><span style={{ position: "absolute", left: -9999 }}>Search designs</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, creator or category" /></label>
      <form className="card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: 0, padding: 14 }} onSubmit={(e) => { e.preventDefault(); void openLink(); }}>
        <Link2 size={18} aria-hidden style={{ color: "var(--orange)" }} />
        <label htmlFor="ref-link" style={{ fontWeight: 650 }}>Or use any website as the reference</label>
        <input id="ref-link" type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.framer.app/" autoComplete="off" spellCheck={false} style={{ flex: "1 1 200px", minWidth: 0 }} />
        <button className="btn dark sm" disabled={busy || link.trim().length < 4}>{busy ? "Opening…" : "Use this website"}</button>
        {err && <p className="err-text" role="alert" style={{ flexBasis: "100%", margin: 0 }}>{err}</p>}
      </form>
      </div>
    </div>
    <SyncBar /><RefGallery q={q} /></div>);
}
