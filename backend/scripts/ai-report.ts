/* Sums up the AI call log (logs/ai-calls.jsonl, written when AI_LOG=1): per part of the CMS, how many calls, how long, how many tokens,
   failures and cut-off answers; then the slowest calls and every error. Run: npm run ai:report   (add "--since 14:30" for one test run) */
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Row = { at: string; provider: string; model: string; caller: string; stage?: string; ms: number; ok: boolean; truncated?: boolean; error?: string; usage?: { input: number; output: number; cached: number; cacheWrite?: number }; maxTokens: number; promptChars: number };
const file = join(process.cwd(), "logs", "ai-calls.jsonl");
let rows: Row[] = [];
try { rows = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { console.log("No log yet: set AI_LOG=1 in .env.local, restart the backend and use the AI."); process.exit(0); }
const i = process.argv.indexOf("--since");
if (i > 0) { const [h, m] = process.argv[i + 1].split(":").map(Number); const d = new Date(); d.setHours(h, m || 0, 0, 0); rows = rows.filter((r) => new Date(r.at) >= d); }
if (!rows.length) { console.log("No calls in that time."); process.exit(0); }

const s = (ms: number) => (ms / 1000).toFixed(1) + "s";
const where = (r: Row) => r.caller.replace(/:\d+$/, "");
const groups = new Map<string, Row[]>();
for (const r of rows) groups.set(where(r), [...(groups.get(where(r)) ?? []), r]);
const tin = rows.reduce((n, r) => n + (r.usage?.input ?? 0), 0), tout = rows.reduce((n, r) => n + (r.usage?.output ?? 0), 0);
const tc = rows.reduce((n, r) => n + (r.usage?.cached ?? 0), 0);
console.log(`${rows.length} AI calls, ${rows.filter((r) => !r.ok).length} failed, ${rows.filter((r) => r.truncated).length} cut off; total ${s(rows.reduce((n, r) => n + r.ms, 0))}; tokens in ${tin} (${tin ? Math.round((tc / tin) * 100) : 0}% read from the cache), out ${tout}`);
console.log(`Models: ${[...new Set(rows.map((r) => `${r.provider}/${r.model}`))].join(", ")}\n`);
console.log("Part of the CMS".padEnd(46) + "calls  fail  cut  avg     max     tokens in/out   cached");
for (const [k, g] of [...groups].sort((a, b) => b[1].reduce((n, r) => n + r.ms, 0) - a[1].reduce((n, r) => n + r.ms, 0)))
  console.log(k.slice(0, 45).padEnd(46) + String(g.length).padEnd(7) + String(g.filter((r) => !r.ok).length).padEnd(6) + String(g.filter((r) => r.truncated).length).padEnd(5)
    + s(g.reduce((n, r) => n + r.ms, 0) / g.length).padEnd(8) + s(Math.max(...g.map((r) => r.ms))).padEnd(8) + `${g.reduce((n, r) => n + (r.usage?.input ?? 0), 0)}/${g.reduce((n, r) => n + (r.usage?.output ?? 0), 0)}`.padEnd(16) + `${Math.round((g.reduce((n, r) => n + (r.usage?.cached ?? 0), 0) / Math.max(1, g.reduce((n, r) => n + (r.usage?.input ?? 0), 0))) * 100)}%`);
console.log("\nSlowest calls:");
for (const r of [...rows].sort((a, b) => b.ms - a.ms).slice(0, 5)) console.log(`  ${s(r.ms).padEnd(7)} ${r.caller}${r.stage ? ` (${r.stage})` : ""} ${r.model}`);
const errs = rows.filter((r) => r.error || r.truncated);
if (errs.length) { console.log("\nErrors and cut-off answers:"); for (const r of errs) console.log(`  ${r.at.slice(11, 19)} ${r.caller}: ${r.error ?? `cut off at ${r.usage?.output ?? "?"} of ${r.maxTokens} tokens`}`); }
