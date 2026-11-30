"use client";
import { useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, SlidersHorizontal, SquareDashed } from "lucide-react";
import type { Selection } from "@/components/DraftPreview";

const SIZES = ["14px", "16px", "18px", "20px", "24px", "28px", "32px", "40px", "48px", "56px", "64px", "72px", "88px"];
const RADII: [string, string][] = [["0px", "Square"], ["8px", "Soft"], ["16px", "Round"], ["999px", "Pill"]];
const hex6 = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? "#" + c.slice(1).split("").map((x) => x + x).join("") : "#000000");

/** The few tools a chosen thing needs, in the top bar (like the builders' floating toolbar): text gets colour, size, bold and alignment;
    a picture gets its description and Replace; a block gets its background and corners. "More" opens every setting on the left. */
export function QuickBar({ sel, onStyle, onAttrs, onText, onSection, onMore }: {
  sel: Selection; onStyle: (props: Record<string, string>) => void; onAttrs: (attrs: Record<string, string>) => void; onText: (before: string, after: string) => void; onSection: () => void; onMore: () => void;
}) {
  const st = sel.style; const [alt, setAlt] = useState(sel.attrs?.alt ?? ""); const [words, setWords] = useState(sel.text ?? "");
  const saveWords = () => { const w = words.replace(/\s+/g, " ").trim(); if (w && w !== (sel.text ?? "")) onText(sel.text ?? "", w); };
  const icon = (on: boolean): React.CSSProperties => ({ width: 32, height: 32, display: "grid", placeItems: "center", border: "1px solid var(--line)", borderRadius: 8, background: on ? "var(--peach)" : "var(--card)", color: on ? "var(--orange)" : "var(--ink)", cursor: "pointer" });
  const sep = <span aria-hidden="true" style={{ width: 1, alignSelf: "stretch", background: "var(--line)", margin: "0 2px" }} />;
  const label = { text: "Text", image: "Picture", svg: "Icon", video: "Video", block: "Block" }[sel.kind];
  return (<>
    <span style={{ padding: "6px 12px", borderRadius: 999, background: "var(--peach)", color: "var(--orange)", fontWeight: 650, fontSize: 13 }}>{label}</span>
    {sel.kind === "text" && <>
      <input type="text" value={words} onChange={(e) => setWords(e.target.value)} onBlur={saveWords} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setWords(sel.text ?? ""); }}
        aria-label="The words of this text" maxLength={500} style={{ height: 32, flex: "1 1 220px", minWidth: 160, borderRadius: 8, border: "1px solid var(--line)", padding: "0 10px", background: "var(--card)", color: "var(--ink)" }} />
      <label title="Text colour" style={{ display: "inline-flex" }}><span className="sr-only" style={{ position: "absolute", left: -9999 }}>Text colour</span>
        <input type="color" value={hex6(st.color)} onChange={(e) => onStyle({ color: e.target.value })} style={{ width: 32, height: 32, flex: "none", padding: 2, border: "1px solid var(--line)", borderRadius: 8, background: "var(--card)", cursor: "pointer" }} /></label>
      <select aria-label="Text size" value={SIZES.includes(st.fontSize) ? st.fontSize : ""} onChange={(e) => e.target.value && onStyle({ fontSize: e.target.value })} style={{ height: 32, width: 96, flex: "none", borderRadius: 8, border: "1px solid var(--line)", padding: "0 6px", background: "var(--card)", color: "var(--ink)" }}>
        <option value="">{st.fontSize}</option>{SIZES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
      <button type="button" title="Bold" aria-pressed={+st.fontWeight >= 600} style={icon(+st.fontWeight >= 600)} onClick={() => onStyle({ fontWeight: +st.fontWeight >= 600 ? "400" : "700" })}><Bold size={15} /></button>
      {sep}
      {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([a, I]) => <button key={a} type="button" title={`Align ${a}`} aria-pressed={st.textAlign === a} style={icon(st.textAlign === a)} onClick={() => onStyle({ textAlign: a })}><I size={15} /></button>)}
    </>}
    {sel.kind === "image" && <>
      <input type="text" value={alt} onChange={(e) => setAlt(e.target.value)} onBlur={() => alt !== (sel.attrs?.alt ?? "") && onAttrs({ alt })} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        placeholder="Describe the picture" aria-label="Picture description (alt text)" maxLength={200} style={{ height: 32, width: 210, flex: "none", borderRadius: 8, border: "1px solid var(--line)", padding: "0 10px", background: "var(--card)", color: "var(--ink)" }} />
      <button type="button" className="btn sm" onClick={onMore}>Replace</button>
    </>}
    {sel.kind === "block" && <>
      <label title="Background colour" style={{ display: "inline-flex" }}><span className="sr-only" style={{ position: "absolute", left: -9999 }}>Background colour</span>
        <input type="color" value={hex6(st.background)} onChange={(e) => onStyle({ background: e.target.value })} style={{ width: 32, height: 32, flex: "none", padding: 2, border: "1px solid var(--line)", borderRadius: 8, background: "var(--card)", cursor: "pointer" }} /></label>
      <select aria-label="Corners" value={RADII.some(([v]) => v === st.borderRadius) ? st.borderRadius : ""} onChange={(e) => e.target.value && onStyle({ borderRadius: e.target.value })} style={{ height: 32, width: 96, flex: "none", borderRadius: 8, border: "1px solid var(--line)", padding: "0 6px", background: "var(--card)", color: "var(--ink)" }}>
        <option value="">Corners</option>{RADII.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
    </>}
    {sep}
    {sel.sec && <button type="button" className="btn sm" onClick={onSection} title="Choose the whole section"><SquareDashed size={13} /> Section</button>}
    <button type="button" className="btn sm" onClick={onMore} title="Every setting, on the left"><SlidersHorizontal size={13} /> More</button>
  </>);
}
