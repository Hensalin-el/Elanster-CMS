/* READY ICONS. An AI drawing icons from scratch made them rough (a croissant that looked like an umbrella). This is one matching set of
   line icons, all drawn on the same 48 x 48 grid with the same stroke, that every builder copies instead of drawing its own. They take
   the text colour (currentColor), so they follow any site's palette; one accent part per icon can be filled with the site's accent. */

export const ICONS: Record<string, string> = {
  cup: '<path d="M9 18h24v10a10 10 0 0 1-10 10h-4A10 10 0 0 1 9 28z"/><path d="M33 21h3a5 5 0 0 1 0 10h-3"/><path d="M17 6c-2 3 2 5 0 8M24 6c-2 3 2 5 0 8"/>',
  croissant: '<g transform="rotate(-18 24 26)"><path d="M6 36C6 20 15 10 24 10s18 10 18 26c-4-5-10-8-18-8S10 31 6 36z"/><path d="M15 15c3 5 4 10 4 14M24 10v18M33 15c-3 5-4 10-4 14"/><path d="M6 36c-1 2 0 4 2 4M42 36c1 2 0 4-2 4"/></g>',
  bread: '<path d="M6 30c0-9 8-14 18-14s18 5 18 14v6H6z"/><path d="M16 22l3 6M24 20l3 6M32 22l3 6"/>',
  cake: '<path d="M8 38V24h32v14z"/><path d="M8 30c4 3 8 3 12 0s8-3 12 0 6 2 8 0"/><path d="M24 24v-8M24 9c-2 2-2 4 0 5 2-1 2-3 0-5z"/>',
  bag: '<path d="M10 16h28l-3 26H13z"/><path d="M18 16v-3a6 6 0 0 1 12 0v3"/><path d="M24 34s-6-3.5-6-7.5a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z"/>',
  dining: '<path d="M14 6v12a4 4 0 0 0 4 4v20M18 6v12M22 6v12a4 4 0 0 1-4 4"/><path d="M34 42V6c-4 3-6 9-6 15h6"/>',
  clock: '<circle cx="24" cy="24" r="17"/><path d="M24 14v10l7 5"/>',
  pin: '<path d="M24 43s-13-12-13-22a13 13 0 0 1 26 0c0 10-13 22-13 22z"/><circle cx="24" cy="21" r="4.5"/>',
  phone: '<path d="M14 6h7l3 9-5 3a24 24 0 0 0 11 11l3-5 9 3v7a4 4 0 0 1-4 4C21 38 10 27 10 10a4 4 0 0 1 4-4z"/>',
  mail: '<rect x="6" y="11" width="36" height="26" rx="4"/><path d="M7 13l17 13 17-13"/>',
  calendar: '<rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 19h34M16 6v8M32 6v8M15 27h4M23 27h4M31 27h4M15 33h4M23 33h4"/>',
  people: '<circle cx="17" cy="17" r="6"/><path d="M6 40c0-7 5-12 11-12s11 5 11 12"/><circle cx="33" cy="19" r="5"/><path d="M30 29c6 0 12 4 12 11"/>',
  music: '<path d="M18 36V10l20-4v26"/><circle cx="13" cy="36" r="5"/><circle cx="33" cy="32" r="5"/>',
  leaf: '<path d="M10 38C10 20 22 8 40 8c0 18-12 30-30 30z"/><path d="M10 38L28 20"/>',
  heart: '<path d="M24 40S6 29 6 17a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z"/>',
  sparkle: '<path d="M24 4l4 13 13 4-13 4-4 13-4-13-13-4 13-4z"/>',
  check: '<path d="M8 25l10 10 22-22"/>',
  arrow: '<path d="M8 24h32M28 12l12 12-12 12"/>',
  wifi: '<path d="M6 18a26 26 0 0 1 36 0M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0"/><circle cx="24" cy="38" r="1.5"/>',
  star: '<path d="M24 6l5.5 11.5L42 19l-9 8.5 2.5 12.5L24 34l-11.5 6L15 27.5 6 19l12.5-1.5z"/>',
};

export const iconSvg = (name: string, cls = "ic") => ICONS[name] ? `<svg class="${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>` : "";

/** What a builder is told: use these, copy them exactly, never draw icons freehand. */
export const ICON_TEXT = `READY ICONS (one matching hand-drawn-style set; use these, copied exactly, whenever a section needs an icon or a small drawing; never draw icons freehand, and never use emoji). Each is the inside of <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">...</svg>; size it with CSS (40 to 120px), colour it with the text colour, and you may give one part fill:var(--accent):
${Object.entries(ICONS).map(([k, v]) => `- ${k}: ${v}`).join("\n")}`;
