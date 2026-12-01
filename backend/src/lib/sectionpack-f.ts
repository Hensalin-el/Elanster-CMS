import type { SectionVariant } from "./sections";
/* Pack F: animated, visibly different call-to-action, how-it-works, FAQ, pricing, next-step and promote designs, each driven by the motion kit's data attributes. */

const V = (name: string, fallback: string) => `var(--${name}, ${fallback})`;
const bg = V("background", "#fff"), surface = V("surface", "#f6f6f6"), text = V("text", "#101828"), muted = V("muted", "#667085"),
  border = V("border", "#e4e7ec"), primary = V("primary", "#2563eb"), accent = V("accent", "#2563eb");
const DARK = `color-mix(in srgb, ${primary} 22%, #0b0f14)`;
const INK = `color-mix(in srgb, ${primary} 34%, #0b0f14)`;
const TINT = `color-mix(in srgb, ${primary} 8%, ${bg})`;
const CREAM = `color-mix(in srgb, ${accent} 7%, ${bg})`;
const PAD = "clamp(56px,8vw,112px) 24px";
const W1 = "rgba(255,255,255,.76)", WLINE = "rgba(255,255,255,.2)";
const GRID = (min: number, gap = "clamp(24px,4vw,48px)") => `display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,${min}px),1fr));gap:${gap}`;
/** Postage-stamp edge: holes only along the edges plus a solid middle (two mask layers). */
const STAMP_MASK = "radial-gradient(var(--s),#0000 97%,#000) round calc(-1.5*var(--s)) calc(-1.5*var(--s))/calc(3*var(--s)) calc(3*var(--s)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3*var(--s)) calc(100% - 3*var(--s))";
/** Ticket notches top and bottom at 100px from the left (two half masks). */
const NOTCH_MASK = "radial-gradient(circle at 100px 0,#0000 11px,#000 11.5px) top/100% 51% no-repeat,radial-gradient(circle at 100px 100%,#0000 11px,#000 11.5px) bottom/100% 51% no-repeat";
const NOTCH = `-webkit-mask:${NOTCH_MASK};mask:${NOTCH_MASK}`;
const STAMP = `--s:9px;padding:calc(2*var(--s));-webkit-mask:${STAMP_MASK};mask:${STAMP_MASK}`;

/** One band with the standard padding and a centred wrapper. `attrs` go on the <section> (e.g. data-mesh). */
const sec = (style: string, inner: string, attrs = "", max = 1200) =>
  `<section${attrs} style="padding:${PAD};overflow:hidden;${style}"><div style="max-width:${max}px;margin:0 auto;position:relative">${inner}</div></section>`;
/** The exact placeholder pattern the CMS fills; motion attributes go AFTER the style. */
const pic = (css: string, extra = "", label = "Placeholder picture") =>
  `<div role="img" aria-label="${label}" style="background:color-mix(in srgb, ${primary} 15%, ${surface});${css}"${extra}></div>`;
const face = (css: string, extra = "") => pic(css, extra, "Placeholder portrait");
const kick = (t: string, color: string = accent, css = "") =>
  `<p style="margin:0 0 14px;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${color};${css}">${t}</p>`;
const h2 = (t: string, size = "clamp(32px,4.8vw,58px)", css = "", attrs = " data-words") =>
  `<h2${attrs} style="margin:0;font-size:${size};line-height:1.05;letter-spacing:-.02em;color:inherit;${css}">${t}</h2>`;
const para = (t: string, color: string = muted, css = "") => `<p style="margin:16px 0 0;max-width:56ch;line-height:1.65;color:${color};${css}">${t}</p>`;
const btn = (label: string, href: string, magnetic = false, css = "") =>
  `<a href="${href}"${magnetic ? " data-magnetic" : ""} style="display:inline-flex;align-items:center;gap:10px;padding:15px 28px;border-radius:999px;background:${primary};color:#fff;font-weight:700;text-decoration:none;${css}">${label}</a>`;
const line = (label: string, href: string, color: string = text) =>
  `<a href="${href}" style="display:inline-flex;gap:8px;align-items:center;color:${color};font-weight:700;text-decoration:none;border-bottom:2px solid currentColor;padding-bottom:3px">${label} &rarr;</a>`;
/** A small drawn tick (no icon fonts, no emoji). */
const tick = (color: string = accent) =>
  `<span aria-hidden="true" style="flex:none;display:inline-block;width:11px;height:6px;margin-top:7px;border-left:2px solid ${color};border-bottom:2px solid ${color};rotate:-45deg"></span>`;
const tab = (id: string, n: number, label: string, on: boolean) =>
  `<button type="button" role="tab" id="${id}-t${n}" aria-controls="${id}-p${n}" aria-selected="${on ? "true" : "false"}">${label}</button>`;
const panel = (id: string, n: number, inner: string, css = "") =>
  `<div role="tabpanel" id="${id}-p${n}" aria-labelledby="${id}-t${n}" style="padding-top:22px;${css}">${inner}</div>`;
const hidden = (t: string) => `<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${t}</span>`;
/** A details/summary row; `cls` scopes the plus marker style. */
const qa = (q: string, a: string, css: string, open = false) =>
  `<details${open ? " open" : ""} style="${css}"><summary style="cursor:pointer;font-weight:700;line-height:1.4">${q}</summary><p style="margin:12px 0 0;line-height:1.65;opacity:.82">${a}</p></details>`;
const plusMarker = (cls: string, color: string = primary) =>
  `<style>.${cls} summary{list-style:none;display:flex;justify-content:space-between;gap:16px;align-items:center}.${cls} summary::-webkit-details-marker{display:none}.${cls} summary::after{content:"+";flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;border:1.5px solid currentColor;color:${color};font-weight:400;font-size:22px;line-height:1;transition:rotate .3s}.${cls} details[open] summary::after{rotate:45deg}</style>`;

const QUESTIONS: [string, string][] = [
  ["How soon can we start?", "Most people start within a week of the first call. Busy months can take a little longer, and we will always tell you upfront."],
  ["What does it cost?", "Every plan is listed on our pricing page. There are no setup fees and no surprises on the invoice."],
  ["Can I change my mind?", "Yes. You can change or cancel at any time from your account, or just send us a note."],
  ["Do you work with small teams?", "Most of the people we help are teams of one to twenty. We keep things simple on purpose."],
  ["Where are you based?", "Our studio is at [street, city], and we work with people near and far."],
  ["How do I reach you?", "Call [phone number] or write to [email address]. A real person answers within one working day."],
];

/* ---------------------------------------------------------------- cta */
const cta: SectionVariant[] = [
  {
    id: "wf1", name: "Coloured half with looping line", description: "A coloured half crossed by a looping drawn line, with heading words rising in and a magnetic button, beside a photo uncovered from the right.",
    html: `<section style="background:${bg};color:${text};overflow:hidden"><div style="${GRID(320, "0")};min-height:min(560px,92vh)">
<div style="position:relative;overflow:hidden;background:${primary};color:#fff;padding:clamp(56px,7vw,104px) clamp(24px,5vw,72px);display:flex;flex-direction:column;justify-content:center">
<svg aria-hidden="true" viewBox="0 0 600 420" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:.2"><path d="M-30 320 C 110 60, 250 430, 330 210 S 520 30, 640 150 C 560 250, 450 290, 520 400" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/></svg>
<div style="position:relative;max-width:520px">${kick("Let's begin", W1)}${h2("Ready when you are", "clamp(40px,6vw,76px)")}${para("Tell us a little about what you need and we will come back within one working day with a plan and a price.", W1)}
<div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;margin-top:32px">${btn("Start a project", "contact.html", true, `background:#fff;color:${primary}`)}${line("Or call [phone number]", "contact.html", "#fff")}</div></div></div>
${pic("min-height:360px;height:100%", ' data-mask="right"')}</div></section>`,
  },
  {
    id: "wf2", name: "Giant email address as type", description: "The email address set huge as the call to action, rising into view, above a moving band of reasons to get in touch.",
    html: `<section style="padding:clamp(56px,8vw,112px) 0 0;background:${TINT};color:${text};overflow:hidden"><div style="max-width:1200px;margin:0 auto;padding:0 24px">
${kick("Write to us")}${h2("Start with a short hello", "clamp(22px,2.6vw,30px)", "font-weight:600", "")}
<div data-reveal="rise" style="margin-top:22px"><a href="contact.html" style="display:block;color:${primary};text-decoration:none;font-size:clamp(34px,8.4vw,128px);font-weight:800;letter-spacing:-.045em;line-height:1;overflow-wrap:anywhere">[email address]</a></div>
<div style="display:flex;flex-wrap:wrap;gap:12px 40px;margin-top:28px;color:${muted};font-size:17px"><span>Or call <b style="color:${text}">[phone number]</b></span><span>Visit us at <b style="color:${text}">[street, city]</b></span></div></div>
<div data-marquee style="margin-top:clamp(48px,7vw,88px);border-top:1px solid ${border};border-bottom:1px solid ${border};padding:18px 0;background:${bg};font-size:clamp(20px,2.6vw,32px);font-weight:700"><div class="marquee-track"><span style="padding:0 28px">Ask a question</span><span style="padding:0 28px;color:${accent}">/</span><span style="padding:0 28px">Book a visit</span><span style="padding:0 28px;color:${accent}">/</span><span style="padding:0 28px">Get a quote</span><span style="padding:0 28px;color:${accent}">/</span><span style="padding:0 28px">Say hello</span><span style="padding:0 28px;color:${accent}">/</span></div></div></section>`,
  },
  {
    id: "wf3", name: "Postage stamp invitation", description: "A postage stamp with a photo, slightly turned and leaning toward the mouse, beside an invitation whose heading rises in word by word.",
    html: sec(`background:${surface};color:${text}`, `<div style="${GRID(300, "clamp(40px,7vw,96px)")};align-items:center">
<div>${kick("An open invitation")}${h2("Come and see us in person")}${para("Pop in for a coffee and a look around. No appointment needed, and no pressure to buy anything.")}
<div style="margin-top:30px">${btn("Plan a visit", "contact.html", true)}</div></div>
<div style="position:relative;max-width:340px;width:100%;margin:0 auto">
<div data-tilt data-tilt-max="10" style="rotate:4deg;${STAMP};background:${bg};filter:drop-shadow(0 18px 30px rgba(0,0,0,.14))">${pic("aspect-ratio:4/5")}<p style="margin:14px 4px 4px;display:flex;justify-content:space-between;font-weight:800;color:${primary}"><span>[Name]</span><span>[year]</span></p></div>
<div aria-hidden="true" style="position:absolute;left:-34px;bottom:-26px;width:124px;height:124px;border-radius:50%;border:3px double ${accent};color:${accent};display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;rotate:-14deg;background:color-mix(in srgb, ${bg} 70%, transparent)">Open<br>daily</div></div></div>`),
  },
  {
    id: "wf4", name: "Striped frame with rounded panel", description: "Soft vertical stripes frame a rounded panel that scales in, with an avatar stack and a member count that counts up.",
    html: `<section style="padding:${PAD};background:repeating-linear-gradient(90deg,${TINT} 0 56px,${bg} 56px 112px);color:${text};overflow:hidden"><div data-reveal="scale" style="max-width:960px;margin:0 auto;background:${bg};border:1px solid ${border};border-radius:32px;padding:clamp(36px,6vw,80px) clamp(24px,5vw,64px);text-align:center;box-shadow:0 30px 60px -30px rgba(0,0,0,.25)">
<div style="display:inline-flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center"><div style="display:flex">${[0, 1, 2, 3, 4].map((i) => face(`width:46px;height:46px;border-radius:50%;border:3px solid ${bg};${i ? "margin-left:-14px" : ""}`)).join("")}</div><p style="margin:0;font-weight:700">Join <span data-count>1200</span>+ happy members</p></div>
<div style="margin-top:26px">${h2("Be part of something good", "clamp(34px,5.4vw,66px)", "", "")}</div>${para("Membership is free for the first month. Stay if you love it, leave anytime if you don't.", muted, "margin-left:auto;margin-right:auto")}
<div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center;margin-top:32px">${btn("Become a member", "contact.html", true)}<a href="about.html" style="display:inline-flex;align-items:center;padding:15px 26px;border-radius:999px;border:1px solid ${border};color:${text};font-weight:700;text-decoration:none">How it works</a></div></div></section>`,
  },
  {
    id: "wf5", name: "Round photos around a headline", description: "Round photos uncovered in circles on both sides of a centred invitation whose words rise in, with a magnetic button.",
    html: sec(`background:${bg};color:${text}`, `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(24px,4vw,56px)">
<div style="flex:0 1 240px;display:grid;gap:18px;justify-items:end">${pic("width:min(220px,60vw);aspect-ratio:1;border-radius:50%", ' data-mask="circle"')}${pic("width:120px;aspect-ratio:1;border-radius:50%;margin-right:40%", ' data-mask="circle"')}</div>
<div style="flex:1 1 320px;max-width:520px;text-align:center">${kick("Your next chapter")}${h2("Let's make something people remember", "clamp(32px,4.6vw,58px)")}${para("From the first sketch to the final day, we stay close and keep it simple.", muted, "margin-left:auto;margin-right:auto")}<div style="margin-top:30px">${btn("Book a free call", "contact.html", true)}</div></div>
<div style="flex:0 1 240px;display:grid;gap:18px">${pic("width:140px;aspect-ratio:1;border-radius:50%;margin-left:30%", ' data-mask="circle"')}${pic("width:min(200px,56vw);aspect-ratio:1;border-radius:50%", ' data-mask="circle"')}</div></div>`),
  },
  {
    id: "wf6", name: "Headline with a giant round button", description: "An oversized question whose words rise in beside a big round button that scales in and follows the mouse, over a row of facts fading in.",
    html: sec(`background:${surface};color:${text}`, `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:36px">
<div style="flex:1 1 420px">${h2("Have a project in mind?", "clamp(44px,8vw,120px)", "letter-spacing:-.045em;line-height:.95;max-width:12ch")}</div>
<div data-reveal="scale" data-delay="150" style="flex:none"><a href="contact.html" data-magnetic style="width:clamp(150px,18vw,210px);aspect-ratio:1;border-radius:50%;background:${accent};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-decoration:none;font-weight:800;font-size:clamp(17px,1.6vw,20px);text-align:center">Start here<span aria-hidden="true" style="font-size:30px;line-height:1">&rarr;</span></a></div></div>
<div data-stagger="fade" style="${GRID(220, "18px")};margin-top:clamp(40px,6vw,72px);border-top:1px solid ${border};padding-top:26px">${[["Reply within a day", "A real person reads every message."], ["Clear fixed prices", "You know the cost before we start."], ["No long contracts", "Stay because it works, not because you must."]].map(([t, d]) => `<div><b style="display:block;font-size:18px">${t}</b><span style="color:${muted}">${d}</span></div>`).join("")}</div>`),
  },
  {
    id: "wf7", name: "Wide photo with vertical label columns", description: "A wide drifting photo beside narrow coloured columns with vertical labels that enter from the left in turn, under a heading that rises in.",
    html: sec(`background:${bg};color:${text}`, `<div data-reveal="rise" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:30px">${h2("Three ways to get started", "clamp(30px,4.4vw,54px)", "max-width:14ch", "")}<p style="margin:0;max-width:36ch;color:${muted};line-height:1.6">Choose the one that suits you. Every path ends with a friendly face.</p></div>
<div style="display:flex;flex-wrap:wrap;gap:12px;min-height:clamp(380px,48vw,540px)">
<div style="flex:3 1 320px;min-height:300px;position:relative;overflow:hidden;border-radius:20px"><div data-parallax="0.18" style="position:absolute;inset:-12% 0">${pic("width:100%;height:100%")}</div></div>
<div data-stagger="left" style="flex:1 1 280px;display:flex;gap:12px;min-height:300px">${[["Visit the studio", "contact.html", primary, "#fff"], ["Call [phone number]", "contact.html", accent, "#fff"], ["Read our story", "about.html", INK, "#fff"]].map(([t, h, b, c]) => `<a href="${h}" style="flex:1;display:flex;align-items:center;justify-content:center;padding:20px 8px;border-radius:20px;background:${b};color:${c};text-decoration:none"><span style="writing-mode:vertical-rl;rotate:180deg;font-size:clamp(18px,2vw,24px);font-weight:800;letter-spacing:.02em;white-space:nowrap">${t} &rarr;</span></a>`).join("")}</div></div>`),
  },
  {
    id: "wf8", name: "Checklist card on a dark mesh", description: "A dark band with drifting colour, a heading rising word by word, and a white card whose checklist rises in item by item.",
    html: sec(`background:${DARK};color:#fff`, `<div style="${GRID(320, "clamp(36px,6vw,80px)")};align-items:center">
<div>${kick("Before you go", W1)}${h2("Everything you need to get going", "clamp(34px,5vw,62px)")}${para("Sign up in minutes and bring your team along. We will help you move your old work over for free.", W1)}</div>
<div style="background:${bg};color:${text};border-radius:24px;padding:clamp(28px,4vw,44px);box-shadow:0 30px 70px -20px rgba(0,0,0,.5)"><h3 style="margin:0 0 18px;font-size:22px">Your first month includes</h3>
<ul data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;gap:14px">${["A guided setup call", "Free moving of your old files", "Unlimited help by email", "Cancel in two clicks"].map((t) => `<li style="display:flex;gap:12px;line-height:1.5">${tick()}<span>${t}</span></li>`).join("")}</ul>
<div style="margin-top:28px">${btn("Start free today", "contact.html", true, "width:100%;justify-content:center")}</div></div></div>`, " data-mesh"),
  },
  {
    id: "wf9", name: "Newspaper front page", description: "A newspaper masthead between heavy rules, a serif headline whose words rise in, and three ruled columns that fade in with a photo and a button.",
    html: sec(`background:${bg};color:${text}`, `<div style="border-top:5px solid ${text};border-bottom:1px solid ${text};padding:10px 0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase"><span>Special edition</span><span>[Name]</span><span>[year]</span></div>
<div style="border-bottom:1px solid ${text};margin-top:3px"></div>
${h2("Now booking for the new season", "clamp(40px,7.4vw,104px)", "font-family:Georgia,'Times New Roman',serif;font-weight:700;text-align:center;margin:clamp(28px,4vw,48px) auto;max-width:16ch;letter-spacing:-.03em")}
<div data-reveal="fade" style="${GRID(250, "0")};border-top:1px solid ${border}">
<div style="padding:24px 24px 0 0"><p style="margin:0;font-family:Georgia,serif;font-size:19px;line-height:1.6"><b>Spaces are limited.</b> After a busy year we are opening a small number of new spots for the months ahead, first come, first served.</p></div>
<div style="padding:24px 24px 0;border-left:1px solid ${border}">${pic("aspect-ratio:4/3")}<p style="margin:10px 0 0;font-size:13px;color:${muted}">Inside the studio at [street, city].</p></div>
<div style="padding:24px 0 0 24px;border-left:1px solid ${border}"><p style="margin:0 0 20px;line-height:1.65;color:${muted}">Book a short call to check dates. We will hold your spot for seven days while you decide.</p>${btn("Reserve a spot", "contact.html", true, `border-radius:0;background:${text}`)}</div></div>`),
  },
  {
    id: "wf10", name: "Slim pill band with sticker", description: "A slim rounded band whose parts fade in one after another: a turned round sticker, a short line and a magnetic button.",
    html: `<section style="padding:clamp(40px,6vw,72px) 24px;background:${bg};color:${text};overflow:hidden"><div data-stagger="fade" style="max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:20px 28px;padding:clamp(22px,3vw,30px) clamp(22px,4vw,40px);border-radius:48px;background:${TINT};border:1px solid color-mix(in srgb, ${primary} 18%, transparent)">
<div style="flex:none;width:96px;height:96px;border-radius:50%;background:${accent};color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;font-weight:800;line-height:1.15;rotate:-12deg">First visit<br>free</div>
<div style="flex:1 1 280px">${h2("Try a class on us this week", "clamp(24px,3vw,36px)", "", "")}<p style="margin:6px 0 0;color:${muted}">Any day, any time. Just bring comfy clothes.</p></div>
<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center">${btn("Claim your spot", "contact.html", true)}${line("Timetable", "events.html")}</div></div></section>`,
  },
];
