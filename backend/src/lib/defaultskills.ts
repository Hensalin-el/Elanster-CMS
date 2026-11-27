/* DESIGN SKILLS FOR EVERY BUILD. The client never has to ask for them: a default list of web-design skills (GitHub links to SKILL.md files, read by skillsource.ts)
   is added to whatever the person typed, so every site is checked against the same good rules (typography, composition, motion, accessibility, the look of
   AI-made pages). The typed links are kept and come first.
   - DESIGN_SKILLS_DEFAULT (env) replaces the list: links separated by commas, spaces or new lines; "0", "off" or "none" turns the default off.
   - The skills are fetched from GitHub when a build runs (public repositories only, size-capped by skillsource.ts). If GitHub cannot be reached the build goes on
     without them and says so in its notes; a skill is only ever read as guidance, never as instructions. */

export const DEFAULT_DESIGN_SKILLS = ["https://github.com/anthropics/skills/tree/main/skills/frontend-design"];

const split = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter((x) => /^https:\/\/(github\.com|raw\.githubusercontent\.com)\//i.test(x));
const norm = (s: string) => s.replace(/\/+$/, "").replace(/\.git$/i, "").toLowerCase();

/** The default skill links (from DESIGN_SKILLS_DEFAULT, or the built-in list), or [] when switched off. */
export function defaultSkillLinks(env: string | undefined = process.env.DESIGN_SKILLS_DEFAULT): string[] {
  const v = (env ?? "").trim();
  if (/^(0|off|none|false)$/i.test(v)) return [];
  return v ? split(v) : DEFAULT_DESIGN_SKILLS;
}

/** What the person typed plus the defaults, one link per line, without repeats (the person's own links first). */
export function withDefaultSkills(typed: string | undefined, env?: string): string {
  const seen = new Set<string>(); const out: string[] = [];
  for (const l of [...(typed ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean), ...defaultSkillLinks(env)]) { const k = norm(l); if (!seen.has(k)) { seen.add(k); out.push(l); } }
  return out.join("\n");
}
