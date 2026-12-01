"use client";
import { useState } from "react";
import { Loader2, Palette } from "lucide-react";
import { api } from "@/components/ui";

/* The art direction step: the client sees 3 different looks and picks one (or none). Mirrors backend/src/lib/artdirection.ts. */
export type Direction = {
  id: string; name: string; concept: string; signature: string; mood: string[];
  type: { display: string; body: string; mono?: string; scale: string };
  palette: { ground: string; surface: string; ink: string; accent: string; contrast: string; note: string };
  imagery: string; motion: string; rhythm: string; avoid: string[];
};
type Reply = { directions: Direction[]; usedAI: boolean; notes: string[] };

export function ArtDirection({ slug, brief, value, onChange }: { slug: string; brief: Record<string, unknown>; value: Direction | null; onChange: (d: Direction | null) => void }) {
  const [list, setList] = useState<Direction[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [usedAI, setUsedAI] = useState(true);
  const ready = String(brief.name ?? "").trim().length >= 2 && String(brief.kind ?? brief.purpose ?? "").trim().length >= 2;

  const load = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api<Reply>(`/api/v1/admin/inspiration/${slug}/direction`, { method: "POST", body: { brief } });
      setList(r.directions); setNotes(r.notes); setUsedAI(r.usedAI); onChange(null);
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return <div className="field" role="group" aria-label="Design direction">
    <label>Design direction <span className="mut">(optional: how the site should feel)</span></label>
    <button type="button" className="btn sm" disabled={!ready || busy} onClick={load}>
      {busy ? <><Loader2 size={13} className="spin" /> Thinking of directions…</> : <><Palette size={14} /> {list ? "Show me 3 new directions" : "Show me 3 design directions"}</>}
    </button>
    {!ready && <small className="mut" style={{ display: "block", marginTop: 6 }}>Fill in the business name and what it does first.</small>}
    {err && <p className="err-text" role="alert">{err}</p>}
    {list && <>
      {!usedAI && <small className="mut" style={{ display: "block", marginTop: 8 }}>{notes[0] ?? "These are ready-made directions, not written by the AI."}</small>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12, marginTop: 10 }}>
        {list.map((d) => {
          const on = value?.id === d.id;
          return <button type="button" key={d.id} className="card" aria-pressed={on} onClick={() => onChange(on ? null : d)}
            style={{ textAlign: "left", margin: 0, cursor: "pointer", borderColor: on ? d.palette.accent : undefined, outline: on ? `2px solid ${d.palette.accent}` : undefined }}>
            <b>{d.name}</b>{on && <span className="mk-chip on" style={{ marginLeft: 8 }}>Chosen</span>}
            <p style={{ margin: "6px 0" }}>{d.concept}</p>
            <small className="mut" style={{ display: "block" }}>Signature moment: {d.signature}</small>
            <span aria-hidden style={{ display: "flex", gap: 4, margin: "8px 0" }}>
              {[d.palette.ground, d.palette.surface, d.palette.ink, d.palette.accent].map((c, i) => <span key={i} style={{ width: 24, height: 24, borderRadius: 6, background: c, border: "1px solid rgba(128,128,128,.4)" }} />)}
            </span>
            <small className="mut">{d.type.display} and {d.type.body}</small>
          </button>;
        })}
        <button type="button" className="card" aria-pressed={list !== null && value === null} onClick={() => onChange(null)}
          style={{ textAlign: "left", margin: 0, cursor: "pointer", outline: value === null ? "2px solid currentColor" : undefined }}>
          <b>No direction</b>{value === null && <span className="mk-chip on" style={{ marginLeft: 8 }}>Chosen</span>}
          <p style={{ margin: "6px 0" }}>Follow the reference closely.</p>
          <small className="mut">The look comes from the reference, with your colours.</small>
        </button>
      </div>
      {usedAI && notes.map((n, i) => <small key={i} className="mut" style={{ display: "block", marginTop: 6 }}>{n}</small>)}
    </>}
  </div>;
}
