"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUp, X } from "lucide-react";
import { api } from "@/components/ui";
import type { DFile, Selection } from "@/components/DraftPreview";
import type { DraftFields } from "@/components/DraftTextEditor";
import type { PageSection } from "@/components/useSections";

type Msg = { who: "you" | "ai"; text: string; err?: boolean };

/** The AI's mark: a four-point star that turns and breathes while the AI works, with two small sparks circling it. */
function Spark({ size = 26, live = false }: { size?: number; live?: boolean }) {
  return (<span className={`aip-spark${live ? " live" : ""}`} style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 32 32" width={size} height={size}><path className="aip-star" d="M16 2c1.2 7.4 6.6 12.8 14 14-7.4 1.2-12.8 6.6-14 14-1.2-7.4-6.6-12.8-14-14 7.4-1.2 12.8-6.6 14-14z" fill="currentColor" />
      <circle className="aip-orb a" cx="27" cy="6" r="2.2" fill="currentColor" /><circle className="aip-orb b" cx="5" cy="26" r="1.6" fill="currentColor" /></svg></span>);
}

/** What the AI is doing, read from the server about once a second (api/v1/admin/ai/progress): the real stages of this request, the AI's
    answer count when it needs more than one, the seconds so far and a Stop button. The editor's own last step (saving and showing) follows
    when the server is done. Until the first reading arrives, "Sending your request" is shown. */
type Job = { steps: string[]; stage: number; calls: number; startedAt: number; done: boolean; stopped: boolean };
function Working({ rid, section, onStop }: { rid: string | null; section: boolean; onStop: () => void }) {
  const [t, setT] = useState(0); const [job, setJob] = useState<Job | null>(null); const [stopping, setStopping] = useState(false);
  useEffect(() => { const s = Date.now(); const id = setInterval(() => setT(Math.floor((Date.now() - s) / 1000)), 1000); return () => clearInterval(id); }, []);
  useEffect(() => {
    if (!rid) return; let live = true;
    const read = async () => { try { const j = await api<Job>(`/api/v1/admin/ai/progress?rid=${encodeURIComponent(rid)}`); if (live) setJob(j); } catch { /* not started yet, or gone: keep the last reading */ } };
    void read(); const id = setInterval(read, 1000); return () => { live = false; clearInterval(id); };
  }, [rid]);
  const tail = section ? "Showing it in the preview" : "Saving the change and showing it";
  const steps = job ? [...job.steps, tail] : ["Sending your request"];
  const i = job ? (job.done ? steps.length - 1 : Math.min(job.stage, steps.length - 2)) : 0;
  const label = stopping ? "Stopping" : steps[i] + (job && !job.done && job.calls > 1 && /AI/.test(steps[i]) ? ` (answer ${job.calls})` : "");
  return (<div className="aip-work" role="status" aria-live="polite">
    <Spark size={22} live />
    <div style={{ minWidth: 0, flex: 1 }}><div className="aip-shim" key={label}>{label}…</div>
      <div className="aip-dots" aria-hidden="true">{steps.map((_, k) => <i key={k} className={k < i ? "done" : k === i ? "now" : ""} />)}</div>
      <div className="aip-t">{job ? `Step ${i + 1} of ${steps.length} · ` : ""}{t}s · {section ? "a section takes up to a minute" : "the whole website takes 1 to 3 minutes"}</div>
      {rid && !(job?.done) && <button type="button" className="aip-stop" disabled={stopping} onClick={() => { setStopping(true); onStop(); }}>{stopping ? "Stopping…" : "Stop"}</button>}</div>
  </div>);
}

/** A reply that writes itself in, a few letters at a time (all at once for reduced motion). */
function TypeIn({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return; }
    setN(0); const step = Math.max(1, Math.round(text.length / 60)); const id = setInterval(() => setN((v) => { if (v + step >= text.length) { clearInterval(id); return text.length; } return v + step; }), 16);
    return () => clearInterval(id);
  }, [text]);
  return <>{text.slice(0, n)}{n < text.length && <span className="aip-caret" aria-hidden="true" />}</>;
}
export type AiPanelHandle = { focus: () => void; prefill: (text: string) => void };
type Props = {
  draftId: string; page: string; sel: Selection | null; secs: PageSection[] | null; busy: boolean;
  onApplied: (files: DFile[], textFields: DraftFields) => void; onClearSel: () => void;
  /** A change to the whole website (the slower full rebuild). Returns true when it worked. */
  wholeSite: (text: string, rid?: string) => Promise<true | string>;
  /** Plain commands about the selected section ("delete", "hide", "duplicate") are done by the editor itself. */
  onSectionAction?: (index: number, action: "delete" | "hide" | "show" | "duplicate") => void;
  presets: { label: string; text: string }[];
  onClose?: () => void;
};

/** The right-hand AI panel, like Wix Harmony's "Aria": it knows what is selected (shown as a chip, which can be removed), so
    "make this shorter" changes the chosen section; with nothing selected the request goes to the whole website. */
export const AiPanel = forwardRef<AiPanelHandle, Props>(function AiPanel({ draftId, page, sel, secs, busy, onApplied, onClearSel, wholeSite, presets, onClose, onSectionAction }, ref) {
  const [text, setText] = useState(""); const [msgs, setMsgs] = useState<Msg[]>([]); const [work, setWork] = useState(false); const [rid, setRid] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null); const log = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = log.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [msgs, work, busy]);
  useImperativeHandle(ref, () => ({ focus: () => box.current?.focus(), prefill: (t: string) => { setText(t); box.current?.focus(); } }), []);
  const sec = sel?.sec ? secs?.find((s) => s.index === sel.sec!.index) : undefined;
  const chip = sel ? (sel.kind === "text" ? "Text" : sel.kind === "image" ? "Picture" : sel.kind === "svg" ? "Icon" : sec ? (sec.kind === "header" ? "Header" : sec.kind === "footer" ? "Footer" : sec.label) : "Block") : "Whole website";

  const send = async (t = text) => {
    const ask = t.trim(); if (ask.length < 3 || work || busy) return;
    setMsgs((m) => [...m, { who: "you", text: ask }]); setText(""); setWork(true);
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `r${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
    const stopped = (m: string) => /^Stopped/.test(m);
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
        setRid(id); const r = await api(`/api/v1/admin/drafts/${draftId}/element`, { method: "PUT", body: { op: "instruct", page, index: sel.sec.index, instruction: focus.slice(0, 500), rid: id } });
        onApplied(r.files, r.textFields); onClearSel();
        setMsgs((m) => [...m, { who: "ai", text: `Done: I changed the “${sec?.label ?? "selected"}” section. Use Undo at the top to go back.` }]);
      } else {
        setRid(id); const ok = await wholeSite(ask, id);
        setMsgs((m) => [...m, ok === true ? { who: "ai", text: "Done: the website was changed. Use Undo at the top to go back." } : stopped(ok) ? { who: "ai", text: ok } : { who: "ai", text: `That did not work: ${ok}`, err: true }]);
      }
    } catch (e) { const m = (e as Error).message; setMsgs((x) => [...x, { who: "ai", text: m, err: !stopped(m) }]); }
    finally { setWork(false); setRid(null); }
  };

  return (<aside className="aip" aria-label="Ask AI">
    <style>{`.aip{position:sticky;top:8px;display:flex;flex-direction:column;min-height:min(640px,78vh);max-height:calc(100vh - 24px);border:1px solid var(--line);border-radius:16px;background:linear-gradient(180deg,var(--card),var(--panel,#faf8f6));overflow:hidden}
.aip-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line);font-weight:650}.aip-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
.aip-hi{margin:auto 0;text-align:center}.aip-hi h3{margin:6px 0 2px;font-size:20px;color:var(--orange)}.aip-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:14px}
.aip-chips button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:7px 11px;font:600 12.5px system-ui,sans-serif;cursor:pointer;color:var(--ink)}.aip-chips button:hover{border-color:var(--orange);color:var(--orange)}
.aip-m{max-width:92%;padding:9px 12px;border-radius:12px;font-size:13.5px;line-height:1.45}.aip-m.you{align-self:flex-end;background:var(--dark);color:#fff}.aip-m.ai{align-self:flex-start;background:var(--card);border:1px solid var(--line)}.aip-m.err{border-color:var(--red,#c0392b);color:var(--red,#c0392b)}
.aip-in{margin:10px;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.05)}.aip-ctx{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:var(--orange);color:#fff;font:650 12px system-ui,sans-serif;max-width:100%}
.aip-ctx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}.aip-ctx button{border:0;background:none;color:#fff;cursor:pointer;padding:0;display:grid}.aip-in textarea{width:100%;border:0;outline:0;resize:none;background:none;font:inherit;font-size:14px;padding:8px 2px;color:var(--ink);box-shadow:none}
.aip-send{width:30px;height:30px;border-radius:50%;border:0;background:var(--orange);color:#fff;display:grid;place-items:center;cursor:pointer}.aip-send:disabled{background:var(--line);cursor:default}.aip-note{font-size:11.5px;color:var(--muted);text-align:center;padding:0 12px 10px}
.aip{animation:aip-open .45s cubic-bezier(.22,.8,.2,1) both}@keyframes aip-open{from{opacity:0;transform:translateX(24px)}}
.aip-spark{display:inline-grid;place-items:center;color:var(--orange);flex:none}.aip-spark svg{overflow:visible}.aip-star{transform-origin:16px 16px;transform-box:view-box}.aip-orb{opacity:0;transform-origin:16px 16px;transform-box:view-box}
.aip-hi .aip-spark .aip-star{animation:aip-float 3.6s ease-in-out infinite}@keyframes aip-float{50%{transform:translateY(-3px) rotate(12deg) scale(1.06)}}
.aip-spark.live .aip-star{animation:aip-turn 2.4s cubic-bezier(.6,0,.4,1) infinite}@keyframes aip-turn{0%{transform:rotate(0) scale(1)}50%{transform:rotate(90deg) scale(.78)}100%{transform:rotate(180deg) scale(1)}}
.aip-spark.live .aip-orb{opacity:1;animation:aip-orbit 1.8s linear infinite}.aip-spark.live .aip-orb.b{animation-duration:2.6s;animation-direction:reverse}@keyframes aip-orbit{to{transform:rotate(360deg)}}
.aip-h .aip-spark.live .aip-star{animation-duration:1.6s}
.aip-chips button{animation:aip-up .4s cubic-bezier(.22,.8,.2,1) both}.aip-chips button:nth-child(2){animation-delay:.07s}.aip-chips button:nth-child(3){animation-delay:.14s}.aip-chips button:nth-child(4){animation-delay:.21s}
.aip-m{animation:aip-up .35s cubic-bezier(.22,.8,.2,1) both}@keyframes aip-up{from{opacity:0;transform:translateY(8px)}}
.aip-caret{display:inline-block;width:7px;height:1em;margin-left:2px;vertical-align:-2px;background:var(--orange);border-radius:2px;animation:aip-blink .8s steps(2) infinite}@keyframes aip-blink{50%{opacity:0}}
.aip-work{align-self:flex-start;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:var(--card);border:1px solid var(--line);max-width:92%;animation:aip-up .35s cubic-bezier(.22,.8,.2,1) both}
.aip-shim{font-size:13.5px;font-weight:600;background:linear-gradient(90deg,var(--ink) 0%,var(--ink) 35%,var(--orange) 50%,var(--ink) 65%,var(--ink) 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:aip-shine 2s linear infinite,aip-up .35s both}@keyframes aip-shine{from{background-position:100% 0}to{background-position:-150% 0}}
.aip-dots{display:flex;gap:4px;margin:7px 0 5px}.aip-dots i{width:14px;height:3px;border-radius:2px;background:var(--line);transition:background .4s,width .4s}.aip-dots i.done{background:var(--orange);opacity:.55}.aip-dots i.now{width:24px;background:var(--orange);animation:aip-pulse 1.2s ease-in-out infinite}@keyframes aip-pulse{50%{opacity:.45}}
.aip-t{font-size:11.5px;color:var(--muted)}
.aip-stop{margin-top:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:4px 12px;font:600 12px system-ui,sans-serif;cursor:pointer}.aip-stop:hover:not(:disabled){border-color:var(--red,#c0392b);color:var(--red,#c0392b)}.aip-stop:disabled{opacity:.6;cursor:default}
.aip-in{position:relative;transition:box-shadow .3s}.aip-in.on{border-color:transparent;box-shadow:0 0 0 1px var(--line),0 6px 22px rgba(0,0,0,.08)}.aip-in.on::before{content:'';position:absolute;inset:-2px;border-radius:16px;padding:2px;background:conic-gradient(from var(--aip-a,0deg),transparent 0 60%,var(--orange) 80%,transparent 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:aip-ring 2.2s linear infinite;pointer-events:none}
@property --aip-a{syntax:'<angle>';inherits:false;initial-value:0deg}@keyframes aip-ring{to{--aip-a:360deg}}
.aip-send:not(:disabled){transition:transform .2s}.aip-send:not(:disabled):hover{transform:translateY(-2px)}
@media (prefers-reduced-motion:reduce){.aip,.aip-m,.aip-work,.aip-chips button,.aip-shim,.aip-star,.aip-orb,.aip-dots i.now,.aip-caret,.aip-in.on::before{animation:none!important}.aip-shim{color:var(--ink);background:none}}`}</style>
    <div className="aip-h"><Spark size={18} live={work || busy} /> Ask AI
      {onClose && <button type="button" onClick={onClose} aria-label="Close Ask AI" title="Close (Ask AI in the top bar opens it again)" style={{ marginLeft: "auto", width: 28, height: 28, display: "grid", placeItems: "center", border: 0, borderRadius: "50%", background: "var(--panel,#f2f2f2)", color: "var(--ink)", cursor: "pointer" }}><X size={15} /></button>}</div>
    <div className="aip-log" aria-live="polite" ref={log}>
      {msgs.length === 0 ? <div className="aip-hi"><Spark size={30} /><h3>What should change?</h3>
        <p className="mut" style={{ margin: 0, fontSize: 13 }}>Select a part of the page to change just that part, or ask about the whole website.</p>
        <div className="aip-chips">{presets.map((x) => <button key={x.label} type="button" onClick={() => { setText(x.text); box.current?.focus(); }}>{x.label}</button>)}</div></div>
        : msgs.map((m, i) => <div key={i} className={`aip-m ${m.who}${m.err ? " err" : ""}`}>{m.who === "ai" && i === msgs.length - 1 ? <TypeIn text={m.text} /> : m.text}</div>)}
      {(work || busy) && <Working key={rid ?? "none"} rid={rid} section={!!sel?.sec && work} onStop={() => { if (rid) void api("/api/v1/admin/ai/progress", { method: "POST", body: { rid } }).catch(() => {}); }} />}
    </div>
    <div className={`aip-in${work || busy ? " on" : ""}`}>
      <span className="aip-ctx" title={sel ? "The request changes the section this is in" : "The request changes the whole website"}><span>{chip}</span>{sel && <button type="button" aria-label="Ask about the whole website instead" onClick={onClearSel}><X size={12} /></button>}</span>
      <textarea ref={box} rows={3} value={text} maxLength={sel ? 480 : 4000} onChange={(e) => setText(e.target.value)} placeholder={sel ? "Describe the change, e.g. make it shorter and friendlier" : "Describe the change, e.g. use a darker green and a bigger hero"}
        aria-label="Describe the change" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
      <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" className="aip-send" aria-label="Send" disabled={text.trim().length < 3 || work || busy} onClick={() => send()}><ArrowUp size={16} /></button></div>
    </div>
    <div className="aip-note">AI can make mistakes. Check the result; Undo is at the top.</div>
  </aside>);
});
