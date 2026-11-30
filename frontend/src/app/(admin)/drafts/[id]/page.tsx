"use client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Files, History, Palette, PencilLine, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, useToast } from "@/components/ui";
import { Preview, type DFile, type EditMsg, type PreviewHandle, type Selection } from "@/components/DraftPreview";
import { DraftInspector } from "@/components/DraftInspector";
import { useSections } from "@/components/useSections";
import { DraftTextEditor, type DraftFields } from "@/components/DraftTextEditor";
import { AddSection } from "@/components/AddSection";
import { SectionBackground } from "@/components/SectionBackground";
import { QuickBar } from "@/components/QuickBar";
import { useClickEdit } from "@/components/DraftClickEdit";
import { DraftHistory } from "@/components/DraftHistory";
import { DraftImages } from "@/components/DraftImages";
import { DraftStyles } from "@/components/DraftStyles";
import { DraftBrandStyles } from "@/components/DraftBrandStyles";
import { DraftPages } from "@/components/DraftPages";
import { AnimationPanel } from "@/components/AnimationPanel";
import { BuildReport } from "@/components/BuildReport";
import { BlankPicturesBanner, DraftCheck, RepairBanner } from "@/components/DraftCheck";

/** One click: the AI audits the page against the anti-AI-look rules (labels over headings, icon-circle grids, stat strips, invented logos, filler words, brackets) and fixes them. */
const LESS_AI = "Review the whole website as a strict human editor and remove everything that makes it look or read as AI-made: labels or pills above headings, identical icon-in-circle feature grids, strips of big numbers or words over small labels, invented logos, emoji or typed glyphs used as icons, gradient text, nested cards, fade-in on every section, filler words (welcome to, journey, elevate, seamless, vibrant, passionate), invented facts, quotes or statistics, square brackets or placeholder text, and links to #. Keep the real content and the layout; vary the rhythm between sections; make every heading name a real thing and every button a verb plus what the visitor gets.";


/** The complete polish, in the order a careful editor would do it: every skill area, the latest rules, phones, animation, and last of all a strict check that the content is really this client's. */
const FULL_POLISH = "Run a full check and polish of the whole website, in this order, fixing everything you find while keeping the real content and the layout. (1) Apply every design skill in your instructions: typography, colour, layout and spacing, page sections, imagery and icons, accessibility, SEO and sharing details, forms and edge cases, and the anti-AI-slop and copy rules. (2) Apply the latest rules and remove anything that still looks like a template or like AI output. (3) Make it fully responsive: check 360, 390, 768, 1024 and 1440 pixels, no sideways scroll, 44px tap targets, readable type, a working mobile menu. (4) Make it ALIVE with the complete motion system: a hero load sequence, varied staggered scroll reveals (visible without JavaScript), ambient hero motion, parallax on the hero picture, counters for supplied numbers, a header that reacts to scrolling, hover and press feedback on every button and card, a sliding mobile menu, all at 60fps and with reduced motion respected; if a reference animation exists, match its kinds, timings and easing. (5) LAST, re-read the client brief and make the website really theirs: every name, place, time, number, address and claim must come from the brief (replace or remove anything invented or left over from a reference), every heading names a real thing, every button says what the visitor gets, and the pages and menu match the pages the client asked for. Do not add pictures or words that are not from the brief.";
type Q = { key: string; label: string; type: "text" | "textarea" | "color" | "list"; default: string; required: boolean; help: string };
type Draft = { id: string; name: string; kind: "template" | "ai"; source: { template?: string; answers?: Record<string, string>; brief?: Record<string, unknown>; clone?: { url?: string; pages?: number; assets?: number; at?: string } }; files: DFile[]; websiteId: string | null; textFields?: DraftFields };

/** The workspace for one draft: look at it, change it, and only at the end connect GitHub and publish. */
export default function DraftPage() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { toast, el } = useToast();
  const [d, setD] = useState<Draft | null>(null); const [qs, setQs] = useState<Q[]>([]); const [ans, setAns] = useState<Record<string, string>>({}); const [name, setName] = useState("");
  const [page, setPage] = useState("index.html"); const [busy, setBusy] = useState(""); const [err, setErr] = useState(""); const [saved, setSaved] = useState("");
  const [feedback, setFeedback] = useState(""); const [repo, setRepo] = useState(""); const [branch, setBranch] = useState("main"); const [domain, setDomain] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onClickSaved = useCallback((files: DFile[], textFields: DraftFields) => setD((x) => (x ? { ...x, files, textFields: textFields ?? x.textFields } : x)), []);
  const click = useClickEdit({ draftId: id, files: d?.files ?? [], textFields: d?.textFields, page, onSaved: onClickSaved, toast });
  const secs = useSections(id, page, d?.files);
  const [addAfter, setAddAfter] = useState<number | null>(null); const [addGen, setAddGen] = useState(false);
  const clickEdit = click.onEdit;
  const [sel, setSel] = useState<Selection | null>(null);
  const [tab, setTab] = useState<"" | "edit" | "pages" | "page" | "history">("");
  const [stylesRun, setStylesRun] = useState<{ index: number; nonce: number } | null>(null);
  const prev = useRef<PreviewHandle>(null);
  // What the preview reports: a click selects (the right-hand panel then shows only what fits it), a double-click edit saves text, the + bar opens the add picker.
  type SecAct = "up" | "down" | "duplicate" | "hide" | "show" | "delete";
  const secAct = useCallback((index: number, action: SecAct) => {
    if (action === "delete" && !confirm("Delete this section from the page? You can bring it back from History.")) return;
    const done: Record<string, string> = { up: "Moved up", down: "Moved down", duplicate: "Section duplicated", hide: "Section hidden", show: "Section shown", delete: "Section deleted" };
    api(`/api/v1/admin/drafts/${id}/element`, { method: "PUT", body: { op: "section", page, index, action } })
      .then((r) => { onClickSaved(r.files, r.textFields); setSel(null); toast(done[action] ?? "Saved"); })
      .catch((e) => toast((e as Error).message));
  }, [id, page, onClickSaved, toast]);
  const onPreviewEdit = useCallback((m: EditMsg) => {
    if (m.type === "addAfter") setAddAfter(m.index);
    else if (m.type === "secAction") secAct(m.index, m.action);
    else if (m.type === "select") setSel(m);
    else if (m.type === "deselect") setSel(null);
    else clickEdit(m);
  }, [clickEdit, secAct]);
  const clearSel = useCallback(() => { setSel(null); prev.current?.post({ elClear: true }); }, []);
  const goPage = (p: string) => { setSel(null); setPage(p); };
  // A page that no longer exists (deleted, renamed, or removed by Undo) must not stay open in the preview.
  const missing = !!d && !d.files.some((f) => f.path === page);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (missing && d) { const next = d.files.find((f) => f.path === "index.html") ?? d.files.find((f) => /\.html?$/i.test(f.path)); if (next) { setSel(null); setPage(next.path); } } }, [missing, d]);
  // A change that moves or removes parts of the page makes the old selection point at the wrong thing, so the panel lets go of it.
  const onApplied = useCallback((files: DFile[], textFields: DraftFields) => onClickSaved(files, textFields), [onClickSaved]);

  const reload = async () => { const x: Draft = await api(`/api/v1/admin/drafts/${id}`); setD(x); return x; };
  useEffect(() => { (async () => { try {
    const x = await reload(); setName(x.name); setAns(x.source.answers ?? {});
    if (x.kind === "template") { const all = await api("/api/v1/admin/templates"); setQs(all.find((t: { slug?: string; questions?: Q[] }) => t.slug === x.source.template)?.questions ?? []); }
  } catch (e) { setErr((e as Error).message); } })(); }, [id]); // eslint-disable-line

  /** A template draft is built again after every change, so the preview follows what the person types. */
  const change = (patch: { answers?: Record<string, string>; name?: string }) => {
    if (patch.answers) setAns(patch.answers); if (patch.name !== undefined) setName(patch.name);
    if (timer.current) clearTimeout(timer.current); setSaved("Saving…");
    timer.current = setTimeout(async () => { try { const r = await api(`/api/v1/admin/drafts/${id}`, { method: "PUT", body: { answers: patch.answers ?? ans, name: (patch.name ?? name).trim().length >= 2 ? (patch.name ?? name) : undefined } });
      setD((x) => (x ? { ...x, files: r.files ?? x.files, name: patch.name ?? x.name } : x)); setSaved("Saved"); setErr(""); } catch (e) { setSaved(""); setErr((e as Error).message); } }, 700);
  };
  const applyChange = async (text: string = feedback): Promise<boolean> => { if (!d) return false; setErr(""); setBusy("The AI is changing your website. This takes 1 to 3 minutes…");
    try { const r = await api("/api/v1/admin/ai/generate", { method: "POST", body: { brief: d.source.brief, previous: { files: d.files.filter((f) => !f.b64), feedback: text } } });
      await api(`/api/v1/admin/drafts/${id}`, { method: "PUT", body: { files: r.files, label: `AI: ${text.trim().slice(0, 70)}` } }); await reload(); setFeedback(""); toast("Changed"); return true; } catch (e) { setErr((e as Error).message); return false; } finally { setBusy(""); } };
  // the publish check's problems (placeholders, contact fallback, broken links, a page still being built): shown as a list, with "Publish anyway"
  const [pubProblems, setPubProblems] = useState<{ id: string; page?: string; message: string }[]>([]);
  const publish = async (force = false) => { setErr(""); setBusy("Publishing…");
    try { await api(`/api/v1/admin/drafts/${id}/publish`, { method: "POST", body: { gitRepo: repo, gitBranch: branch || "main", domain, force } }); setPubProblems([]); toast(`${name} is now a website`); router.push("/websites"); }
    catch (e) { const p = (e as { data?: { problems?: { id: string; page?: string; message: string }[] } }).data?.problems; setPubProblems(p ?? []); setErr((e as Error).message); setBusy(""); } };

  if (!d) return err ? <p className="err-text">{err}</p> : <div className="skel" aria-busy="true"><div /><div /><div /></div>;
  return (<>
    <div className="head"><div><h1>{d.name}</h1><p>{d.source.clone ? "Cloned from reference" : d.kind === "ai" ? "Made with AI" : "From a template"} · change anything, nothing is published until the last step.</p></div><Link className="btn" href="/drafts"><ArrowLeft size={15} /> All drafts</Link></div>
    <BuildReport source={d.source as Parameters<typeof BuildReport>[0]["source"]} />
    {d.kind === "ai" && <BlankPicturesBanner draftId={id} files={d.files} onApplied={(f, t) => { onApplied(f, t); clearSel(); }} />}
    <RepairBanner draftId={id} files={d.files} isClone={!!d.source.clone} onApplied={(f, t) => { onApplied(f, t); clearSel(); }} />
    {busy && <div className="card" role="status" style={{ marginBottom: 14 }}><b>{busy}</b><div className="skel" aria-busy="true" style={{ marginTop: 10 }}><div /></div></div>}
    <style>{`.ed3{display:grid;grid-template-columns:340px minmax(0,1fr) 280px;gap:16px;align-items:start}.ed3>.ed-page{order:1}.ed3>.ed-tools{order:0;display:grid!important;grid-template-columns:64px minmax(0,1fr);align-items:start}.ed3>.ed-tools>*:not(.ed-rail){grid-column:2}.ed3>.ed-pub{order:2}.ed-rail{grid-column:1;grid-row:1/span 20;position:sticky;top:8px;display:flex;flex-direction:column;gap:4px;padding:6px;border:1px solid var(--line);border-radius:16px;background:var(--card)}.ed-rail-btn{position:relative;display:grid;justify-items:center;gap:3px;padding:9px 2px;border:0;border-radius:12px;background:none;color:var(--muted);font:600 10.5px system-ui,sans-serif;cursor:pointer}.ed-rail-btn:hover{background:var(--panel);color:var(--ink)}.ed-rail-btn.on{background:var(--peach);color:var(--orange)}.ed-rail-btn i{position:absolute;top:6px;right:10px;width:7px;height:7px;border-radius:50%;background:var(--orange)}.ed3.rail-only{grid-template-columns:72px minmax(0,1fr) 280px}.ed3.rail-only>.ed-tools{grid-template-columns:64px!important}.ed3.rail-only>.ed-tools>*:not(.ed-rail){display:none}@media(max-width:1280px){.ed3{grid-template-columns:340px minmax(0,1fr)}.ed3.rail-only{grid-template-columns:72px minmax(0,1fr)}.ed3>.ed-pub{order:3;grid-column:1/-1;position:static!important}}@media(max-width:900px){.ed3{grid-template-columns:minmax(0,1fr)}.ed3>.ed-tools{order:2}}.ed2{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:18px;align-items:start}`}</style>
    <div className={d.kind === "ai" ? "ed3" + (tab ? "" : " rail-only") : "ed2"}>
      <div className="ed-page">
        {d.kind === "ai" && (() => {
          const cur = sel?.sec ? secs?.find((s) => s.index === sel.sec!.index) : undefined; const edge = cur?.kind === "header" || cur?.kind === "footer";
          const wholeSection = !!sel && sel.kind === "block" && /^(section|header|footer|div|article|aside|nav)$/.test(sel.tag) && !!cur && sel.path.length <= 3;
          const put = (body: Record<string, unknown>, done: string) => api(`/api/v1/admin/drafts/${id}/element`, { method: "PUT", body: { page, path: sel!.path, tags: sel!.tags, ...body } })
            .then((r) => { onClickSaved(r.files, r.textFields); toast(done); }).catch((e) => toast((e as Error).message));
          return (<div role="toolbar" aria-label="Page editor" style={{ position: "sticky", top: 8, zIndex: 5, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, padding: "8px 10px", marginBottom: 12, border: "1px solid var(--line)", borderRadius: 999, background: "var(--card)", boxShadow: "0 6px 20px rgba(0,0,0,.08)" }}>
            <button type="button" className="btn orange" onClick={() => setAddAfter(cur ? cur.index : -1)} style={{ boxShadow: "0 4px 14px rgba(242,111,44,.3)" }}>+ Add</button>
            <span aria-hidden="true" style={{ width: 1, alignSelf: "stretch", background: "var(--line)", margin: "0 4px" }} />
            {sel && !wholeSection ? <>
              <QuickBar key={sel.path.join(".")} sel={sel} onStyle={(props) => put({ op: "style", props }, "Saved")} onAttrs={(attrs) => put({ op: "attrs", attrs }, "Description saved")} onText={(before, after) => click.saveText(before, after)}
                onSection={() => prev.current?.post({ elSelect: "section" })} onMore={() => setTab("edit")} />
              <button type="button" className="btn dark sm" style={{ marginLeft: "auto" }} onClick={clearSel}>Done</button>
            </> : cur ? <>
              <span style={{ padding: "6px 12px", borderRadius: 999, background: "var(--peach)", color: "var(--orange)", fontWeight: 650, fontSize: 13, maxWidth: 220, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title="The chosen section">{cur.kind === "header" ? "Header" : cur.kind === "footer" ? "Footer" : cur.label}</span>
              {!edge && <button type="button" className="btn sm" onClick={() => secAct(cur.index, "up")} aria-label="Move section up">&#8593; Up</button>}
              {!edge && <button type="button" className="btn sm" onClick={() => secAct(cur.index, "down")} aria-label="Move section down">&#8595; Down</button>}
              {!edge && <button type="button" className="btn sm" onClick={() => secAct(cur.index, "duplicate")}>Duplicate</button>}
              <span onMouseDownCapture={() => prev.current?.post({ elSelect: "section" })}><SectionBackground files={d.files} page={page} onPick={(props) => {
                if (!sel || sel.kind !== "block") { toast("Click the section's edit icon first, then choose a background."); return; }
                api(`/api/v1/admin/drafts/${id}/element`, { method: "PUT", body: { op: "style", page, path: sel.path, tags: sel.tags, props } })
                  .then((r) => { onClickSaved(r.files, r.textFields); toast("Background changed"); }).catch((e) => toast((e as Error).message));
              }} /></span>
              <button type="button" className="btn sm" onClick={() => secAct(cur.index, sel?.sec?.hidden ? "show" : "hide")}>{sel?.sec?.hidden ? "Show" : "Hide"}</button>
              {!edge && <button type="button" className="btn sm danger" onClick={() => secAct(cur.index, "delete")}>Delete</button>}
              <button type="button" className="btn dark sm" style={{ marginLeft: "auto" }} onClick={clearSel}>Done</button>
            </> : <span className="mut" style={{ fontSize: 13, paddingLeft: 2 }}>Click a section or anything on the page to edit it. Double-click text to type.</span>}
          </div>);
        })()}
        <Preview ref={prev} files={d.files} page={page} setPage={goPage} editable={d.kind === "ai"} onEdit={onPreviewEdit} sections={secs} highlight={sel ? { path: sel.path, tags: sel.tags } : null} />
      </div>
      <div className="ed-tools" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {d.kind === "template" ? <div className="card"><h2 style={{ marginTop: 0 }}>Customise <small className="mut" style={{ fontWeight: 400 }}>{saved}</small></h2>
          <div className="field"><label htmlFor="dn">Website name</label><input id="dn" type="text" value={name} onChange={(e) => change({ name: e.target.value })} /></div>
          {qs.map((q) => (<div className="field" key={q.key}><label htmlFor={"q-" + q.key}>{q.label}{q.required && " *"}</label>
            {q.type === "textarea" || q.type === "list" ? <textarea id={"q-" + q.key} rows={q.type === "list" ? 4 : 3} value={ans[q.key] ?? q.default} onChange={(e) => change({ answers: { ...ans, [q.key]: e.target.value } })} />
              : q.type === "color" ? <input id={"q-" + q.key} type="color" value={/^#[0-9a-f]{6}$/i.test(ans[q.key] ?? q.default) ? (ans[q.key] ?? q.default) : "#2563eb"} onChange={(e) => change({ answers: { ...ans, [q.key]: e.target.value } })} style={{ width: 70, height: 40, padding: 2 }} />
              : <input id={"q-" + q.key} type="text" value={ans[q.key] ?? q.default} onChange={(e) => change({ answers: { ...ans, [q.key]: e.target.value } })} />}
            {q.type === "list" && <small>One item per line.</small>}</div>))}
          {!qs.length && <p className="mut">This design has no questions. Change the text after publishing, in the page editor.</p>}</div>
        : <>
          {stylesRun && <DraftStyles key={stylesRun.nonce} draftId={id} files={d.files} page={page} secs={secs} onApplied={(f, t) => { onApplied(f, t); clearSel(); }} autoRun={stylesRun.index} />}
          <div role="tablist" aria-label="Editor tools" aria-orientation="vertical" className="ed-rail">
            {([["edit", "Edit", PencilLine], ["pages", "Pages", Files], ["page", "Design", Palette], ["history", "History", History]] as const).map(([k, l, I]) => <button key={k} type="button" role="tab" aria-selected={tab === k} title={l} onClick={() => setTab((t) => (t === k ? "" : k))} className={"ed-rail-btn" + (tab === k ? " on" : "")}><I size={18} aria-hidden="true" /><span>{l}</span>{k === "edit" && sel ? <i aria-hidden="true" /> : null}</button>)}
            <button type="button" title="Add a section" onClick={() => { setAddGen(false); setAddAfter(sel?.sec ? sel.sec.index : -1); }} className="ed-rail-btn"><Plus size={18} aria-hidden="true" /><span>Add</span></button>
          </div>
          {tab === "edit" && <DraftInspector key={sel ? `${page}:${sel.kind}:${sel.path.join(".")}` : "none"} draftId={id} files={d.files} page={page} pages={d.files.filter((f) => /\.html?$/i.test(f.path)).map((f) => f.path)} sel={sel} secs={secs}
            reference={(d.source as { reference?: { name: string; creator?: string | null; url: string } }).reference ?? null} onApplied={(f, t) => { onApplied(f, t); }}
            onNear={(mode) => prev.current?.post({ elSelect: mode })} actions={{ saveText: click.saveText, chooseImage: click.chooseImage, editVector: click.editVector }}
            onStyles={(index) => setStylesRun({ index, nonce: Date.now() })} onAdd={(index) => setAddAfter(index)} onClear={clearSel} />}
          {tab === "edit" && <AnimationPanel draftId={id} files={d.files} page={page} sel={sel} onApplied={onApplied} onPreview={(m) => prev.current?.post(m)} />}
          {tab === "pages" && <DraftPages draftId={id} page={page} files={d.files} published={!!d.websiteId} onApplied={(f, t) => { onApplied(f, t); clearSel(); }} onOpen={(p) => { goPage(p); }} onRenamed={(from, to) => { if (page === from) goPage(to); }} />}
          {tab === "page" && <>
            <DraftCheck draftId={id} files={d.files} canRebuild={!d.source.clone} onApplied={(f, t) => { onApplied(f, t); clearSel(); }} onPolishPrompt={() => setFeedback(FULL_POLISH)} />
            <div className="card"><h2 style={{ marginTop: 0 }}>Ask the AI to change the whole page</h2>
              <p className="mut" style={{ marginTop: -6, fontSize: 13 }}>For a change to one part, click that part instead: it is quicker and uses fewer AI credits.</p>
              <div className="field"><textarea rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Make the hero bigger, use a darker blue, add a pricing section…" aria-label="What should change?" /></div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn" disabled={!!busy || feedback.trim().length < 3} onClick={() => void applyChange()}><RefreshCw size={14} /> Apply change</button>
                <button className="btn" disabled={!!busy} title="Checks the whole website against the anti-AI-look rules and fixes what it finds" onClick={() => setFeedback(LESS_AI)}>Make it look less AI-made</button></div></div>
            <DraftStyles draftId={id} files={d.files} page={page} secs={secs} onApplied={onClickSaved} />
            <DraftBrandStyles draftId={id} files={d.files} onApplied={onClickSaved} />
            <AddSection draftId={id} activePath={page} files={d.files} sections={secs} onAdded={onClickSaved} />
            <DraftImages draftId={id} files={d.files} onDone={onClickSaved} />
            {d.textFields && <DraftTextEditor draftId={id} textFields={d.textFields} activePath={page} onSaved={(files, textFields) => setD((x) => (x ? { ...x, files, textFields } : x))} />}</>}
          {tab === "history" && <DraftHistory draftId={id} files={d.files} onMoved={(f, t) => { onClickSaved(f, t); clearSel(); }} />}</>}
        <button className="btn danger" onClick={async () => { if (!confirm(`Delete the draft “${d.name}”?`)) return; try { await api(`/api/v1/admin/drafts/${id}`, { method: "DELETE" }); router.push("/drafts"); } catch (e) { setErr((e as Error).message); } }}><Trash2 size={14} /> Delete draft</button>
      </div>
      {d.kind === "ai" ? <div className="ed-pub" style={{ display: "flex", flexDirection: "column", gap: 14, position: "sticky", top: 8 }}>
        {d.websiteId ? <div className="card"><h2 style={{ marginTop: 0 }}>Published</h2><p className="mut">This draft is already a website.</p><Link className="btn dark" href="/websites">Open Websites</Link></div>
        : <form className="card" onSubmit={(e) => { e.preventDefault(); publish(); }}><h2 style={{ marginTop: 0 }}>Last step: publish</h2>
          <p className="mut" style={{ marginTop: -4 }}>Connect an empty GitHub repository. The files are saved there and the website joins your CMS.</p>
          <div className="field"><label htmlFor="p-r">GitHub repository (new, empty)</label><input id="p-r" type="text" required value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="Hensalin/my-website" autoComplete="off" spellCheck={false} /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}><div className="field"><label htmlFor="p-b">Branch</label><input id="p-b" type="text" value={branch} onChange={(e) => setBranch(e.target.value)} /></div>
            <div className="field"><label htmlFor="p-d">Live address</label><input id="p-d" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="optional" /></div></div>
          <button className="btn dark" disabled={!!busy}>Connect GitHub and publish</button>
          {pubProblems.length > 0 && <div className="err-text" role="alert" style={{ marginTop: 10, fontSize: 13 }}><b>Not ready to publish yet:</b>
            <ul style={{ margin: "4px 0 8px 18px" }}>{pubProblems.slice(0, 15).map((p) => <li key={p.id + (p.page ?? "") + p.message}>{p.page ? `${p.page}: ` : ""}{p.message}</li>)}</ul>
            <button type="button" className="btn sm" disabled={!!busy} onClick={() => { if (confirm(`Publish anyway, with ${pubProblems.length} problem(s) still open? Visitors will see them.`)) void publish(true); }}>Publish anyway</button></div>}</form>}
        {err && !pubProblems.length && <p className="err-text" role="alert">{err}</p>}
      </div> : <div style={{ display: "contents" }}>
        {d.websiteId ? <div className="card"><h2 style={{ marginTop: 0 }}>Published</h2><p className="mut">This draft is already a website.</p><Link className="btn dark" href="/websites">Open Websites</Link></div>
        : <form className="card" onSubmit={(e) => { e.preventDefault(); publish(); }}><h2 style={{ marginTop: 0 }}>Last step: publish</h2>
          <p className="mut" style={{ marginTop: -4 }}>Connect an empty GitHub repository. The files are saved there and the website joins your CMS.</p>
          <div className="field"><label htmlFor="p-r">GitHub repository (new, empty)</label><input id="p-r" type="text" required value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="Hensalin/my-website" autoComplete="off" spellCheck={false} /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}><div className="field"><label htmlFor="p-b">Branch</label><input id="p-b" type="text" value={branch} onChange={(e) => setBranch(e.target.value)} /></div>
            <div className="field"><label htmlFor="p-d">Live address</label><input id="p-d" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="optional" /></div></div>
          <button className="btn dark" disabled={!!busy}>Connect GitHub and publish</button>
          {pubProblems.length > 0 && <div className="err-text" role="alert" style={{ marginTop: 10, fontSize: 13 }}><b>Not ready to publish yet:</b>
            <ul style={{ margin: "4px 0 8px 18px" }}>{pubProblems.slice(0, 15).map((p) => <li key={p.id + (p.page ?? "") + p.message}>{p.page ? `${p.page}: ` : ""}{p.message}</li>)}</ul>
            <button type="button" className="btn sm" disabled={!!busy} onClick={() => { if (confirm(`Publish anyway, with ${pubProblems.length} problem(s) still open? Visitors will see them.`)) void publish(true); }}>Publish anyway</button></div>}</form>}
        {err && !pubProblems.length && <p className="err-text" role="alert">{err}</p>}
      </div>}
    </div>{click.ui}
    {addAfter !== null && <AddSection draftId={id} activePath={page} files={d.files} sections={secs} presetAfter={addAfter < 0 ? null : addAfter} startGen={addGen} onAdded={onClickSaved} onClose={() => { setAddAfter(null); setAddGen(false); }} />}{el}</>);
}
