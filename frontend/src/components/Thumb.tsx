"use client";
import { useEffect, useId, useRef, useState } from "react";

/** A page (or a piece of one) shown small: rendered 1280px wide and scaled down to fit its box. The frame is not clickable
    itself, so the buttons around it stay in charge. Used by the 4-styles comparison and the insert picker's live previews.
    `fit`: the box takes the piece's own height (like Wix's section picker), so a tall section is shown whole instead of cut. */
export function Thumb({ doc, title, height = 300, fit = false }: { doc: string; title: string; height?: number; fit?: boolean }) {
  const box = useRef<HTMLDivElement>(null); const [s, setS] = useState(0.3); const [h, setH] = useState(height);
  const id = useId(); const [full, setFull] = useState<number | null>(null);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => { setS(el.clientWidth / 1280 || 0.3); setH(el.clientHeight); }); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    if (!fit) return;
    const on = (e: MessageEvent) => { const d = e.data as { thumb?: string; h?: number }; if (d?.thumb === id && typeof d.h === "number" && d.h >= 40) setFull(Math.min(d.h, 2400)); };
    window.addEventListener("message", on); return () => window.removeEventListener("message", on);
  }, [fit, id]);
  // the frame reports its content height once loaded (it cannot be read from outside: the frame has no same-origin access)
  // it reports again shortly after (pictures and fonts can change the height, and a report sent before this box listened would be lost)
  const src = fit ? doc.replace(/<\/body>/i, `<script>(function(){function send(){var h=Math.ceil(Math.max.apply(null,[].map.call(document.body.children,function(e){return e.tagName==="STYLE"||e.tagName==="SCRIPT"?0:e.getBoundingClientRect().bottom+window.scrollY}).concat([0])));if(h>=40)parent.postMessage({thumb:${JSON.stringify(id)},h:h},"*")}addEventListener("load",send);addEventListener("resize",send);setTimeout(send,300);setTimeout(send,1200);setTimeout(send,3000)})()</script></body>`) : doc;
  const boxH = fit && full ? Math.round(full * s) : height;
  return (<div ref={box} style={{ position: "relative", overflow: "hidden", height: boxH, border: "1px solid var(--line)", borderRadius: 10, background: "#fff" }}>
    <iframe title={title} sandbox="allow-scripts" srcDoc={src} tabIndex={-1} loading="lazy" style={{ position: "absolute", top: 0, left: 0, width: 1280, height: fit && full ? full : h / s, border: 0, transform: `scale(${s})`, transformOrigin: "top left", pointerEvents: "none" }} />
  </div>);
}
