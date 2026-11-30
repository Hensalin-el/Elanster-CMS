"use client";
/* The site's own pictures are shown from data: addresses, which next/image cannot optimise, so plain <img> is right. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
import { dataUrl, type DFile } from "@/components/DraftPreview";

/** "Background" for the chosen section, like the builders' "Replace background": the site's own colours (read from its stylesheet)
    and its own photos (under a dark tint, so text stays readable), or none. */
export function SectionBackground({ files, page, onPick }: { files: DFile[]; page: string; onPick: (props: Record<string, string>) => void }) {
  const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; const c = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", k); window.addEventListener("mousedown", c); return () => { window.removeEventListener("keydown", k); window.removeEventListener("mousedown", c); }; }, [open]);
  const colours = useMemo(() => {
    const css = files.filter((f) => /\.css$/i.test(f.path) && !f.b64 && !/kit\.css$/.test(f.path)).map((f) => f.content).join("\n");
    const root = (css.match(/:root\s*\{[^}]*\}/g) ?? []).join(" ");
    const hex = [...root.matchAll(/--[\w-]+\s*:\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)].map((m) => m[1].toLowerCase());
    return [...new Set(["#ffffff", ...hex])].slice(0, 12);
  }, [files]);
  const up = "../".repeat(page.split("/").length - 1);
  const photos = useMemo(() => files.filter((f) => f.b64 && /\.(jpe?g|png|webp|avif)$/i.test(f.path) && !/logo|icon|favicon/i.test(f.path)).slice(0, 8), [files]);
  const pick = (p: Record<string, string>) => { onPick(p); setOpen(false); };
  return (<div ref={box} style={{ position: "relative" }}>
    <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}><ImageIcon size={13} aria-hidden="true" /> Background</button>
    {open && <div role="dialog" aria-label="Section background" className="card" style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, zIndex: 20, width: 300, padding: 14, boxShadow: "0 12px 32px rgba(0,0,0,.16)" }}>
      <b style={{ fontSize: 13 }}>Colour</b>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0 14px" }}>
        {colours.map((c) => <button key={c} type="button" title={c} aria-label={`Background ${c}`} onClick={() => pick({ backgroundPhoto: "", background: c })} style={{ width: 30, height: 30, borderRadius: "50%", border: "1px solid var(--line)", background: c, cursor: "pointer" }} />)}
      </div>
      <b style={{ fontSize: 13 }}>Photo</b>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, margin: "8px 0 12px" }}>
        {photos.map((f) => <button key={f.path} type="button" title={f.path} onClick={() => pick({ backgroundPhoto: up + f.path })} style={{ padding: 0, border: "1px solid var(--line)", borderRadius: 8, overflow: "hidden", cursor: "pointer", aspectRatio: "1/1", background: "var(--panel)" }}>
          <img src={dataUrl(f)} alt={`Use ${f.path} as the background`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} loading="lazy" /></button>)}
        {!photos.length && <small className="mut" style={{ gridColumn: "1/-1" }}>This site has no photos yet.</small>}
      </div>
      <button type="button" className="btn sm" onClick={() => pick({ backgroundPhoto: "", background: "" })}>No background</button>
    </div>}
  </div>);
}
