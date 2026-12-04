import type { DraftFile } from "@/db/schema";
import { askAI } from "./ai";
import { MASTER_SYSTEM } from "./masterprompt";
import { checkFiles, parseFiles, serialize } from "./aisite";
import { probeSite, type Check } from "./sitecheck";
import { ANTI_SLOP, TESTING } from "./prompts";

/* The fix loop: the checks (sitecheck + designcheck) say what is wrong; this sends only those findings and the files they concern back to the AI, takes the
   corrected files, and keeps them only when the check really got better. Up to four rounds (the first two close measured gaps and motion problems; later ones only continue while the checks keep improving), and when a pass as a whole does not help, its files are tried one by one so a good file is not lost with a bad one. It never makes a site worse. */

import { preserved } from "./finalverify";
import { addKitModules, kitNeeds } from "./motionkit";

/** The kit modules the pages now drive through their attributes are shipped too: a fix that adds data-preloader, data-from or data-carousel brings its module along, or the attribute would do nothing (and the check would still see nothing). */
const withKit = (fs: DraftFile[]): DraftFile[] => { const html = fs.filter((f) => !f.b64 && /\.html?$/i.test(f.path)).map((f) => f.content).join("\n"); const need = kitNeeds(html); return need.length && fs.some((f) => f.path === "js/kit.js") ? addKitModules(fs, need) : fs; };

type Brief = NonNullable<Parameters<typeof probeSite>[1]> & { name?: string };
const FIXABLE = /^(slop-.+|section-.+|alive|reveal|parallax|hover|reduced|mq|fixed|carousel|alt|h1|desc|slop|contrast|counter-format|stray-tint|h1-long|brand|brackets|compare-.+|motion-.+)$/;
const MAX_CHARS = 140_000;
const score = (cs: Check[]) => cs.reduce((n, c) => n + (c.status === "fail" ? 3 : c.status === "warn" ? 1 : 0), 0);
// a check can stay "fail" while a pass fixes most of what it flags: count the issues named in the details too, and never accept a pass that makes any single check worse
const rank = (c: Check) => (c.status === "fail" ? 2 : c.status === "warn" ? 1 : 0);
const issues = (cs: Check[]) => cs.reduce((n, c) => n + (c.status === "ok" ? 0 : ((c.detail.match(/\d+/g) ?? []).slice(0, 1).reduce((a, d) => a + Math.min(+d, 50), 0) || 1)), 0);
const better = (a: Check[], b: Check[], gap: boolean) => { // is b (after) acceptable and better than a (before)?
  const worse = b.some((c) => rank(c) > rank(a.find((x) => x.id === c.id) ?? { ...c, status: "ok" as const }));
  if (worse && !gap) return false;
  if (gap) return score(b) <= score(a);   // the first round closes measured gaps: a pass that keeps the checks level is kept
  if (score(b) !== score(a)) return score(b) < score(a);
  return issues(b) < issues(a);
};
// libraries are never sent to the AI or changed by it: downloaded vendor files, the motion kit and the editor's animation runtime
const isVendor = (p: string) => /^(js|css)\/vendor\/|^(js\/kit\.js|css\/kit\.css|css\/cms-motion\.css|js\/cms-motion\.js)$/.test(p);

export async function fixLoop(files: DraftFile[], brief: Brief, o: { rounds?: number; system?: string; extra?: Check[]; onStep?: (s: string) => void; keep?: RegExp; /** extra checks run on every candidate (the browser motion test): they join the findings and the acceptance */ probeMore?: (f: DraftFile[]) => Promise<Check[]> } = {}): Promise<{ files: DraftFile[]; notes: string[] }> {
  // `keep`: checks that must not be "fixed" here, because the design asked for what they flag (the reference's own gradient and glow are not AI slop)
  const probe = async (f: DraftFile[]) => [...probeSite(f, brief), ...(o.probeMore ? await o.probeMore(f).catch(() => [] as Check[]) : [])].map((c) => (o.keep?.test(c.id) ? { ...c, status: "ok" as const } : c));
  const notes: string[] = []; let cur = files; let checks = await probe(cur); const sentBefore = new Set<string>();
  for (let round = 1; round <= (o.rounds ?? 4); round++) {
    const bad = [...checks.filter((c) => c.status !== "ok" && FIXABLE.test(c.id)), ...(round === 1 ? o.extra ?? [] : [])];   // measured differences from the reference join the checks' problems in the first round
    const gapRound = round === 1 && (o.extra?.length ?? 0) > 0;
    if (!bad.length) break;
    o.onStep?.(`Fixing ${bad.length} thing(s) the checks found (round ${round})`);
    // the style sheet and script always; pages only while the total stays small enough to send
    const text = cur.filter((f) => !f.b64 && !isVendor(f.path));
    const send = text.filter((f) => /\.(css|js)$/i.test(f.path)); let size = send.reduce((n, f) => n + f.content.length, 0);
    // pages not sent in an earlier round go first, then the smaller ones, so every page gets a turn and none is silently left out
    const pages = text.filter((f) => /\.html?$/i.test(f.path)).sort((a, b) => (+sentBefore.has(a.path) - +sentBefore.has(b.path)) || a.content.length - b.content.length);
    const left: string[] = [];
    for (const f of pages) { if (size + f.content.length > MAX_CHARS) { left.push(f.path); continue; } send.push(f); sentBefore.add(f.path); size += f.content.length; }
    if (left.length) notes.push(`Fix pass ${round} could not send these pages (too long together): ${left.join(", ")}; they get priority in the next round.`);
    const user = `The site below was checked. These problems were found:\n${bad.map((c) => `- [${c.id}] ${c.label}: ${c.detail}`).join("\n")}\n\nFix exactly these problems and nothing else.${bad.some((c) => c.id.startsWith("compare-")) ? " Problems whose id starts with compare- are measured differences from the reference: close them only with content the client supplied and with the motion kit's modules (for example data-stagger on lists, grids and content blocks, and the art, typing, flow, spark and dots blocks); never invent a fact to fill a section as if it were real; if the client has nothing for a section, build it anyway with clearly marked sample content (data-sample and a <span class=\"sample-tag\">Sample</span>), never leave a reference section out." : ""} Keep every working feature, the content, the menu, the links, the brand colour and the layout of anything that is not named above. For the AI-look problems, change the design (solid colours, no glows, varied section layouts, plain icons); do not just rename classes. Return ONLY the files you changed, complete, in the same === FILE: path === format.\n\n${TESTING}\n\n${ANTI_SLOP}\n\n${serialize(send.map((f) => ({ path: f.path, content: f.content })))}`;
    let got: { path: string; content: string }[];
    try { got = parseFiles((await askAI({ system: o.system ?? MASTER_SYSTEM, messages: [{ role: "user", content: user }], maxTokens: 30000, timeoutMs: 240_000 })).text); }
    catch (e) { notes.push(`The fix pass could not run: ${e instanceof Error ? e.message : "AI error"}`); break; }
    const changed = got.filter((g) => send.some((f) => f.path === g.path) && g.content.trim() && g.content !== send.find((f) => f.path === g.path)!.content);
    if (!changed.length) break;
    const tryFiles = async (set: typeof changed) => {
      const cand = withKit(cur.map((f) => set.find((g) => g.path === f.path) ? { ...f, content: set.find((g) => g.path === f.path)!.content } : f));
      const ok = checkFiles(cand.filter((f) => !f.b64 && !isVendor(f.path)).map((f) => ({ path: f.path, content: f.content })));
      return { cand, cs: ok.ok ? await probe(cand) : null };
    };
    let usedChanged = changed;
    const tried = await tryFiles(changed); let nextChecks = tried.cs; let nextFiles = tried.cand;
    if ((!nextChecks || !better(checks, nextChecks, gapRound)) && changed.length > 1 && changed.length <= 4) {
      // the pass as a whole did not help: keep the files that help on their own, one at a time (a good stylesheet is not thrown away with a bad page)
      let kept: typeof changed = []; let base = cur; let baseChecks = checks;
      for (const c of changed) { const set = [...kept, c]; const t = await tryFiles(set); if (t.cs && better(baseChecks, t.cs, false)) { kept = set; base = t.cand; baseChecks = t.cs; } }
      if (kept.length) { nextFiles = base; nextChecks = baseChecks; usedChanged = kept; notes.push(`Fix pass ${round}: the pass as a whole was not better, so only ${kept.map((k) => k.path).join(", ")} was kept.`); }
    }
    if (!nextChecks || !better(checks, nextChecks, gapRound)) { notes.push(`Fix pass ${round} did not improve the checks, so it was not used (before: ${score(checks)} points / ${issues(checks)} issues, after: ${nextChecks ? `${score(nextChecks)} / ${issues(nextChecks)}` : "the files did not pass the syntax check"}).`); break; }
    const lost = preserved(cur, nextFiles, brief);
    if (lost.length) { notes.push(`Fix pass ${round} was not used because it ${lost.join(", ")}.`); break; }
    notes.push(`Fix pass ${round}: checks went from ${score(checks)} to ${score(nextChecks)} problem points (${usedChanged.map((c) => c.path).join(", ")}).`);
    cur = nextFiles; checks = nextChecks;
  }
  cur = withKit(cur);
  return { files: cur, notes };
}
