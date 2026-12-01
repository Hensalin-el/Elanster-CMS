/* Reads the skills behind GitHub links and prints what was found. Usage: npx tsx bench/skillcheck.ts <link> [link...] */
import { loadSkills } from "../src/lib/skillsource";
(async () => { const r = await loadSkills(process.argv.slice(2).join("\n")); console.log(r.notes.join("\n")); for (const s of r.skills) console.log(`- ${s.name} | ${s.source}/${s.path} | ${s.text.length} chars\n  ${s.text.slice(0, 220).replace(/\n/g, " ")}`); })();
