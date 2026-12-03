"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Mail, MailOpen, Trash2 } from "lucide-react";
import { api, fmt, useToast } from "@/components/ui";

type Item = { id: string; page: string; fields: Record<string, string>; readAt: string | null; createdAt: string };
type Inbox = { name: string; endpoint: string; unread: number; items: Item[] };

/** Messages visitors sent through the website's forms. The forms post here once the website is published from the CMS. */
export default function InboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Inbox | null>(null); const [open, setOpen] = useState<string | null>(null); const { toast, el } = useToast();
  const load = useCallback(() => api<Inbox>(`/api/v1/admin/drafts/${id}/inbox`).then(setData).catch((e) => toast(e.message, true)), [id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  const mark = async (ids: string[], read: boolean) => { try { await api(`/api/v1/admin/drafts/${id}/inbox`, { method: "PATCH", body: { ids, read } }); load(); } catch (e) { toast((e as Error).message, true); } };
  const remove = async (it: Item) => { if (!confirm("Delete this message? It cannot be brought back.")) return; try { await api(`/api/v1/admin/drafts/${id}/inbox`, { method: "DELETE", body: { ids: [it.id] } }); toast("Message deleted"); load(); } catch (e) { toast((e as Error).message, true); } };
  const toggle = (it: Item) => { const next = open === it.id ? null : it.id; setOpen(next); if (next && !it.readAt) mark([it.id], true); };
  const title = (it: Item) => it.fields.name || it.fields.Name || it.fields.email || it.fields.Email || Object.values(it.fields).find((v) => v.trim()) || "Message";
  const unreadIds = data?.items.filter((i) => !i.readAt).map((i) => i.id) ?? [];

  return (<>
    <div className="head"><div><Link href="/drafts" className="btn" style={{ marginBottom: 10 }}><ArrowLeft size={15} /> Drafts</Link>
      <h1>Inbox{data ? ` · ${data.name}` : ""}</h1><p>Messages people sent through this website&apos;s forms. Forms are connected when the website is published.</p></div>
      {unreadIds.length > 0 && <button className="btn" onClick={() => mark(unreadIds, true)}><MailOpen size={15} /> Mark all read</button>}</div>
    {!data ? <div className="skel" aria-busy="true"><div /><div /></div> : !data.items.length ? <div className="empty">No messages yet.</div> :
      <div style={{ display: "grid", gap: 8 }}>{data.items.map((it) => (
        <div key={it.id} className="card" style={{ padding: 0, overflow: "hidden" }}>
          <button onClick={() => toggle(it)} aria-expanded={open === it.id} style={{ all: "unset", cursor: "pointer", display: "flex", gap: 12, alignItems: "center", width: "100%", boxSizing: "border-box", padding: "12px 16px" }}>
            {it.readAt ? <MailOpen size={16} aria-label="Read" /> : <Mail size={16} aria-label="Unread" />}
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: it.readAt ? 400 : 600 }}>{title(it)}</span>
            <small style={{ opacity: .7, whiteSpace: "nowrap" }}>{it.page || "/"} · {fmt(it.createdAt)}</small>
          </button>
          {open === it.id && <div style={{ padding: "0 16px 14px" }}>
            <dl style={{ display: "grid", gridTemplateColumns: "minmax(90px,160px) 1fr", gap: "6px 14px", margin: 0 }}>
              {Object.entries(it.fields).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt style={{ opacity: .7 }}>{k}</dt><dd style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{v}</dd></div>)}
            </dl>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn" onClick={() => mark([it.id], false)}><Mail size={15} /> Mark unread</button>
              <button className="btn" onClick={() => remove(it)}><Trash2 size={15} /> Delete</button>
            </div>
          </div>}
        </div>))}</div>}
    {el}</>);
}
