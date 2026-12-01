"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Play, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { api } from "@/components/ui";
import type { DFile, Selection } from "@/components/DraftPreview";
import type { DraftFields } from "@/components/DraftTextEditor";

type Engine = "css" | "gsap" | "js";
type Trigger = "load" | "scroll" | "hover" | "loop";
type Opts = { duration: number; delay: number; easing: string; trigger: Trigger; distance?: number; stagger?: number; once: boolean };
type Effect = { id: string; engine: Engine; label: string; description: string; triggers: Trigger[]; uses: ("distance" | "stagger")[]; defaults: Opts };
type Applied = { page: string; path: number[]; tags: string[]; tag: string; effect: string; engine: Engine; label: string; where: string; options: Opts };
type Presets = { source: string | null; libraries: string[]; durations: { name: string; ms: number }[]; easings: { name: string; value: string }[]; effects: { id: string; effect: string; label: string; observed: string; options: Opts }[] };
type Data = { engines: { engine: Engine; label: string; note: string }[]; catalogue: Effect[]; applied: Applied[]; presets: Presets | null };
type Mode = "element" | "section" | "children";

const TRIGGER: Record<Trigger, string> = { load: "When the page opens", scroll: "When scrolled into view", hover: "On hover", loop: "All the time (loop)" };
const EASINGS: [string, string][] = [["cubic-bezier(.22,1,.36,1)", "Smooth stop (default)"], ["ease-out", "Ease out"], ["ease-in-out", "Ease in and out"], ["linear", "Steady"], ["power2.out", "Soft stop (GSAP)"], ["power3.out", "Strong stop (GSAP)"], ["back.out(1.7)", "Small overshoot (GSAP)"], ["expo.out", "Fast start (GSAP)"], ["none", "None (GSAP, scroll-linked)"]];
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The Animation panel of the draft editor: add an entrance, hover, loop or scroll effect to the clicked element or its section, try it in
    the preview, and see / remove the animations on this page. Every change is one History step (Undo takes it back). No AI is used. */
export function AnimationPanel({ draftId, files, page, sel, onApplied, onPreview }: {
  draftId: string; files: DFile[]; page: string; sel: Selection | null;
  onApplied: (files: DFile[], textFields: DraftFields) => void; onPreview: (msg: Record<string, unknown>) => void;
}) {
  const [data, setData] = useState<Data | null>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [note, setNote] = useState("");
  const [effect, setEffect] = useState("fade"); const [opts, setOpts] = useState<Opts | null>(null); const [mode, setMode] = useState<Mode>("element");
  const load = useCallback(() => api<Data>(`/api/v1/admin/drafts/${draftId}/motion`).then((d) => { setData(d); setErr(""); setOpts((o) => o ?? d.catalogue.find((x) => x.id === "fade")?.defaults ?? null); }).catch((e) => setErr((e as Error).message)), [draftId]);
  useEffect(() => { load(); }, [load, files]);

  const eff = data?.catalogue.find((e) => e.id === effect) ?? null;
  // A new effect starts from its own defaults (the theme's or reference's timing when there is one).
  const pick = (id: string, o?: Opts) => { setEffect(id); const e = data?.catalogue.find((x) => x.id === id); if (e) setOpts({ ...e.defaults, ...(o ?? {}) }); };
  // Another element clicked (or another page): start again on "this element".
  const selKey = `${page}:${sel?.path.join(".") ?? ""}`; const [seenKey, setSeenKey] = useState(selKey);
  if (seenKey !== selKey) { setSeenKey(selKey); setMode("element"); setNote(""); }

  const onPage = useMemo(() => (data?.applied ?? []).filter((a) => a.page === page), [data, page]);
  const current = sel ? onPage.find((a) => same(a.path, sel.path)) : undefined;
  const hasRuntime = (files.find((f) => f.path === page)?.content ?? "").includes("cms-motion.js");
  const target = (): Record<string, unknown> | null => !sel ? null : mode === "element" ? { path: sel.path, tags: sel.tags } : sel.sec ? { section: sel.sec.index } : null;
  const set = (p: Partial<Opts>) => setOpts((o) => (o ? { ...o, ...p } : o));

  const post = async (body: Record<string, unknown>, done: string) => {
    if (busy) return; setBusy(true); setErr(""); setNote("");
    try { const r = await api(`/api/v1/admin/drafts/${draftId}/motion`, { method: "POST", body }); onApplied(r.files, r.textFields); setData((d) => (d ? { ...d, applied: r.applied } : d)); setNote(r.note || done); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const applyNow = (id = effect, o = opts) => { const t = target(); if (!t || !o) return; post({ op: mode === "children" ? "apply-to-section-children" : "apply", page, target: t, effect: id, options: o }, "Added. Undo in History takes it back."); };
  const removeAt = (t: Record<string, unknown>) => post({ op: "remove", page, target: t }, "Removed.");
  const preview = () => { if (!sel || !opts) return; onPreview({ cmsMotion: "preview", effect, opts, children: mode === "children", ...(mode === "element" ? { path: sel.path, tags: sel.tags } : { section: sel.sec?.index }) }); };

  if (!data) return <div className="card"><h2 style={{ marginTop: 0 }}><Sparkles size={16} /> Animation</h2>{err ? <p className="err-text" role="alert">{err}</p> : <p className="mut">Loading…</p>}</div>;
  const easings: [string, string][] = [...(data.presets?.easings ?? []).map((e) => [e.value, `Reference: ${e.name}`] as [string, string]), ...EASINGS];
  if (opts && !easings.some(([v]) => v === opts.easing)) easings.unshift([opts.easing, opts.easing]);
  const showStagger = !!eff && (eff.uses.includes("stagger") || mode === "children");

  return (<div className="card">
    <h2 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 6 }}><Sparkles size={16} aria-hidden /> Animation</h2>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 10, margin: "0 0 12px", borderRadius: 12, background: "var(--peach)" }}>
      <span style={{ flex: "1 1 160px", fontSize: 13 }}><b>Animate the whole site</b><br /><span className="mut">Every section on every page that does not move yet slides in as it scrolls into view.</span></span>
      <button type="button" className="btn sm orange" disabled={busy} onClick={() => post({ op: "animate-site", effect: "slide-up" }, "The whole site is animated. Undo in History takes it back.")}><Sparkles size={13} aria-hidden /> Animate all</button>
    </div>
    {!sel ? <p className="mut" style={{ fontSize: 13 }}>Click an element or a section in the preview to animate it.</p> : opts && eff && <>
      <fieldset style={{ border: 0, padding: 0, margin: "0 0 10px" }}><legend className="mut" style={{ fontSize: 13, marginBottom: 4 }}>Animate</legend>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {([["element", `This ${sel.tag}`], ["section", "Its whole section"], ["children", "Each item in it, in turn"]] as [Mode, string][]).map(([m, l]) =>
            <button key={m} type="button" className={"btn sm" + (mode === m ? " dark" : "")} aria-pressed={mode === m} disabled={m !== "element" && !sel.sec} onClick={() => setMode(m)}>{l}</button>)}
        </div>
        {mode === "children" && <small className="mut">Each block inside {sel.sec ? "the section" : "it"} gets the effect, a little after the one before.</small>}
      </fieldset>

      <div className="field"><label htmlFor="an-effect">Effect</label>
        <select id="an-effect" value={effect} onChange={(e) => pick(e.target.value)}>
          {data.engines.map((g) => <optgroup key={g.engine} label={g.label}>{data.catalogue.filter((e) => e.engine === g.engine).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</optgroup>)}
        </select>
        <small className="mut">{eff.description}{eff.engine === "gsap" ? " Adds GSAP to this page." : ""}</small></div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div className="field"><label htmlFor="an-dur">Duration (ms)</label><input id="an-dur" type="number" min={50} max={60000} step={50} value={opts.duration} onChange={(e) => set({ duration: Number(e.target.value) })} /></div>
        <div className="field"><label htmlFor="an-delay">Delay (ms)</label><input id="an-delay" type="number" min={0} max={10000} step={50} value={opts.delay} onChange={(e) => set({ delay: Number(e.target.value) })} /></div>
      </div>
      {!!data.presets?.durations.length && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "-4px 0 8px" }} role="group" aria-label="Duration presets">
        {data.presets.durations.map((d) => <button key={d.name} type="button" className="btn sm" aria-pressed={opts.duration === d.ms} onClick={() => set({ duration: d.ms })}>{d.name} {d.ms} ms</button>)}</div>}
      <div className="field"><label htmlFor="an-ease">Easing</label>
        <select id="an-ease" value={opts.easing} onChange={(e) => set({ easing: e.target.value })}>{easings.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div className="field"><label htmlFor="an-trig">Starts</label>
        <select id="an-trig" value={opts.trigger} onChange={(e) => set({ trigger: e.target.value as Trigger })}>{eff.triggers.map((t) => <option key={t} value={t}>{TRIGGER[t]}</option>)}</select></div>
      {(eff.uses.includes("distance") || showStagger) && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {eff.uses.includes("distance") && <div className="field"><label htmlFor="an-dist">{eff.id === "pin-section" ? "Stays for (px of scroll)" : "Distance (px)"}</label><input id="an-dist" type="number" min={0} max={eff.id === "pin-section" ? 3000 : 400} value={opts.distance ?? 0} onChange={(e) => set({ distance: Number(e.target.value) })} /></div>}
        {showStagger && <div className="field"><label htmlFor="an-stag">Gap between items (ms)</label><input id="an-stag" type="number" min={0} max={2000} step={10} value={opts.stagger ?? 80} onChange={(e) => set({ stagger: Number(e.target.value) })} /></div>}
      </div>}
      {opts.trigger === "scroll" && <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, marginBottom: 10 }}><input type="checkbox" checked={opts.once} onChange={(e) => set({ once: e.target.checked })} /> Only the first time it is seen</label>}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" className="btn sm" onClick={preview} disabled={!hasRuntime} title={hasRuntime ? "Plays the effect in the preview without saving" : "Preview works once this page has one animation"}><Play size={13} aria-hidden /> Preview</button>
        <button type="button" className="btn dark sm" onClick={() => applyNow()} disabled={busy || (mode !== "element" && !sel.sec)}><Check size={13} aria-hidden /> Apply</button>
        <button type="button" className="btn sm" onClick={() => { const t = target(); if (t) removeAt(t); }} disabled={busy || (mode === "element" && !current)} title={mode === "element" ? "Removes the animation from this element and everything inside it" : "Removes every animation in this section"}><Trash2 size={13} aria-hidden /> Remove</button>
      </div>
      {!hasRuntime && <small className="mut">Preview plays after the first animation on this page is applied.</small>}
      {current && <p className="mut" style={{ fontSize: 13, margin: "8px 0 0" }}>Now: <b>{current.label}</b>, {current.options.duration} ms.</p>}
    </>}

    {!!data.presets?.effects.length && sel && <div style={{ marginTop: 14 }}>
      <h3 style={{ fontSize: 14, margin: "0 0 4px" }}>Use the reference’s motion</h3>
      <p className="mut" style={{ fontSize: 12, margin: "0 0 6px" }}>Measured on {data.presets.source ?? "the reference site"}. One click applies it to what you selected.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {data.presets.effects.map((p) => <button key={p.id} type="button" className="btn sm" style={{ justifyContent: "flex-start", textAlign: "left" }} disabled={busy} title={p.observed}
          onClick={() => { pick(p.effect, p.options); applyNow(p.effect, p.options); }}>{p.label} · {p.options.duration} ms</button>)}
      </div></div>}

    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
        <h3 style={{ fontSize: 14, margin: 0 }}>On this page ({onPage.length})</h3>
        {!!onPage.length && <button type="button" className="btn sm" onClick={() => onPreview({ cmsMotion: "replay" })}><RotateCcw size={13} aria-hidden /> Replay all</button>}
      </div>
      {!onPage.length ? <p className="mut" style={{ fontSize: 13 }}>No animations yet.</p>
        : <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", display: "flex", flexDirection: "column", gap: 4 }}>
          {onPage.map((a) => <li key={a.path.join(".")} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <span style={{ flex: 1, minWidth: 0 }}><b>{a.label}</b> <span className="mut">on {a.where}</span></span>
            <button type="button" className="btn sm" disabled={busy} aria-label={`Remove ${a.label} from ${a.where}`} onClick={() => removeAt({ path: a.path, tags: a.tags })}><Trash2 size={13} aria-hidden /></button>
          </li>)}</ul>}
    </div>
    {note && <p className="mut" role="status" style={{ fontSize: 13 }}>{note}</p>}
    {err && <p className="err-text" role="alert">{err}</p>}
  </div>);
}
