"use client";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, Sparkles, X } from "lucide-react";
import { api } from "@/components/ui";
import type { DFile, Selection } from "@/components/DraftPreview";
import type { DraftFields } from "@/components/DraftTextEditor";
import type { PageSection } from "@/components/useSections";

type Msg = { who: "you" | "ai"; text: string; err?: boolean };
export type AiPanelHandle = { focus: () => void; prefill: (text: string) => void };
type Props = {
  draftId: string; page: string; sel: Selection | null; secs: PageSection[] | null; busy: boolean;
  onApplied: (files: DFile[], textFields: DraftFields) => void; onClearSel: () => void;
  /** A change to the whole website (the slower full rebuild). Returns true when it worked. */
  wholeSite: (text: string) => Promise<true | string>;
  /** Plain commands about the selected section ("delete", "hide", "duplicate") are done by the editor itself. */
  onSectionAction?: (index: number, action: "delete" | "hide" | "show" | "duplicate") => void;
  presets: { label: string; text: string }[];
  onClose?: () => void;
};

/** The right-hand AI panel, like Wix Harmony's "Aria": it knows what is selected (shown as a chip, which can be removed), so
    "make this shorter" changes the chosen section; with nothing selected the request goes to the whole website. */
export const AiPanel = forwardRef<AiPanelHandle, Props>(function AiPanel({ draftId, page, sel, secs, busy, onApplied, onClearSel, wholeSite, presets, onClose, onSectionAction }, ref) {
  const [text, setText] = useState(""); const [msgs, setMsgs] = useState<Msg[]>([]); const [work, setWork] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => box.current?.focus(), prefill: (t: string) => { setText(t); box.current?.focus(); } }), []);
  const sec = sel?.sec ? secs?.find((s) => s.index === sel.sec!.index) : undefined;
  const chip = sel ? (sel.kind === "text" ? "Text" : sel.kind === "image" ? "Picture" : sel.kind === "svg" ? "Icon" : sec ? (sec.kind === "header" ? "Header" : sec.kind === "footer" ? "Footer" : sec.label) : "Block") : "Whole website";

  const send = async (t = text) => {
    const ask = t.trim(); if (ask.length < 3 || work || busy) return;
    setMsgs((m) => [...m, { who: "you", text: ask }]); setText(""); setWork(true);
    try {
      // "delete", "remove this", "hide it": plain commands are done at once, without the AI (the same as the section's own buttons)
      const cmd = /^(delete|remove|hide|show|duplicate|copy)\b(\s+(this|it|that|the)?\s*(section|block|part)?)?\s*[.!]?$/i.exec(ask);
      if (cmd && sel?.sec && onSectionAction) {
        const verb = cmd[1].toLowerCase(); const action = verb === "remove" ? "delete" : verb === "copy" ? "duplicate" : (verb as "delete" | "hide" | "show" | "duplicate");
        onSectionAction(sel.sec.index, action);
        setMsgs((m) => [...m, { who: "ai", text: `${action === "delete" ? "Deleting" : action === "hide" ? "Hiding" : action === "show" ? "Showing" : "Duplicating"} the “${sec?.label ?? "selected"}” section. Use Undo at the top to go back.` }]);
        return;
      }
      if (sel?.sec) {
        // A request about a chosen thing changes the section it is in (the AI rewrites that one section, in the site's own design).
        const focus = sel.kind === "text" && sel.text ? `In the text “${sel.text.slice(0, 200)}”: ${ask}` : sel.kind === "image" ? `About the picture in this section: ${ask}` : ask;
        const r = await api(`/api/v1/admin/drafts/${draftId}/element`, { method: "PUT", body: { op: "instruct", page, index: sel.sec.index, instruction: focus.slice(0, 500) } });
        onApplied(r.files, r.textFields); onClearSel();
        setMsgs((m) => [...m, { who: "ai", text: `Done: I changed the “${sec?.label ?? "selected"}” section. Use Undo at the top to go back.` }]);
      } else {
        const ok = await wholeSite(ask);
        setMsgs((m) => [...m, ok === true ? { who: "ai", text: "Done: the website was changed. Use Undo at the top to go back." } : { who: "ai", text: `That did not work: ${ok}`, err: true }]);
      }
    } catch (e) { setMsgs((m) => [...m, { who: "ai", text: (e as Error).message, err: true }]); }
    finally { setWork(false); }
  };

  return (<aside className="aip" aria-label="Ask AI">
    <style>{`.aip{position:sticky;top:8px;display:flex;flex-direction:column;min-height:min(640px,78vh);max-height:calc(100vh - 24px);border:1px solid var(--line);border-radius:16px;background:linear-gradient(180deg,var(--card),var(--panel,#faf8f6));overflow:hidden}
.aip-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line);font-weight:650}.aip-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
.aip-hi{margin:auto 0;text-align:center}.aip-hi h3{margin:6px 0 2px;font-size:20px;color:var(--orange)}.aip-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:14px}
.aip-chips button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:7px 11px;font:600 12.5px system-ui,sans-serif;cursor:pointer;color:var(--ink)}.aip-chips button:hover{border-color:var(--orange);color:var(--orange)}
.aip-m{max-width:92%;padding:9px 12px;border-radius:12px;font-size:13.5px;line-height:1.45}.aip-m.you{align-self:flex-end;background:var(--dark);color:#fff}.aip-m.ai{align-self:flex-start;background:var(--card);border:1px solid var(--line)}.aip-m.err{border-color:var(--red,#c0392b);color:var(--red,#c0392b)}
.aip-in{margin:10px;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.05)}.aip-ctx{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:var(--orange);color:#fff;font:650 12px system-ui,sans-serif;max-width:100%}
.aip-ctx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}.aip-ctx button{border:0;background:none;color:#fff;cursor:pointer;padding:0;display:grid}.aip-in textarea{width:100%;border:0;outline:0;resize:none;background:none;font:inherit;font-size:14px;padding:8px 2px;color:var(--ink);box-shadow:none}
.aip-send{width:30px;height:30px;border-radius:50%;border:0;background:var(--orange);color:#fff;display:grid;place-items:center;cursor:pointer}.aip-send:disabled{background:var(--line);cursor:default}.aip-note{font-size:11.5px;color:var(--muted);text-align:center;padding:0 12px 10px}`}</style>
    <div className="aip-h"><Sparkles size={16} style={{ color: "var(--orange)" }} /> Ask AI
      {onClose && <button type="button" onClick={onClose} aria-label="Close Ask AI" title="Close (Ask AI in the top bar opens it again)" style={{ marginLeft: "auto", width: 28, height: 28, display: "grid", placeItems: "center", border: 0, borderRadius: "50%", background: "var(--panel,#f2f2f2)", color: "var(--ink)", cursor: "pointer" }}><X size={15} /></button>}</div>
    <div className="aip-log" aria-live="polite">
      {msgs.length === 0 ? <div className="aip-hi"><Sparkles size={26} style={{ color: "var(--orange)" }} /><h3>What should change?</h3>
        <p className="mut" style={{ margin: 0, fontSize: 13 }}>Select a part of the page to change just that part, or ask about the whole website.</p>
        <div className="aip-chips">{presets.map((x) => <button key={x.label} type="button" onClick={() => { setText(x.text); box.current?.focus(); }}>{x.label}</button>)}</div></div>
        : msgs.map((m, i) => <div key={i} className={`aip-m ${m.who}${m.err ? " err" : ""}`}>{m.text}</div>)}
      {(work || busy) && <div className="aip-m ai" role="status">Working on it… a section takes up to a minute, the whole website 1 to 3 minutes.</div>}
    </div>
    <div className="aip-in">
      <span className="aip-ctx" title={sel ? "The request changes the section this is in" : "The request changes the whole website"}><span>{chip}</span>{sel && <button type="button" aria-label="Ask about the whole website instead" onClick={onClearSel}><X size={12} /></button>}</span>
      <textarea ref={box} rows={3} value={text} maxLength={sel ? 480 : 4000} onChange={(e) => setText(e.target.value)} placeholder={sel ? "Describe the change, e.g. make it shorter and friendlier" : "Describe the change, e.g. use a darker green and a bigger hero"}
        aria-label="Describe the change" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
      <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" className="aip-send" aria-label="Send" disabled={text.trim().length < 3 || work || busy} onClick={() => send()}><ArrowUp size={16} /></button></div>
    </div>
    <div className="aip-note">AI can make mistakes. Check the result; Undo is at the top.</div>
  </aside>);
});
