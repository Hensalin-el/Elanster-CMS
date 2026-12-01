import type { DraftFile } from "@/db/schema";
import { askAI } from "./ai";
import { MASTER_SYSTEM } from "./masterprompt";
import { checkFiles, parseFiles, serialize } from "./aisite";
import { probeSite, type Check } from "./sitecheck";
import { ANTI_SLOP, TESTING } from "./prompts";

/* The fix loop: the checks (sitecheck + designcheck) say what is wrong; this sends only those findings and the files they concern back to the AI, takes the
   corrected files, and keeps them only when the check really got better. At most two rounds, so it never runs away and never makes a site worse. */

import { preserved } from "./finalverify";
import { addKitModules } from "./motionkit";

type Brief = NonNullable<Parameters<typeof probeSite>[1]> & { name?: string };
const FIXABLE = /^(slop-.+|section-.+|alive|reveal|parallax|hover|reduced|mq|fixed|carousel|alt|h1|desc|slop|contrast|brand|brackets|compare-.+)$/;
const MAX_CHARS = 140_000;
const score = (cs: Check[]) => cs.reduce((n, c) => n + (c.status === "fail" ? 3 : c.status === "warn" ? 1 : 0), 0);
// libraries are never sent to the AI or changed by it: downloaded vendor files, the motion kit and the editor's animation runtime
const isVendor = (p: string) => /^(js|css)\/vendor\/|^(js\/kit\.js|css\/kit\.css|css\/cms-motion\.css|js\/cms-motion\.js)$/.test(p);

export async function fixLoop(files: DraftFile[], brief: Brief, o: { rounds?: number; system?: string; extra?: Check[]; onStep?: (s: string) => void; keep?: RegExp } = {}): Promise<{ files: DraftFile[]; notes: string[] }> {
  // `keep`: checks that must not be "fixed" here, because the design asked for what they flag (the reference's own gradient and glow are not AI slop)
  const probe = (f: DraftFile[]) => probeSite(f, brief).map((c) => (o.keep?.test(c.id) ? { ...c, status: "ok" as const } : c));
  const notes: string[] = []; let cur = files; let checks = probe(cur);
  for (let round = 1; round <= (o.rounds ?? 2); round++) {
    const bad = [...checks.filter((c) => c.status !== "ok" && FIXABLE.test(c.id)), ...(round === 1 ? o.extra ?? [] : [])];   // measured differences from the reference join the checks' problems in the first round
    const gapRound = round === 1 && (o.extra?.length ?? 0) > 0;
    if (!bad.length) break;
    o.onStep?.(`Fixing ${bad.length} thing(s) the checks found (round ${round})`);
    // the style sheet and script always; pages only while the total stays small enough to send
    const text = cur.filter((f) => !f.b64 && !isVendor(f.path));
    const send = text.filter((f) => /\.(css|js)$/i.test(f.path)); let size = send.reduce((n, f) => n + f.content.length, 0);
    for (const f of text.filter((f) => /\.html?$/i.test(f.path))) { if (size + f.content.length > MAX_CHARS) continue; send.push(f); size += f.content.length; }
    const user = `The site below was checked. These problems were found:\n${bad.map((c) => `- [${c.id}] ${c.label}: ${c.detail}`).join("\n")}\n\nFix exactly these problems and nothing else.${bad.some((c) => c.id.startsWith("compare-")) ? " Problems whose id starts with compare- are measured differences from the reference: close them only with content the client supplied and with the motion kit's modules (for example data-stagger on lists, grids and content blocks, and the art, typing, flow, spark and dots blocks); never invent a fact to fill a section; if the client has nothing for a section, leave it out." : ""} Keep every working feature, the content, the menu, the links, the brand colour and the layout of anything that is not named above. For the AI-look problems, change the design (solid colours, no glows, varied section layouts, plain icons); do not just rename classes. Return ONLY the files you changed, complete, in the same === FILE: path === format.\n\n${TESTING}\n\n${ANTI_SLOP}\n\n${serialize(send.map((f) => ({ path: f.path, content: f.content })))}`;
    let got: { path: string; content: string }[];
    try { got = parseFiles((await askAI({ system: o.system ?? MASTER_SYSTEM, messages: [{ role: "user", content: user }], maxTokens: 30000, timeoutMs: 240_000 })).text); }
    catch (e) { notes.push(`The fix pass could not run: ${e instanceof Error ? e.message : "AI error"}`); break; }
    const changed = got.filter((g) => send.some((f) => f.path === g.path) && g.content.trim() && g.content !== send.find((f) => f.path === g.path)!.content);
    if (!changed.length) break;
    const next = cur.map((f) => changed.find((g) => g.path === f.path) ? { ...f, content: changed.find((g) => g.path === f.path)!.content } : f);
    const ok = checkFiles(next.filter((f) => !f.b64 && !isVendor(f.path)).map((f) => ({ path: f.path, content: f.content })));
    const nextChecks = ok.ok ? probe(next) : null;
    if (!nextChecks || (gapRound ? score(nextChecks) > score(checks) : score(nextChecks) >= score(checks))) { notes.push(`Fix pass ${round} did not improve the checks, so it was not used.`); break; }
    const lost = preserved(cur, next, brief);
    if (lost.length) { notes.push(`Fix pass ${round} was not used because it ${lost.join(", ")}.`); break; }
    notes.push(`Fix pass ${round}: checks went from ${score(checks)} to ${score(nextChecks)} problem points (${changed.map((c) => c.path).join(", ")}).`);
    cur = next; checks = nextChecks;
  }
  // a fix that turned a row into a carousel brings the motion kit's carousel along (the site's other kit modules stay)
  if (cur.some((f) => !f.b64 && /\.html?$/i.test(f.path) && /data-carousel/.test(f.content))) cur = addKitModules(cur, ["carousel"]);
  return { files: cur, notes };
}
