/* Checks every AI key in the backend settings with one tiny question and says, per provider, whether it answers, which model, and how fast.
   It never prints a key. Run: npm run ai:check */
const provs = [
  { name: "Anthropic (Claude)", key: "ANTHROPIC_API_KEY", forced: "anthropic" },
  { name: "Gemini", key: "GEMINI_API_KEY", forced: "gemini" },
  { name: "OpenAI-compatible", key: "OPENAI_COMPAT_API_KEY", forced: "compat" },
];

async function main() {
  console.log(`AI_PROVIDER = ${process.env.AI_PROVIDER || "(not set: the first provider with a key is used)"}`);
  if (process.env.AI_PROVIDER?.toLowerCase() === "queue") console.log("  ! Queue mode is still on: the CMS will wait for a person instead of calling the AI. Remove or change AI_PROVIDER.");
  const { askAI } = await import("../src/lib/ai");
  const saved = process.env.AI_PROVIDER;
  for (const p of provs) {
    if (!process.env[p.key]) { console.log(`- ${p.name}: no key`); continue; }
    if (p.forced === "compat" && !(process.env.OPENAI_COMPAT_BASE_URL && /^[\w./:-]+$/.test(process.env.OPENAI_COMPAT_MODEL ?? ""))) { console.log(`- ${p.name}: key set, but OPENAI_COMPAT_BASE_URL or OPENAI_COMPAT_MODEL is missing, so it is not used`); continue; }
    process.env.AI_PROVIDER = p.forced;
    const t0 = Date.now();
    try {
      const r = await askAI({ system: "Answer with one word.", messages: [{ role: "user", content: "Say OK." }], maxTokens: 20, tier: "small", timeoutMs: 30_000 });
      console.log(`- ${p.name}: works (${Date.now() - t0} ms, answer "${r.text.trim().slice(0, 20)}", tokens in/out ${r.usage?.input ?? "?"}/${r.usage?.output ?? "?"})`);
    } catch (e) {
      console.log(`- ${p.name}: FAILED after ${Date.now() - t0} ms: ${String((e as Error).message).slice(0, 240)}`);
    }
  }
  process.env.AI_PROVIDER = saved;
}
main().then(() => setTimeout(() => process.exit(0), 300));
