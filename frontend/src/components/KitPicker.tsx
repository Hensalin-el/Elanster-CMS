"use client";
import { useEffect, useState } from "react";
import { api } from "@/components/ui";

type Kit = { id: string; name: string; by: string; group: string; about: string; chars: number; on: boolean };

/** The design kits for a build, as compact chips grouped by what they do, with "All kits" and "Defaults". Starts on the defaults.
    The same kits the /ai wizard offers (GET /api/v1/admin/ai/kits); every chosen kit is read, each with a fair share of the budget. */
export function KitPicker({ value, onChange }: { value: string[] | null; onChange: (ids: string[]) => void }) {
  const [kits, setKits] = useState<Kit[]>([]); const [max, setMax] = useState(14);
  useEffect(() => { let live = true; api("/api/v1/admin/ai/kits").then((r) => { if (!live) return; setKits(r.kits); setMax(r.max); if (value === null) onChange(r.kits.filter((k: Kit) => k.on).map((k: Kit) => k.id)); }).catch(() => {}); return () => { live = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!kits.length) return null;
  const on = value ?? []; const groups = [...new Set(kits.map((k) => k.group))];
  const chars = Math.min(kits.filter((k) => on.includes(k.id)).reduce((n, k) => n + Math.min(k.chars, 20000), 0), 120_000);
  const chip = (sel: boolean): React.CSSProperties => ({ padding: "6px 11px", borderRadius: 999, border: sel ? "2px solid var(--orange)" : "1px solid var(--line)", background: sel ? "var(--peach)" : "var(--card)", color: sel ? "var(--orange)" : "var(--ink)", font: "600 12.5px system-ui,sans-serif", cursor: "pointer" });
  return (<div className="field">
    <label style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>Design kits <span className="mut" style={{ fontWeight: 400 }}>(written design rules the AI must follow)</span>
      <span style={{ marginLeft: "auto", display: "inline-flex", gap: 6 }}>
        <button type="button" className="btn sm" onClick={() => onChange(kits.slice(0, max).map((k) => k.id))}>All kits</button>
        <button type="button" className="btn sm" onClick={() => onChange(kits.filter((k) => k.on).map((k) => k.id))}>Defaults</button></span></label>
    <div style={{ display: "grid", gap: 8 }}>{groups.map((g) => <div key={g} style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      <span className="mut" style={{ fontSize: 12, width: 92 }}>{g}</span>
      {kits.filter((k) => k.group === g).map((k) => { const sel = on.includes(k.id);
        return <button key={k.id} type="button" aria-pressed={sel} title={`${k.about} (${k.by})`} style={chip(sel)} onClick={() => onChange(sel ? on.filter((x) => x !== k.id) : [...on, k.id].slice(0, max))}>{k.name}</button>; })}</div>)}</div>
    <small>{on.length} of {kits.length} kits · adds about {Math.round(chars / 4).toLocaleString()} tokens. With many kits each one is shortened a little so all of them fit.</small>
  </div>);
}
