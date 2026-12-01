"use client";
import { useEffect, useState } from "react";
import { api } from "@/components/ui";
import type { DFile } from "@/components/DraftPreview";

export type PageSection = { index: number; tag: string; label: string; kind: string; start: number; hash?: string };

/** The blocks of one draft page (header, hero, events, footer…), re-read whenever the files change. Several screens use it:
    the style picker, the insert picker, and the preview's "add a section here" bars. */
export function useSections(draftId: string, page: string, files: DFile[] | undefined): PageSection[] | null {
  const [secs, setSecs] = useState<PageSection[] | null>(null);
  useEffect(() => {
    if (!files) return;
    let live = true;
    // An identical answer keeps the same array, so the preview is not rebuilt for nothing.
    const keep = (prev: PageSection[] | null, next: PageSection[]) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
    // a failed read (a dropped database connection) is tried again twice, so the editor does not silently lose its section tools
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (tries: number) => api(`/api/v1/admin/drafts/${draftId}/styles?page=${encodeURIComponent(page)}`)
      .then((r) => { if (live) setSecs((p) => keep(p, r.sections)); })
      .catch(() => { if (!live) return; if (tries > 0) timer = setTimeout(() => load(tries - 1), 1500); else setSecs([]); });
    load(2);
    return () => { live = false; if (timer) clearTimeout(timer); };
  }, [draftId, page, files]);
  return secs;
}
