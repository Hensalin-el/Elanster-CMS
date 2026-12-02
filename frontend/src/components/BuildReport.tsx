"use client";
import { Check, CircleAlert, ClipboardList } from "lucide-react";

type RequestCheck = { request: string; met: boolean; where: string };
/** One page of a multi-page build: its own checks (title, description, one h1, content, links, pictures) and the requests that name it. */
type PageReport = { file: string; title: string; ok: boolean; words: number; issues: { id: string; severity: "fail" | "warn"; message: string }[]; refPath?: string; requests?: RequestCheck[] };
type Claude = { state?: string; error?: string; notes?: string[]; requests?: RequestCheck[]; pages?: PageReport[]; steps?: number; at?: string };
type Source = { claude?: Claude; fresh?: { notes?: string[] }; completion?: { notes?: string[] }; wants?: string; index?: string } & Record<string, unknown>;

/** What happened during a "Build like Claude" build, shown on the draft instead of being kept only in the database: each of the client's own
    requests (met or not, and where), the field research, what is still missing, and the build's own notes ("Still to check", the final browser check). */
export function BuildReport({ source }: { source: Source | null | undefined }) {
  // a Build-like-Claude draft has its own report; an AI Create draft only has the notes the completion step wrote (what it added and could not do)
  const comp = source?.completion?.notes ?? [];
  const fr = source?.fresh?.notes ?? [];   // a fresh build (new design from a reference) keeps its notes here
  const c = source?.claude ?? (fr.length ? ({ state: "done", notes: fr } as Claude) : undefined) ?? (comp.length ? ({ state: "done" } as Claude) : undefined); if (!c) return null;
  const requests = c.requests ?? []; const notes = c.notes ?? comp; const pages = c.pages ?? [];
  const missing = (source?.index ?? "").split(/\n## 18\. Still missing[^\n]*\n/)[1]?.split(/\n## /)[0]?.split("\n").map((l) => l.replace(/^- /, "").trim()).filter(Boolean) ?? [];
  const bad = c.state === "failed" || c.state === "interrupted";
  const unmet = requests.filter((r) => !r.met).length;
  return (<details className="card" open={bad || unmet > 0 || pages.some((p) => !p.ok)} style={{ margin: "0 0 16px" }}>
    <summary style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
      <ClipboardList size={16} /> Build report
      <span className="mut" style={{ fontWeight: 400, fontSize: 13 }}>
        {bad ? (c.state === "interrupted" ? "interrupted" : "failed") : c.state === "stopped" ? "stopped by you" : c.state === "building" ? "still building" : "finished"}
        {requests.length > 0 && ` · your requests: ${requests.length - unmet} of ${requests.length} met`}{missing.length > 0 && ` · ${missing.length} fact(s) still missing`}</span>
    </summary>
    <div style={{ display: "grid", gap: 12, marginTop: 12, fontSize: 13.5 }}>
      {c.error && <p role="alert" style={{ margin: 0, color: "var(--danger, #b42318)" }}><CircleAlert size={14} style={{ verticalAlign: -2 }} /> {c.error}</p>}
      {pages.length > 1 && <div><b>Pages</b> <span className="mut">({pages.filter((p) => p.ok).length} of {pages.length} without problems)</span>
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0, display: "grid", gap: 6 }}>
          {pages.map((p) => { const fails = p.issues.filter((i) => i.severity === "fail"); const warns = p.issues.filter((i) => i.severity === "warn");
            return <li key={p.file} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                {p.ok ? <Check size={15} style={{ color: "var(--ok, #16a34a)" }} aria-label="No problems" /> : <CircleAlert size={15} style={{ color: "var(--warn, #b54708)" }} aria-label="Problems" />}
                <b>{p.title}</b> <code style={{ fontSize: 12 }}>{p.file}</code> <span className="mut" style={{ fontSize: 12 }}>{p.words} words{p.refPath ? ` · follows the reference's ${p.refPath}` : ""}{fails.length ? ` · ${fails.length} to fix` : ""}{warns.length ? ` · ${warns.length} to look at` : ""}</span></div>
              {p.issues.length > 0 && <ul style={{ margin: "4px 0 0 20px", fontSize: 13 }}>{p.issues.slice(0, 8).map((i) => <li key={i.id + i.message} style={{ color: i.severity === "fail" ? "var(--danger, #b42318)" : "var(--muted)" }}>{i.message}</li>)}</ul>}
              {!!p.requests?.length && <small className="mut" style={{ display: "block", marginTop: 4 }}>Your requests for this page: {p.requests.filter((r) => r.met).length} of {p.requests.length} met</small>}</li>; })}
        </ul></div>}
      {requests.length > 0 && <div><b>Your requests</b>
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0, display: "grid", gap: 4 }}>
          {requests.map((r) => <li key={r.request} style={{ display: "flex", gap: 8 }}>
            {r.met ? <Check size={15} style={{ color: "var(--ok, #16a34a)", flexShrink: 0, marginTop: 2 }} aria-label="Met" /> : <CircleAlert size={15} style={{ color: "var(--warn, #b54708)", flexShrink: 0, marginTop: 2 }} aria-label="Not met" />}
            <span>{r.request}{r.where && <small className="mut" style={{ display: "block" }}>{r.met ? "Where: " : "Why: "}{r.where}</small>}</span></li>)}
        </ul>
        {unmet > 0 && <small className="mut">Ask for each one that is not met under &ldquo;Change something&rdquo;, or edit it by hand.</small>}</div>}
      {source?.wants && !requests.length && <p className="mut" style={{ margin: 0 }}>The AI did not report on your requests one by one: check them in the preview.</p>}
      {missing.length > 0 && <div><b>Facts still missing</b> <span className="mut">(left out or shown as a [placeholder]; never invented)</span>
        <ul style={{ margin: "6px 0 0 18px" }}>{missing.slice(0, 20).map((m) => <li key={m}>{m}</li>)}</ul></div>}
      {notes.length > 0 && <div><b>Notes from the build</b>
        <ul style={{ margin: "6px 0 0 18px", display: "grid", gap: 4 }}>{notes.slice(0, 30).map((n, i) => <li key={i} style={{ whiteSpace: "pre-wrap" }}>{n.length > 900 ? `${n.slice(0, 900)}…` : n}</li>)}</ul></div>}
    </div>
  </details>);
}
