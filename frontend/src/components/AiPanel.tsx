"use client";
import { useState } from "react";
import { HelpCircle, LayoutTemplate, Palette, Send, Sparkles, Wand2, X } from "lucide-react";

/** The editor's right side, like the big site builders' AI assistant: a greeting, four starting points (Generate, Add, Design, How to)
    and one box to ask for a change. With a section chosen on the page, the request changes only that section (shown as a chip);
    otherwise it changes the whole page. Every change is one step in History, so it can be undone. */
export function AiPanel({ section, busy, onGenerate, onAdd, onDesign, onAskSection, onAskPage, onClearSection }: {
  section: { index: number; label: string } | null; busy: boolean;
  onGenerate: () => void; onAdd: () => void; onDesign: () => void;
  onAskSection: (index: number, text: string) => Promise<boolean>; onAskPage: (text: string) => Promise<boolean>; onClearSection: () => void;
}) {
  const [text, setText] = useState(""); const [help, setHelp] = useState(false); const [working, setWorking] = useState(false);
  const send = async () => {
    const t = text.trim(); if (t.length < 3 || working || busy) return;
    setWorking(true);
    try { const ok = section ? await onAskSection(section.index, t) : await onAskPage(t); if (ok) setText(""); } finally { setWorking(false); }
  };
  const chip: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px", border: "1px solid var(--line)", borderRadius: 12, background: "var(--card)", color: "var(--ink)", font: "600 13.5px system-ui, sans-serif", cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,.05)" };
  return (<aside aria-label="AI assistant" className="card" style={{ position: "sticky", top: 8, display: "flex", flexDirection: "column", minHeight: "min(720px, calc(100vh - 32px))", padding: 18 }}>
    <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, fontSize: 17 }}><Sparkles size={17} color="var(--orange)" aria-hidden="true" /> AI</h2>
    <div style={{ flex: 1, display: "grid", alignContent: "center", justifyItems: "center", textAlign: "center", gap: 14, padding: "18px 0" }}>
      <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--peach)", color: "var(--orange)" }}><Sparkles size={22} /></span>
      <div><div style={{ fontSize: 22, fontWeight: 650, color: "var(--orange)" }}>Hello</div><div className="mut" style={{ fontSize: 14, marginTop: 4 }}>What can I help you with?</div></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%", maxWidth: 280 }}>
        <button type="button" style={chip} onClick={onGenerate} title="Describe a section and the AI writes it in your site's design"><Wand2 size={15} aria-hidden="true" /> Generate</button>
        <button type="button" style={chip} onClick={onAdd} title="Pick a ready section"><LayoutTemplate size={15} aria-hidden="true" /> Add</button>
        <button type="button" style={chip} onClick={onDesign} title="The site's colours and fonts"><Palette size={15} aria-hidden="true" /> Design</button>
        <button type="button" style={chip} onClick={() => setHelp((h) => !h)} aria-expanded={help}><HelpCircle size={15} aria-hidden="true" /> How to?</button>
      </div>
      {help && <ul style={{ textAlign: "left", margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.65, maxWidth: 300 }} className="mut">
        <li>Click any text, picture or block on the page to change it.</li>
        <li>Double-click text to type straight into the page.</li>
        <li>Point at a section to move, copy, hide or delete it, or to add one below.</li>
        <li>Choose a section, then ask here to change just that section.</li>
        <li>Every change can be undone in History.</li></ul>}
    </div>
    <div style={{ border: "1px solid var(--line)", borderRadius: 16, padding: 10, background: "var(--panel)" }}>
      {section && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8, padding: "3px 6px 3px 10px", borderRadius: 999, background: "var(--orange)", color: "#fff", fontSize: 12, fontWeight: 650, maxWidth: "100%" }}>
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{section.label}</span>
        <button type="button" onClick={onClearSection} aria-label="Ask about the whole page instead" style={{ border: 0, background: "none", color: "#fff", cursor: "pointer", display: "grid", placeItems: "center", padding: 0 }}><X size={13} /></button></span>}
      <label htmlFor="ai-ask" className="sr-only" style={{ position: "absolute", left: -9999 }}>Ask the AI</label>
      <textarea id="ai-ask" rows={3} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
        placeholder={section ? "Describe what to change in this section" : "Describe what to change on the page"} style={{ width: "100%", border: 0, background: "transparent", resize: "none", font: "inherit", fontSize: 14, outline: "none", color: "var(--ink)" }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <small className="mut">{working ? (section ? "Changing this section…" : "Changing the page (1 to 3 minutes)…") : "Enter to send"}</small>
        <button type="button" className="btn orange sm" disabled={text.trim().length < 3 || working || busy} onClick={() => void send()} aria-label="Send to the AI"><Send size={13} /></button>
      </div>
    </div>
    <small className="mut" style={{ textAlign: "center", marginTop: 8 }}>The AI can make mistakes. Every change can be undone in History.</small>
  </aside>);
}
