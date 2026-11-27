"use client";
import { useEffect, useRef, useState } from "react";
import { prevUrl } from "@/lib/gallery";

/** A live thumbnail of a template. The page is only loaded while the card is near the screen (so 2,000 templates never load at once),
    it is scaled to fit the card. The preview is served from the CMS's own address, so it runs sandboxed (its own scripts, no access to the signed-in admin);
    that also means the card cannot scroll it on hover any more. */
export function Thumb({ slug, name, children }: { slug: string; name: string; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false); const [ready, setReady] = useState(false); const [scale, setScale] = useState(.25);
  useEffect(() => {
    const el = box.current!; const io = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); if (!e.isIntersecting) setReady(false); }, { rootMargin: "400px" });
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1280)); io.observe(el); ro.observe(el); setScale(el.clientWidth / 1280);
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);
  return (<div ref={box} className="mk-thumb">
    {!ready && <div className="ph" />}
    {near && <iframe className={ready ? "on" : ""} src={prevUrl(slug)} title={`${name} preview`} sandbox="allow-scripts" tabIndex={-1} aria-hidden onLoad={() => setReady(true)} style={{ transform: `scale(${scale})` }} />}
    {children}
  </div>);
}
