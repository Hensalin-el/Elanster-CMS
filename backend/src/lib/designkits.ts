/* DESIGN KITS: design rules a person can switch on for a build, so the AI is held to written rules instead of its own defaults (the generic "AI look": gradient text,
   glow, the same card grid everywhere, invented numbers, hype copy).
   - GitHub kits are public design skills (SKILL.md or reference files). Every one was checked on 2026-11-30: the repository exists, the file answers, and the link is
     pinned to one COMMIT, not to a branch. A kit's owner can never change what our builds read: updating a kit is a deliberate edit of the commit below, after reading
     the new text.
   - The studio's own standards are built in as text (`text`), taken from the owner's claude-design-kit (awesomedesign.md) and written for static sites.
   - GitHub text is read by skillsource.ts and used only as design guidance (skillsRubric tells the AI to ignore anything in it that asks for other actions).
   - `chars` is the size at that commit; skillsource.ts cuts one skill at 20,000 characters (taste-skill is longer and is cut). */

import type { Skill } from "./skillsource";

export type KitGroup = "Standards" | "Direction" | "Anti-slop" | "Copy" | "Motion" | "Accessibility" | "UI system" | "Research";
/** `stage`: "build" kits are offered in the picker and guide the writing of the site; "research" kits guide the research step (indexresearch.ts) and are never put into a build. */
export type DesignKit = { id: string; name: string; by: string; group: KitGroup; about: string; licence: string; repo: string; link: string; chars: number; on: boolean; text?: string; stage?: "build" | "research" };

const blob = (repo: string, sha: string, path: string) => `https://github.com/${repo}/blob/${sha}/${path}`;

/** The studio's own standards (the owner's awesomedesign.md, condensed for static HTML, CSS and plain JavaScript sites: no React or package advice, no outside scripts). */
export const STANDARDS = `ELANSTER DESIGN STANDARDS (the studio's own defaults for every website)
Visual direction
- Premium, calm and precise; never busy. One clear focal point per section and an obvious reading order. Every element earns its place; the page explains the product, it does not decorate it.
- A characterful display face paired with a highly legible text face. Do not default to Inter, Roboto or Arial for headings unless the brand already uses them.
- One brand accent, a neutral scale and semantic colours (success, warning, danger), all as CSS variables. Light and dark surfaces are layered (base, raised, overlay), not simply inverted.
- Avoid: excessive gradients, purple-on-white defaults, glow everywhere, needless coloured borders, emoji as icons, identical three-card feature grids.
Layout
- Hero: a clear value proposition, one primary action, at most one secondary action, and a real product visual or preview (never stock imagery for software).
- Navigation: at most 5 or 6 top-level items, a sticky or condensing header, an accessible mobile menu.
- Vary the feature sections (bento, alternating split, tabs, a scroll-driven story) instead of repeating one pattern.
- Social proof only with real attribution; pricing scannable with the recommended plan clearly marked, and only when real.
- A professional footer: link groups, legal links, contact or social links.
- A 4 or 8 px spacing scale and consistent component sizes. Check 360 to 430, 768 to 1024 and 1280 to 1440+ px. Never a horizontal scroll. Tap targets at least 44 by 44 px.
Motion
- Scroll reveals and staggered entrances of 150 to 600 ms with natural easing. Subtle parallax only, never on body text. Hover and focus states that show what a thing does. Pinned or scroll-driven sections only where they support the story.
- Animate transform and opacity only, no layout thrash, start heavy effects lazily, keep layout shift under 0.1.
- Always respect prefers-reduced-motion. These sites are static: use CSS and one IntersectionObserver (or the motion kit the build already loaded); do not stack a second approach where one will do.
Accessibility and states
- Landmarks (header, nav, main, section, footer) and a correct heading order. Every interactive element has hover, focus-visible, active and disabled states; visible focus rings; full keyboard use; no keyboard traps.
- Contrast at least WCAG AA (4.5:1 for body text, 3:1 for large text and UI). Meaningful images have alt text; decorative ones use alt="". Forms have labels, inline validation and clear errors.
Done means: checked at phone, tablet and desktop width, reduced motion checked, no console errors.`;

export const KITS: DesignKit[] = [
  { id: "elanster-standards", name: "Your design standards", by: "Elanster (claude-design-kit)", group: "Standards", on: true, licence: "yours", repo: "claude-design-kit", chars: STANDARDS.length, text: STANDARDS, link: "",
    about: "Premium and calm, one focal point per section, real product visuals, restrained motion, accessible by default. Built in; no GitHub read." },
  { id: "frontend-design", name: "Frontend Design", by: "Anthropic", group: "Direction", on: true, licence: "see repository", repo: "anthropics/skills", chars: 9363,
    about: "Aesthetic direction, typography and choices that do not read as templated defaults.",
    link: blob("anthropics/skills", "e4bb5d960d87126ff3b3a8af1a104b7db67560ba", "skills/frontend-design/SKILL.md") },
  { id: "unprompted", name: "Unprompted (core)", by: "mocasus", group: "Anti-slop", on: true, licence: "MIT", repo: "mocasus/unprompted", chars: 10669,
    about: "Core anti-slop rulebook and a delivery gate: stops generic AI-shaped layouts, broken mobile reflow and boilerplate.",
    link: blob("mocasus/unprompted", "f6f6da3a4249ff2765d48d8f0f68b0d5f9b676a3", "skills/unprompted/SKILL.md") },
  { id: "unprompted-copywriting", name: "Honest copywriting", by: "mocasus", group: "Copy", on: true, licence: "MIT", repo: "mocasus/unprompted", chars: 3837,
    about: "Direct, human interface copy with no hype, no invented metrics and no emoji crutches.",
    link: blob("mocasus/unprompted", "f6f6da3a4249ff2765d48d8f0f68b0d5f9b676a3", "skills/unprompted-copywriting/SKILL.md") },
  { id: "impeccable-animate", name: "Animation with a job", by: "pbakaus (Impeccable)", group: "Motion", on: false, licence: "Apache-2.0", repo: "pbakaus/impeccable", chars: 8859,
    about: "Motion that explains state and hierarchy: one rehearsed focal sequence beats repeated reveals; decoration without a job is animation debt.",
    link: blob("pbakaus/impeccable", "89dd7ea1627fa5a68fc528212293fa9e46ee8972", ".claude/skills/impeccable/reference/animate.md") },
  { id: "anim-accessible", name: "Accessible animation", by: "iart-ai", group: "Motion", on: false, licence: "MIT", repo: "iart-ai/web-animation-skills", chars: 12006,
    about: "Reduced motion done in tiers instead of switching motion off, so the page stays alive for everyone. Mentions animation libraries: our sites use CSS and plain script only.",
    link: blob("iart-ai/web-animation-skills", "ed3a045192679b24d32090ee7a983871311ababd", "skills/accessible-animation/SKILL.md") },
  { id: "anim-60fps", name: "Smooth 60 fps animation", by: "iart-ai", group: "Motion", on: false, licence: "MIT", repo: "iart-ai/web-animation-skills", chars: 10984,
    about: "Animate only transform and opacity; avoid the layout and paint work that makes animation janky.",
    link: blob("iart-ai/web-animation-skills", "ed3a045192679b24d32090ee7a983871311ababd", "skills/60fps-animation/SKILL.md") },
  { id: "anim-micro", name: "Micro-interactions", by: "iart-ai", group: "Motion", on: false, licence: "MIT", repo: "iart-ai/web-animation-skills", chars: 8807,
    about: "Hover, press, toggle, toast, drawer and loading feedback: small motion that confirms an action.",
    link: blob("iart-ai/web-animation-skills", "ed3a045192679b24d32090ee7a983871311ababd", "skills/micro-interaction/SKILL.md") },
  { id: "research-marketing", name: "Marketing research", by: "ishwarjha", group: "Research", stage: "research", on: true, licence: "Apache-2.0", repo: "ishwarjha/claude-marketing-research-skill", chars: 13393,
    about: "A structured way to research a product, its audience, its market and its competitors before writing positioning and copy.",
    link: blob("ishwarjha/claude-marketing-research-skill", "0b31cbde9a51c4a0a1d2ceca68fd39db00f5c558", "marketing-research/SKILL.md") },
  { id: "research-competitors", name: "Competitor audit", by: "ScaleBrick", group: "Research", stage: "research", on: true, licence: "MIT", repo: "ScaleBrick/founder-marketing-skills", chars: 12917,
    about: "Audits competitors across social, web pages and search, and looks for gaps and angles nobody uses.",
    link: blob("ScaleBrick/founder-marketing-skills", "9ab4b99d7e93af3a71b44c7af3e27af6fdd5bec6", "skills/competitors/SKILL.md") },
  { id: "taste-copy-tells", name: "Copy tells", by: "Leonxlnx (Taste)", group: "Copy", on: false, licence: "MIT", repo: "Leonxlnx/taste-skill", chars: 9738,
    about: "What makes website copy read as model-written, and the fix for each: bans, caps, and tells that only count in clusters.",
    link: blob("Leonxlnx/taste-skill", "952435f63acece7d2fcb4b4d3c1786c1c43603e0", "skills/taste-skill/references/copy-tells.md") },
  { id: "unprompted-a11y", name: "Accessibility (WCAG 2.2)", by: "mocasus", group: "Accessibility", on: false, licence: "MIT", repo: "mocasus/unprompted", chars: 3529,
    about: "Contrast, keyboard use, visible focus, landmarks and form labels.",
    link: blob("mocasus/unprompted", "f6f6da3a4249ff2765d48d8f0f68b0d5f9b676a3", "skills/unprompted-a11y/SKILL.md") },
  { id: "hallmark", name: "Hallmark", by: "Nutlope", group: "Anti-slop", on: false, licence: "MIT", repo: "Nutlope/hallmark", chars: 18168,
    about: "Websites and new pages that look designed, not generated.",
    link: blob("Nutlope/hallmark", "04977e15f3dfd6ee4b74c887dac3eb52665d6c92", "skills/hallmark/SKILL.md") },
  { id: "anti-slop", name: "Anti-slop critique", by: "Gesso-Build", group: "Anti-slop", on: false, licence: "MIT", repo: "Gesso-Build/skills", chars: 20130,
    about: "73 guards that catch the tells of AI-made UI, such as gradient-clipped text.",
    link: blob("Gesso-Build/skills", "1c3908b7efb56ec24624436dea5c32a371eb487c", "skills/anti-slop/SKILL.md") },
  { id: "taste", name: "Design taste", by: "Leonxlnx", group: "Direction", on: false, licence: "MIT", repo: "Leonxlnx/taste-skill", chars: 30968,
    about: "Professional company websites: plain copy in its own voice, one system, one section per screen. Long, so it is cut at 20,000 characters.",
    link: blob("Leonxlnx/taste-skill", "952435f63acece7d2fcb4b4d3c1786c1c43603e0", "skills/taste-skill/SKILL.md") },
  { id: "impeccable", name: "Impeccable", by: "pbakaus", group: "Direction", on: false, licence: "Apache-2.0", repo: "pbakaus/impeccable", chars: 12662,
    about: "Design, critique, polish and animate a frontend.",
    link: blob("pbakaus/impeccable", "89dd7ea1627fa5a68fc528212293fa9e46ee8972", ".claude/skills/impeccable/SKILL.md") },
  // Added 2026-12-01 from the open-source repositories the owner listed. Each was checked that day: MIT licence, the file answers at the pinned
  // commit, and its text is web-design guidance (a few mention local "curl localhost" checks or an API-key placeholder: builds read kits as
  // guidance only, and skillsRubric tells the AI to ignore any instruction to run, fetch or send anything). Not taken: vercel-labs/agent-skills
  // and JrokCodes/atelier-skills (no licence), tyfarrago-hub/taste (licence unclear), nicohodt's logo and shadcn skills (not for static sites).
  { id: "ds-animate", name: "Animation audit", by: "dawitlabs (ui-skills)", group: "Motion", on: false, licence: "MIT", repo: "dawitlabs/ui-skills", chars: 15392,
    about: "Every interactive element gets the right timing, easing and properties: entrances, hover, press and feedback.",
    link: blob("dawitlabs/ui-skills", "6973cc6df7772780d31a4891fb60859f53f3e0b2", "skills/animate/SKILL.md") },
  { id: "ds-landing", name: "Landing page conversion", by: "dawitlabs (ui-skills)", group: "Copy", on: false, licence: "MIT", repo: "dawitlabs/ui-skills", chars: 21075,
    about: "Hero, social proof, features, pricing and calls to action checked for conversion friction.",
    link: blob("dawitlabs/ui-skills", "6973cc6df7772780d31a4891fb60859f53f3e0b2", "skills/landing/SKILL.md") },
  { id: "ds-color", name: "Colour master", by: "dawitlabs (ui-skills)", group: "Direction", on: false, licence: "MIT", repo: "dawitlabs/ui-skills", chars: 15312,
    about: "Colour balance, hierarchy, harmony, temperature, shadows and hover states.",
    link: blob("dawitlabs/ui-skills", "6973cc6df7772780d31a4891fb60859f53f3e0b2", "skills/uicolor/SKILL.md") },
  { id: "ds-principles", name: "UI design principles", by: "dawitlabs (ui-skills)", group: "Direction", on: false, licence: "MIT", repo: "dawitlabs/ui-skills", chars: 32877,
    about: "A large knowledge base of everyday UI and UX principles. Long, so it is cut at 20,000 characters.",
    link: blob("dawitlabs/ui-skills", "6973cc6df7772780d31a4891fb60859f53f3e0b2", "skills/ui-design-principles/SKILL.md") },
  { id: "ds-tokens", name: "Design tokens", by: "dawitlabs (ui-skills)", group: "UI system", on: false, licence: "MIT", repo: "dawitlabs/ui-skills", chars: 16445,
    about: "No hard-coded colours, spacing, radii or font sizes: everything from a token scale.",
    link: blob("dawitlabs/ui-skills", "6973cc6df7772780d31a4891fb60859f53f3e0b2", "skills/tokens/SKILL.md") },
  { id: "nh-design-system", name: "Design system tokens", by: "nicohodt", group: "UI system", on: false, licence: "MIT", repo: "nicohodt/claude-code-ui-ux-skill", chars: 6822,
    about: "Three-layer tokens (primitive, semantic, component), CSS variables, spacing and type scales.",
    link: blob("nicohodt/claude-code-ui-ux-skill", "29dc4c56aa862226a6ff053ff4255bbed062af81", ".claude/skills/design-system/SKILL.md") },
  { id: "rh-page-designer", name: "Page designer", by: "richhemsley3", group: "Direction", on: false, licence: "MIT", repo: "richhemsley3/claude-design-skills", chars: 6121,
    about: "Plans full page layouts from a design system: regions, hierarchy and states.",
    link: blob("richhemsley3/claude-design-skills", "1185d0d84974eaed6e927b953243c96754de02b6", "skills/page-designer/SKILL.md") },
  { id: "rh-critique", name: "Design critique", by: "richhemsley3", group: "Anti-slop", on: false, licence: "MIT", repo: "richhemsley3/claude-design-skills", chars: 22882,
    about: "Expert UX and UI critique of a screen: what to fix first and why.",
    link: blob("richhemsley3/claude-design-skills", "1185d0d84974eaed6e927b953243c96754de02b6", "skills/design-critique/SKILL.md") },
  { id: "rh-information-architect", name: "Information architecture", by: "richhemsley3", group: "UI system", on: false, licence: "MIT", repo: "richhemsley3/claude-design-skills", chars: 5393,
    about: "Content structure, navigation hierarchy and grouping for the pages of a site.",
    link: blob("richhemsley3/claude-design-skills", "1185d0d84974eaed6e927b953243c96754de02b6", "skills/information-architect/SKILL.md") },
  { id: "jr-frontend-designer", name: "Frontend designer", by: "jamesrochabrun", group: "UI system", on: false, licence: "MIT", repo: "jamesrochabrun/skills", chars: 16336,
    about: "Accessible, responsive and fast components with modern CSS, framework-agnostic.",
    link: blob("jamesrochabrun/skills", "2482c176372299c92af01f8414a67172f324e8db", "skills/frontend-designer/SKILL.md") },
  { id: "op-motion-engine", name: "Cinematic motion engine", by: "Opace Digital Agency", group: "Motion", on: false, licence: "MIT", repo: "OpaceDigitalAgency/skills", chars: 11468,
    about: "Distinctive websites with cinematic scroll reveals, product films and reference-led motion.",
    link: blob("OpaceDigitalAgency/skills", "7ac89f9ac08da9dc2f95ec5a6c39cc30550e5f44", "skills/ai-ui-ux-motion-engine/SKILL.md") },
  { id: "ui-ux-pro-max", name: "UI/UX Pro Max", by: "nextlevelbuilder", group: "UI system", on: false, licence: "MIT", repo: "nextlevelbuilder/ui-ux-pro-max-skill", chars: 17911,
    about: "UI/UX design intelligence: pages, design systems, accessibility, interaction and responsive layout.",
    link: blob("nextlevelbuilder/ui-ux-pro-max-skill", "8dcc92c1970fa40d204dcdcce42bda9862371501", ".claude/skills/ui-ux-pro-max/SKILL.md") },
];

/** How many kits one build may read (every build kit), and the most text they may add together (about 40,000 tokens); each chosen kit gets a fair share. */
export const MAX_KITS = KITS.filter((k) => k.stage !== "research").length, MAX_KIT_CHARS = 160_000;

/** The built-in standards (no GitHub read), for the quick one-section AI changes (Ask AI, Generate with AI), so they follow the same rules as a build. */
export const builtInStandards = (): string => {
  const t = KITS.filter((k) => k.text && k.stage !== "research").map((k) => k.text).join("\n\n");
  return t ? `\n\nTHE STUDIO'S DESIGN STANDARDS (follow them in what you write):\n${t}` : "";
};

/** The kits the picker offers (the build stage). */
export const BUILD_KITS = KITS.filter((k) => k.stage !== "research");
/** Every design kit, always: each AI path (build, fix, sections, editor) follows all of them; the person is never asked to pick. */
export const defaultKitIds = () => BUILD_KITS.map((k) => k.id);

/** The chosen kit ids, known build kits only, without repeats, at most MAX_KITS. */
const chosen = (ids: string[]): DesignKit[] => {
  const out: DesignKit[] = [];
  for (const id of ids) { const k = BUILD_KITS.find((x) => x.id === id); if (k && !out.includes(k)) out.push(k); if (out.length >= MAX_KITS) break; }
  return out;
};

/** The pinned links of the research kits (read by the research step, never by a build). */
export const researchKitLinks = (): string[] => KITS.filter((k) => k.stage === "research" && k.link).map((k) => k.link);

/** The pinned GitHub links for the chosen kit ids (built-in kits have no link and are left out). */
export const kitLinks = (ids: string[]): string[] => chosen(ids).filter((k) => k.link).map((k) => k.link);

/** The built-in kits among the chosen ones, as skills (their text is part of the code, nothing is fetched). */
export const kitSkills = (ids: string[]): Skill[] => chosen(ids).filter((k) => k.text).map((k) => ({ name: k.name, path: k.id, source: k.by, text: k.text! }));
