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

/* ---------------------------------------------------------------- how */
const how: SectionVariant[] = [
  {
    id: "wf11", name: "Coloured step cards with a loop", description: "Four step cards, each turned a little and in a different colour, scale in one by one while a looping drawn line crosses behind them.",
    html: sec(`background:${surface};color:${text}`, `<div style="text-align:center;max-width:720px;margin:0 auto clamp(40px,6vw,72px)">${kick("How it works")}${h2("From hello to done in four steps")}</div>
<div style="position:relative"><svg aria-hidden="true" viewBox="0 0 1200 300" preserveAspectRatio="none" style="position:absolute;left:0;top:50%;width:100%;height:240px;translate:0 -50%;opacity:.16"><path d="M0 200 C 160 40, 300 300, 420 150 S 600 20, 640 160 C 680 300, 860 260, 900 120 S 1100 60, 1220 180" fill="none" stroke="${primary}" stroke-width="26" stroke-linecap="round"/></svg>
<ol data-stagger="scale" style="position:relative;list-style:none;margin:0;padding:0;${GRID(220, "22px")}">${[["We talk", "A short call to hear what you need.", primary, "#fff", "-3deg"], ["We plan", "A clear plan and a fixed price.", accent, "#fff", "2deg"], ["We make", "Regular check-ins as it takes shape.", INK, "#fff", "-2deg"], ["You launch", "We hand over and stay on call.", bg, text, "3deg"]].map(([t, d, b, c, r], i) => `<li style="rotate:${r};background:${b};color:${c};border-radius:22px;padding:28px 24px 30px;min-height:230px;display:flex;flex-direction:column;box-shadow:0 18px 40px -22px rgba(0,0,0,.35)"><span style="font-size:15px;font-weight:800;opacity:.7">0${i + 1}</span><h3 style="margin:auto 0 8px;font-size:clamp(24px,2.4vw,30px)">${t}</h3><p style="margin:0;line-height:1.55;opacity:.85">${d}</p></li>`).join("")}</ol></div>`),
  },
  {
    id: "wf12", name: "Photo with a pinned timeline card", description: "A full-bleed drifting photo with a cream card pinned bottom-left that slides in, holding a mini timeline whose step bars fill.",
    html: `<section style="position:relative;overflow:hidden;min-height:clamp(600px,86vh,780px);display:flex;align-items:flex-end;padding:clamp(24px,5vw,64px) 24px;color:${text}">
<div data-parallax="0.15" style="position:absolute;inset:-12% 0">${pic("width:100%;height:100%")}</div><div aria-hidden="true" style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.45),rgba(0,0,0,0) 60%)"></div>
<div style="position:relative;max-width:1200px;width:100%;margin:0 auto"><div data-reveal="left" style="max-width:440px;background:${CREAM};border-radius:20px;padding:clamp(24px,3.4vw,36px);box-shadow:0 30px 60px -24px rgba(0,0,0,.5)">
${kick("The process")}${h2("How your project runs", "clamp(26px,3vw,36px)", "", "")}
<ol style="list-style:none;margin:22px 0 0;padding:0;display:grid;gap:16px">${[["Discovery call", "Week 1", "25"], ["Plan and price", "Week 2", "50"], ["Making it", "Weeks 3 to 6", "80"], ["Hand over", "Week 7", "100"]].map(([t, w, p]) => `<li><div style="display:flex;justify-content:space-between;gap:12px;font-size:15px;margin-bottom:7px"><b>${t}</b><span style="color:${muted}">${w}</span></div><div class="ui-bar"><span class="ui-bar-fill" style="--w:${p}%" data-bar="${p}"></span></div></li>`).join("")}</ol>
<div style="margin-top:24px">${line("Book the first call", "contact.html")}</div></div></div></section>`,
  },
  {
    id: "wf13", name: "Staircase of rising steps", description: "Steps rise in one after another as a staircase of blocks that grow taller and darker, each with a day count that counts up.",
    html: sec(`background:${TINT};color:${text}`, `<div style="${GRID(300, "20px")};align-items:end;margin-bottom:clamp(36px,5vw,56px)"><div>${kick("Your first two weeks")}${h2("A little higher every day", "clamp(32px,4.6vw,58px)", "", "")}</div><p style="margin:0;color:${muted};line-height:1.65;max-width:46ch">No big leaps. Each step builds on the last, and we walk every one of them with you.</p></div>
<ol data-stagger="rise" style="list-style:none;margin:0;padding:0;${GRID(200, "14px")};align-items:end">${[["Meet your coach", "1", "190px", "18%", text], ["Set your goals", "3", "250px", "38%", text], ["Build the habit", "7", "310px", "70%", "#fff"], ["See the change", "14", "370px", "100%", "#fff"]].map(([t, d, h, m, c]) => `<li style="min-height:${h};border-radius:18px 18px 4px 4px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;background:color-mix(in srgb, ${primary} ${m}, ${bg});color:${c}"><span style="font-size:14px;font-weight:700;opacity:.8">Day <span data-count>${d}</span></span><h3 style="margin:0;font-size:clamp(22px,2.2vw,28px);line-height:1.15">${t}</h3></li>`).join("")}</ol>`),
  },
  {
    id: "wf14", name: "Steps as ticket stubs", description: "Each step is a ticket with a numbered stub and notched perforation, entering from the left in turn under a heading that rises in word by word.",
    html: sec(`background:${bg};color:${text}`, `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:34px">${h2("Your booking, step by step", "clamp(32px,4.6vw,56px)", "max-width:14ch")}${line("Book now", "contact.html")}</div>
<ol data-stagger="left" style="list-style:none;margin:0;padding:0;display:grid;gap:14px;max-width:900px">${[["Pick a date", "Choose any open day on the calendar.", "1 min"], ["Choose your seats", "Front row, aisle or by the window.", "2 min"], ["Pay securely", "Card or bank transfer, with a receipt by email.", "1 min"], ["Show your ticket", "On your phone or printed at the door.", "On the day"]].map(([t, d, m], i) => `<li style="display:flex;background:${surface};border-radius:14px;${NOTCH}"><div style="flex:none;width:100px;display:flex;align-items:center;justify-content:center;background:${i % 2 ? accent : primary};color:#fff;font-size:34px;font-weight:800;border-right:2px dashed ${bg}">${i + 1}</div><div style="flex:1;min-width:0;padding:20px 22px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 18px;align-items:center"><div><h3 style="margin:0 0 4px;font-size:20px">${t}</h3><p style="margin:0;color:${muted};line-height:1.5">${d}</p></div><span style="font-size:13px;font-weight:700;padding:6px 12px;border:1px dashed ${border};border-radius:6px;color:${muted}">${m}</span></div></li>`).join("")}</ol>`),
  },
  {
    id: "wf15", name: "Ruled columns on a dark mesh", description: "A dark band with drifting colour and ruled step columns that fade in one by one, each with a duration that counts up.",
    html: sec(`background:${DARK};color:#fff`, `<div data-reveal="fade" style="max-width:640px;margin-bottom:clamp(40px,6vw,72px)">${kick("How we work", W1)}${h2("Slow where it matters, quick where it does not", "clamp(30px,4.4vw,54px)", "", "")}</div>
<ol data-stagger="fade" style="list-style:none;margin:0;padding:0;${GRID(220, "0")}">${[["Listen", "2", "days", "We read everything you send and ask the awkward questions early."], ["Sketch", "5", "days", "Rough ideas on paper so we can change course cheaply."], ["Build", "21", "days", "Careful work with a check-in every Friday."], ["Polish", "4", "days", "The small details that make it feel finished."]].map(([t, n, u, d], i) => `<li style="border-left:1px solid ${WLINE};padding:6px 26px 18px;margin-bottom:24px"><p style="margin:0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:${W1}">Step ${i + 1}</p><h3 style="margin:12px 0 10px;font-size:clamp(26px,2.8vw,34px)">${t}</h3><p style="margin:0 0 22px;color:${W1};line-height:1.6">${d}</p><p style="margin:0;font-size:clamp(34px,4vw,48px);font-weight:800;line-height:1"><span data-count>${n}</span> <span style="font-size:16px;font-weight:600;color:${W1}">${u}</span></p></li>`).join("")}</ol>`, " data-mesh"),
  },
  {
    id: "wf16", name: "Step accordion beside a phone", description: "A phone frame with a screen picture that leans toward the mouse, beside steps that open like an accordion and slide in from the right.",
    html: sec(`background:${surface};color:${text}`, `${plusMarker("wf16-q")}<div style="${GRID(300, "clamp(40px,7vw,96px)")};align-items:center">
<div data-tilt data-tilt-max="8" style="max-width:300px;width:100%;margin:0 auto;aspect-ratio:9/18.5;border:10px solid ${INK};border-radius:44px;overflow:hidden;position:relative;background:${INK};box-shadow:0 40px 70px -30px rgba(0,0,0,.45)">${pic("position:absolute;inset:0")}<div aria-hidden="true" style="position:absolute;top:8px;left:50%;translate:-50% 0;width:34%;height:20px;border-radius:20px;background:${INK}"></div></div>
<div data-reveal="right">${kick("Getting started")}${h2("Up and running before lunch", "clamp(30px,4.4vw,54px)")}
<ol class="wf16-q" style="list-style:none;margin:28px 0 0;padding:0;display:grid;gap:12px">${[["1. Download the app", "Free on every phone. It takes about a minute."], ["2. Create your account", "Your name, [email address] and a password. That is it."], ["3. Invite your people", "Send a link to anyone you want to bring along."], ["4. Make your first booking", "Pick a time and you are all set."]].map(([q, a], i) => `<li>${qa(q, a, `background:${bg};border-radius:16px;padding:18px 20px;border:1px solid ${border}`, i === 0)}</li>`).join("")}</ol></div></div>`),
  },
  {
    id: "wf17", name: "Recipe card with method", description: "A lined paper card with a list of what you need, sliding in from the left, beside a numbered method that rises in step by step.",
    html: sec(`background:${CREAM};color:${text}`, `<div style="background-color:${bg};border:1px solid ${border};border-radius:8px;padding:clamp(28px,5vw,64px);background-image:repeating-linear-gradient(to bottom,transparent 0 35px,color-mix(in srgb, ${primary} 10%, transparent) 35px 36px);box-shadow:0 2px 0 ${border},0 24px 50px -30px rgba(0,0,0,.3)">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:baseline;border-bottom:2px solid ${text};padding-bottom:18px;margin-bottom:30px">${h2("How to get started", "clamp(30px,4.4vw,52px)", "font-family:Georgia,serif", "")}<span style="color:${muted};font-weight:600">Ready in about 20 minutes</span></div>
<div style="${GRID(280, "clamp(32px,5vw,64px)")}">
<div data-reveal="left"><h3 style="margin:0 0 16px;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${accent}">What you need</h3><ul style="list-style:none;margin:0;padding:0;display:grid;gap:12px">${[["A free account", "2 min"], ["Your logo", "optional"], ["A few photos", "3 to 5"], ["A cup of tea", "1"]].map(([t, n]) => `<li style="display:flex;gap:8px;align-items:baseline"><span>${t}</span><span aria-hidden="true" style="flex:1;border-bottom:2px dotted ${border}"></span><span style="color:${muted}">${n}</span></li>`).join("")}</ul></div>
<div><h3 style="margin:0 0 16px;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${accent}">Method</h3><ol data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;gap:18px">${["Sign up and pick a starting layout you like.", "Add your logo, colours and a few photos.", "Write a line or two about what you do.", "Press publish and share the link with friends."].map((t, i) => `<li style="display:flex;gap:16px;align-items:flex-start"><span style="flex:none;width:34px;height:34px;border-radius:50%;border:2px solid ${primary};color:${primary};display:flex;align-items:center;justify-content:center;font-weight:800">${i + 1}</span><p style="margin:5px 0 0;line-height:1.6;font-size:17px">${t}</p></li>`).join("")}</ol></div></div></div>`),
  },
  {
    id: "wf18", name: "Tinted ladder rows", description: "Full-width step rows that get a little deeper in colour each time, entering from the right in turn, with heading words rising and a magnetic button.",
    html: sec(`background:${bg};color:${text}`, `<div style="text-align:center;max-width:680px;margin:0 auto clamp(36px,5vw,56px)">${kick("Five simple steps")}${h2("How we look after you")}</div>
<ol data-stagger="right" style="list-style:none;margin:0;padding:0;display:grid;gap:6px">${[["Get in touch", "Call, write or drop by. Whatever is easiest."], ["Free first meeting", "We listen and suggest a way forward."], ["Your own plan", "Written down, with dates and a fixed price."], ["Regular updates", "You always know where things stand."], ["Ongoing care", "We are still here long after the work is done."]].map(([t, d], i) => `<li style="display:flex;align-items:stretch;border-radius:${i === 0 ? "18px 18px 4px 4px" : i === 4 ? "4px 4px 18px 18px" : "4px"};overflow:hidden;background:color-mix(in srgb, ${primary} ${4 + i * 5}%, ${bg})"><span style="flex:none;width:clamp(64px,9vw,96px);display:flex;align-items:center;justify-content:center;background:color-mix(in srgb, ${primary} ${40 + i * 15}%, ${bg});color:${i > 0 ? "#fff" : text};font-size:clamp(24px,3vw,34px);font-weight:800">${i + 1}</span><div style="flex:1;min-width:0;padding:20px clamp(18px,3vw,32px);display:flex;flex-wrap:wrap;gap:4px 24px;align-items:baseline;justify-content:space-between"><h3 style="margin:0;font-size:clamp(19px,2vw,24px)">${t}</h3><p style="margin:0;color:${muted};line-height:1.5">${d}</p></div></li>`).join("")}</ol>
<div style="text-align:center;margin-top:clamp(32px,5vw,48px)">${btn("Take the first step", "contact.html", true)}</div>`),
  },
];

/* ---------------------------------------------------------------- faq */
const faq: SectionVariant[] = [
  {
    id: "wf19", name: "Giant question mark with answers", description: "A giant soft question mark scales in behind the heading, beside ruled questions that open and rise in one by one.",
    html: sec(`background:${bg};color:${text}`, `${plusMarker("wf19-q")}<div style="${GRID(300, "clamp(36px,6vw,88px)")};align-items:start">
<div style="position:relative;min-height:clamp(260px,32vw,400px)"><span aria-hidden="true" data-reveal="scale" style="position:absolute;left:-10px;top:-40px;font-size:clamp(220px,30vw,420px);font-weight:900;line-height:1;color:color-mix(in srgb, ${primary} 14%, ${bg});font-family:Georgia,serif">?</span>
<div style="position:relative;padding-top:clamp(60px,8vw,120px)">${kick("Good questions")}${h2("Things people ask us", "clamp(32px,4.6vw,56px)", "", "")}${para("Still wondering about something? Call [phone number] and ask away.")}</div></div>
<div class="wf19-q" data-stagger="rise" style="border-top:1px solid ${border}">${QUESTIONS.map(([q, a], i) => qa(q, a, `border-bottom:1px solid ${border};padding:22px 0;font-size:clamp(17px,1.6vw,19px)`, i === 0)).join("")}</div></div>`),
  },
  {
    id: "wf20", name: "Question cards that slide", description: "Question and answer cards in a row that slides on its own, each with a large letter mark, under a heading that rises in word by word.",
    html: sec(`background:${TINT};color:${text}`, `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:32px">${h2("Quick answers", "clamp(32px,4.6vw,58px)")}${line("Ask your own", "contact.html")}</div>
<div class="ui-carousel" data-carousel="auto" aria-label="Frequently asked questions" style="--carousel-item:min(340px,85%)"><ul class="ui-carousel-track">${QUESTIONS.map(([q, a], i) => `<li><div style="height:100%;box-sizing:border-box;background:${bg};border-radius:24px;padding:28px;display:flex;flex-direction:column;gap:14px;border:1px solid ${border}"><span aria-hidden="true" style="width:52px;height:52px;border-radius:14px;background:${i % 2 ? accent : primary};color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800">Q</span><h3 style="margin:6px 0 0;font-size:21px;line-height:1.25">${q}</h3><p style="margin:0;color:${muted};line-height:1.6">${a}</p></div></li>`).join("")}</ul></div>`),
  },
  {
    id: "wf21", name: "Magazine page of questions", description: "Questions set like a magazine page in ruled newspaper columns that fade in, with a small photo uncovered from the top inside the columns.",
    html: sec(`background:${bg};color:${text}`, `<div data-reveal="rise" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;border-bottom:3px solid ${text};padding-bottom:18px;margin-bottom:34px">${h2("The questions issue", "clamp(36px,6vw,80px)", "font-family:Georgia,'Times New Roman',serif;font-style:italic", "")}<span style="font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${muted}">Answers from the team</span></div>
<div data-reveal="fade" data-delay="120" style="columns:3 260px;column-gap:44px;column-rule:1px solid ${border}">${QUESTIONS.slice(0, 3).map(([q, a]) => `<div style="break-inside:avoid;margin-bottom:28px"><h3 style="margin:0 0 8px;font-family:Georgia,serif;font-size:22px;line-height:1.25">${q}</h3><p style="margin:0;color:${muted};line-height:1.7">${a}</p></div>`).join("")}
<figure style="break-inside:avoid;margin:0 0 28px">${pic("aspect-ratio:4/3", ' data-mask="down"')}<figcaption style="margin-top:8px;font-size:13px;color:${muted}">The team at [street, city].</figcaption></figure>
${QUESTIONS.slice(3).map(([q, a]) => `<div style="break-inside:avoid;margin-bottom:28px"><h3 style="margin:0 0 8px;font-family:Georgia,serif;font-size:22px;line-height:1.25">${q}</h3><p style="margin:0;color:${muted};line-height:1.7">${a}</p></div>`).join("")}
<p style="break-inside:avoid;margin:0;padding:18px 0;border-top:3px solid ${accent};border-bottom:1px solid ${border};font-family:Georgia,serif;font-size:24px;line-height:1.35;font-style:italic">"If it is not here, just ask. We like questions."</p></div>`),
  },
  {
    id: "wf22", name: "Big ruled accordion on dark mesh", description: "A dark band with drifting colour, a centred heading rising word by word, and large ruled questions that fade in one after another.",
    html: sec(`background:${DARK};color:#fff`, `${plusMarker("wf22-q", "#fff")}<div style="text-align:center;margin-bottom:clamp(36px,5vw,56px)">${kick("FAQ", W1)}${h2("You asked, we answered", "clamp(34px,5vw,64px)")}</div>
<div class="wf22-q" data-stagger="fade" style="border-top:1px solid ${WLINE}">${QUESTIONS.slice(0, 5).map(([q, a], i) => qa(q, a, `border-bottom:1px solid ${WLINE};padding:26px 0;font-size:clamp(19px,2.2vw,26px)`, i === 0)).join("")}</div>`, " data-mesh", 900),
  },
  {
    id: "wf23", name: "Question cloud with answers", description: "A cloud of question pills in different sizes scales in one by one, each linking to its answer in a grid that rises into view below.",
    html: sec(`background:${surface};color:${text}`, `<div style="text-align:center;max-width:720px;margin:0 auto 30px">${h2("What would you like to know?", "clamp(30px,4.4vw,54px)", "", "")}${para("Tap a question to jump to its answer.", muted, "margin-left:auto;margin-right:auto")}</div>
<div data-stagger="scale" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:900px;margin:0 auto clamp(40px,6vw,64px)">${QUESTIONS.map(([q], i) => `<a href="#wf23-a${i + 1}" style="padding:${i % 3 === 0 ? "16px 26px" : "11px 20px"};border-radius:999px;font-size:${i % 3 === 0 ? "19px" : "15px"};font-weight:700;text-decoration:none;${i % 3 === 0 ? `background:${primary};color:#fff` : i % 3 === 1 ? `background:${bg};color:${text};border:1px solid ${border}` : `background:color-mix(in srgb, ${accent} 16%, ${bg});color:${text}`}">${q}</a>`).join("")}</div>
<dl data-reveal="rise" style="margin:0;${GRID(320, "18px")}">${QUESTIONS.map(([q, a], i) => `<div id="wf23-a${i + 1}" style="background:${bg};border-radius:16px;padding:22px 24px;scroll-margin-top:96px"><dt style="font-weight:800;margin-bottom:8px">${q}</dt><dd style="margin:0;color:${muted};line-height:1.6">${a}</dd></div>`).join("")}</dl>`),
  },
  {
    id: "wf24", name: "Counters beside questions", description: "Three numbers that count up under a heading rising word by word, beside soft question boxes that slide in from the right.",
    html: sec(`background:${bg};color:${text}`, `<div style="${GRID(300, "clamp(36px,6vw,88px)")};align-items:start">
<div>${kick("Help centre")}${h2("Answers, fast", "clamp(34px,5vw,62px)")}${para("Most questions are answered below. The rest we answer by phone or email, quickly.")}
<div style="display:grid;gap:18px;margin-top:34px">${[["98", "%", "of questions answered the same day"], ["4", " min", "average wait on the phone"], ["2400", "+", "people helped last year"]].map(([n, u, l]) => `<div style="display:flex;align-items:baseline;gap:14px;border-top:1px solid ${border};padding-top:14px"><span style="font-size:clamp(34px,4vw,48px);font-weight:800;color:${primary};line-height:1;min-width:3.6ch"><span data-count>${n}</span>${u}</span><span style="color:${muted}">${l}</span></div>`).join("")}</div></div>
<div data-reveal="right" style="display:grid;gap:12px">${QUESTIONS.map(([q, a], i) => qa(q, a, `background:${surface};border-radius:14px;padding:20px 22px`, i === 0)).join("")}</div></div>`),
  },
  {
    id: "wf25", name: "Questions on a full photo", description: "A full-bleed drifting photo under a dark scrim, with heading words rising on the left and a frosted card of questions sliding in on the right.",
    html: `<section style="position:relative;overflow:hidden;padding:${PAD};color:#fff">${plusMarker("wf25-q", "#fff")}<div data-parallax="0.2" style="position:absolute;inset:-14% 0">${pic("width:100%;height:100%")}</div><div aria-hidden="true" style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.4))"></div>
<div style="position:relative;max-width:1200px;margin:0 auto;${GRID(300, "clamp(32px,6vw,80px)")};align-items:center">
<div>${kick("Before you book", "rgba(255,255,255,.8)")}${h2("Everything you wanted to ask", "clamp(34px,5vw,64px)")}${para("And if we missed something, write to [email address].", "rgba(255,255,255,.82)")}</div>
<div class="wf25-q" data-reveal="left" style="background:rgba(255,255,255,.12);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.24);border-radius:24px;padding:10px clamp(20px,3vw,32px)">${QUESTIONS.slice(0, 4).map(([q, a], i) => qa(q, a, `padding:20px 0;${i ? "border-top:1px solid rgba(255,255,255,.2)" : ""}`, i === 0)).join("")}</div></div></section>`,
  },
  {
    id: "wf26", name: "Q and A rows with big letters", description: "Questions and answers in alternating tinted rows marked with a large Q and A, entering from the left in turn below a fading header.",
    html: sec(`background:${TINT};color:${text}`, `<div data-reveal="fade" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:34px"><div>${kick("Straight answers")}${h2("Questions and answers", "clamp(32px,4.6vw,56px)", "", "")}</div>${btn("Ask us anything", "contact.html")}</div>
<dl data-stagger="left" style="margin:0;display:grid;gap:8px">${QUESTIONS.slice(0, 5).map(([q, a], i) => `<div style="${GRID(280, "12px 36px")};padding:24px clamp(18px,3vw,32px);border-radius:12px;background:${i % 2 ? "transparent" : bg}"><dt style="display:flex;gap:14px;align-items:baseline;font-weight:800;font-size:clamp(18px,1.8vw,21px)"><span aria-hidden="true" style="font-size:clamp(32px,3.4vw,44px);line-height:.9;color:${primary};font-family:Georgia,serif">Q</span>${q}</dt><dd style="margin:0;display:flex;gap:14px;align-items:baseline;color:${muted};line-height:1.65"><span aria-hidden="true" style="font-size:clamp(32px,3.4vw,44px);line-height:.9;color:${accent};font-family:Georgia,serif;font-weight:800">A</span><span>${a}</span></dd></div>`).join("")}</dl>`),
  },
];

/* ---------------------------------------------------------------- pricing */
const PLANS: [string, string, string, string[]][] = [
  ["Starter", "19", "For one person getting going.", ["One user", "All the basics", "Email help"]],
  ["Team", "49", "For small teams who work together.", ["Up to ten users", "Everything in Starter", "Priority help"]],
  ["Studio", "99", "For busy teams with more to do.", ["Unlimited users", "Everything in Team", "A named contact"]],
];
const feats = (fs: string[], color: string = accent) =>
  `<ul style="list-style:none;margin:0;padding:0;display:grid;gap:10px">${fs.map((f) => `<li style="display:flex;gap:10px;line-height:1.5">${tick(color)}<span>${f}</span></li>`).join("")}</ul>`;

const pricing: SectionVariant[] = [
  {
    id: "wf27", name: "Plans as postage stamps", description: "Each plan is a postage stamp with perforated edges, turned slightly and leaning toward the mouse, scaling in one by one under rising heading words.",
    html: sec(`background:${surface};color:${text}`, `<div style="text-align:center;max-width:680px;margin:0 auto clamp(40px,6vw,64px)">${kick("Pricing")}${h2("Pick your stamp")}</div>
<div data-stagger="scale" style="${GRID(250, "clamp(24px,3vw,36px)")};max-width:1040px;margin:0 auto">${PLANS.map(([n, p, d, fs], i) => `<div style="rotate:${["-2deg", "1.5deg", "-1deg"][i]}"><div data-tilt data-tilt-max="6" style="${STAMP};background:${i === 1 ? primary : bg};color:${i === 1 ? "#fff" : text};filter:drop-shadow(0 14px 22px rgba(0,0,0,.12))"><div style="border:2px solid ${i === 1 ? "rgba(255,255,255,.4)" : border};padding:24px 22px;display:grid;gap:16px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3 style="margin:0;font-size:20px">${n}</h3><span style="font-size:12px;font-weight:700;letter-spacing:.1em;opacity:.7">[year]</span></div><p style="margin:0;font-size:clamp(44px,5vw,60px);font-weight:800;line-height:1">$${p}<span style="font-size:15px;font-weight:600;opacity:.7"> / month</span></p><p style="margin:0;opacity:.8">${d}</p>${feats(fs, i === 1 ? "#fff" : accent)}<a href="contact.html" style="display:block;text-align:center;padding:12px;border-radius:6px;font-weight:700;text-decoration:none;${i === 1 ? `background:#fff;color:${primary}` : `background:${text};color:${bg}`}">Choose ${n}</a></div></div></div>`).join("")}</div>`),
  },
  {
    id: "wf28", name: "One giant price on a dark band", description: "A single huge price that counts up on a dark band, beside everything included rising in from the left, with a magnetic button.",
    html: sec(`background:${DARK};color:#fff`, `<div style="${GRID(320, "clamp(36px,6vw,88px)")};align-items:center">
<div>${kick("One plan. Everything in.", W1)}<p style="margin:0;font-size:clamp(96px,17vw,220px);font-weight:800;line-height:.85;letter-spacing:-.06em"><span style="font-size:.4em;vertical-align:.9em;letter-spacing:0">$</span><span data-count>49</span></p><p style="margin:14px 0 30px;color:${W1};font-size:18px">per month, billed monthly. Cancel anytime.</p>${btn("Start your free month", "contact.html", true, `background:#fff;color:${primary}`)}</div>
<div>${h2("Everything you need, nothing you don't", "clamp(26px,3vw,38px)", "", "")}<ul data-stagger="left" style="list-style:none;margin:28px 0 0;padding:0;${GRID(200, "14px 28px")}">${["Unlimited projects", "Your own web address", "Bookings and payments", "Friendly human help", "Daily backups", "Every new feature"].map((t) => `<li style="display:flex;gap:12px;padding:14px 0;border-top:1px solid ${WLINE}">${tick("#fff")}<span>${t}</span></li>`).join("")}</ul></div></div>`),
  },
  {
    id: "wf29", name: "Three coloured plan columns", description: "Tall plan columns in three different colours rise in one by one and lift on hover, under a heading whose words rise in.",
    html: sec(`background:${bg};color:${text}`, `<style>.wf29-c>li{transition:translate .35s ease}.wf29-c>li:hover{translate:0 -10px}</style><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:clamp(36px,5vw,56px)">${h2("Honest prices", "clamp(36px,5.6vw,72px)")}<p style="margin:0;max-width:34ch;color:${muted};line-height:1.6">Every plan starts with a free fortnight. No card needed.</p></div>
<ul class="wf29-c" data-stagger="rise" style="list-style:none;margin:0;padding:0;${GRID(250, "16px")}">${PLANS.map(([n, p, d, fs], i) => { const [b, c] = [[TINT, text], [accent, "#fff"], [INK, "#fff"]][i]; return `<li style="min-height:460px;border-radius:28px;padding:30px 28px;display:flex;flex-direction:column;gap:18px;background:${b};color:${c}"><span style="align-self:flex-start;padding:6px 14px;border-radius:999px;border:1px solid currentColor;font-size:13px;font-weight:700">${n}</span><p style="margin:0;font-size:clamp(56px,6vw,80px);font-weight:800;line-height:.9;letter-spacing:-.04em">$${p}</p><p style="margin:0;opacity:.8">${d} Per month.</p>${feats(fs, c === "#fff" ? "#fff" : accent)}<a href="contact.html" style="margin-top:auto;font-weight:800;color:inherit;text-decoration:none;border-top:1px solid currentColor;padding-top:16px;display:flex;justify-content:space-between">Get ${n} <span aria-hidden="true">&rarr;</span></a></li>`; }).join("")}</ul>`),
  },
  {
    id: "wf30", name: "Team size tabs, one price", description: "A short intro rises in beside a card whose segmented tabs switch team sizes, each showing one price and a bar that fills.",
    html: sec(`background:${surface};color:${text}`, `<style>.wf30-t [role=tablist]{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:14px;background:${surface};border:0}.wf30-t [role=tab]{flex:1 1 auto;margin:0;border:0;border-radius:10px;padding:11px 14px;font-weight:700;background:transparent;color:${muted};cursor:pointer}.wf30-t [role=tab][aria-selected=true]{background:${bg};color:${text};box-shadow:0 2px 8px rgba(0,0,0,.08)}</style><div style="${GRID(300, "clamp(36px,6vw,88px)")};align-items:center">
<div data-reveal="rise">${kick("Pricing")}${h2("Pay for the team you have", "clamp(32px,4.6vw,56px)", "", "")}${para("Pick your team size. Grow or shrink at any time and we will adjust the bill to the day.")}</div>
<div class="wf30-t" data-tabs style="background:${bg};border-radius:24px;padding:clamp(20px,3vw,32px);box-shadow:0 24px 50px -30px rgba(0,0,0,.3)"><div role="tablist" aria-label="Team size">${tab("wf30", 1, "1 to 5", true)}${tab("wf30", 2, "6 to 20", false)}${tab("wf30", 3, "21 and up", false)}</div>
${[["$29", "Up to five people", "30"], ["$79", "Up to twenty people", "65"], ["$149", "As many as you need", "100"]].map(([p, l, w], i) => panel("wf30", i + 1, `<p style="margin:0;font-size:clamp(52px,6vw,76px);font-weight:800;line-height:1;letter-spacing:-.03em">${p}<span style="font-size:16px;font-weight:600;color:${muted}"> / month</span></p><p style="margin:10px 0 18px;color:${muted}">${l}, every feature included.</p><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:8px"><span>Storage included</span><b>${w === "100" ? "Unlimited" : `${w} GB`}</b></div><div class="ui-bar"><span class="ui-bar-fill" style="--w:${w}%" data-bar="${w}"></span></div><div style="margin-top:24px">${btn("Start free", "contact.html", false, "width:100%;justify-content:center;box-sizing:border-box")}</div>`)).join("")}</div></div>`),
  },
  {
    id: "wf31", name: "Plan rows with round photos", description: "Plans as ruled rows, each with a round photo uncovered in a circle, a short line and a big price, under rising heading words.",
    html: sec(`background:${bg};color:${text}`, `<div style="max-width:760px;margin-bottom:clamp(32px,5vw,48px)">${kick("Sessions and prices")}${h2("Choose how you'd like to work with us", "clamp(30px,4.4vw,54px)")}</div>
<ul style="list-style:none;margin:0;padding:0;border-top:1px solid ${border}">${[["Single session", "One hour, one focus. Good for a first try.", "$60"], ["Pack of five", "Five sessions to use within three months.", "$270"], ["Monthly plan", "Weekly sessions and messages in between.", "$199"], ["Group class", "Up to eight people, every Saturday morning.", "$18"]].map(([t, d, p]) => `<li style="display:flex;flex-wrap:wrap;align-items:center;gap:16px 26px;padding:24px 0;border-bottom:1px solid ${border}">${pic("flex:none;width:84px;height:84px;border-radius:50%", ' data-mask="circle"')}<div style="flex:1 1 220px"><h3 style="margin:0 0 4px;font-size:clamp(20px,2vw,24px)">${t}</h3><p style="margin:0;color:${muted}">${d}</p></div><p style="margin:0;font-size:clamp(28px,3vw,38px);font-weight:800;color:${primary}">${p}</p><a href="contact.html" style="padding:11px 20px;border-radius:999px;border:1px solid ${border};color:${text};font-weight:700;text-decoration:none">Book</a></li>`).join("")}</ul>`),
  },
  {
    id: "wf32", name: "One usage bar with price marks", description: "A single long bar fills to show where most people land, with three price marks below that count up, under a fading heading.",
    html: sec(`background:${TINT};color:${text}`, `<div data-reveal="fade" style="text-align:center;max-width:680px;margin:0 auto clamp(36px,5vw,56px)">${kick("Pay as you grow")}${h2("Only pay for what you use", "clamp(32px,4.6vw,58px)", "", "")}</div>
<div style="background:${bg};border-radius:28px;padding:clamp(26px,4vw,48px);box-shadow:0 24px 50px -32px rgba(0,0,0,.3)"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px"><b>Bookings a month</b><span style="color:${muted}">Most people land around here</span></div>
<div class="ui-bar" style="height:14px"><span class="ui-bar-fill" style="--w:62%" data-bar="62"></span></div>
<div style="${GRID(180, "20px")};margin-top:30px">${[["Up to 100", "0", "Free forever"], ["Up to 1,000", "24", "per month"], ["Unlimited", "59", "per month"]].map(([l, p, n], i) => `<div style="padding-top:16px;border-top:3px solid ${i === 1 ? primary : border}"><p style="margin:0;color:${muted};font-weight:600">${l}</p><p style="margin:6px 0 2px;font-size:clamp(38px,4.4vw,54px);font-weight:800;line-height:1">$<span data-count>${p}</span></p><p style="margin:0;color:${muted};font-size:14px">${n}</p></div>`).join("")}</div>
<div style="margin-top:30px;display:flex;flex-wrap:wrap;gap:16px;align-items:center">${btn("Start free", "contact.html")}<span style="color:${muted}">No card needed to try.</span></div></div>`),
  },
  {
    id: "wf33", name: "Glass plans on drifting colour", description: "Frosted plan cards on a dark band with drifting colour, a light following the mouse across them, under heading words that rise in.",
    html: sec(`background:${DARK};color:#fff`, `<div style="text-align:center;max-width:700px;margin:0 auto clamp(40px,6vw,64px)">${kick("Plans", W1)}${h2("Room to grow at every stage", "clamp(32px,4.8vw,60px)")}</div>
<div data-spotlight style="${GRID(260, "18px")};align-items:center">${PLANS.map(([n, p, d, fs], i) => `<div style="border-radius:24px;padding:${i === 1 ? "40px 30px" : "30px"};display:grid;gap:16px;${i === 1 ? `background:${bg};color:${text}` : `background:rgba(255,255,255,.07);border:1px solid ${WLINE};-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)`}"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3 style="margin:0;font-size:19px">${n}</h3>${i === 1 ? `<span style="padding:5px 12px;border-radius:999px;background:${accent};color:#fff;font-size:12px;font-weight:700">Most chosen</span>` : ""}</div><p style="margin:0;font-size:clamp(44px,5vw,58px);font-weight:800;line-height:1">$${p}<span style="font-size:15px;font-weight:500;opacity:.7"> / mo</span></p><p style="margin:0;opacity:.78">${d}</p>${feats(fs, i === 1 ? accent : "#fff")}<a href="contact.html" style="display:block;text-align:center;padding:13px;border-radius:12px;font-weight:700;text-decoration:none;${i === 1 ? `background:${primary};color:#fff` : `border:1px solid ${WLINE};color:#fff`}">Choose ${n}</a></div>`).join("")}</div>`, " data-mesh"),
  },
  {
    id: "wf34", name: "Price as a receipt", description: "A paper receipt with dotted lines and a scalloped edge leans toward the mouse, its total counting up, beside heading words that rise in.",
    html: sec(`background:${surface};color:${text}`, `<div style="${GRID(300, "clamp(40px,7vw,96px)")};align-items:center">
<div>${kick("No hidden extras")}${h2("Here's exactly what you pay")}${para("Every line on the bill, written out before you say yes. The price you see is the price you pay.")}<div style="margin-top:30px">${btn("Get my own quote", "contact.html", true)}</div></div>
<div data-tilt data-tilt-max="7" style="max-width:360px;width:100%;margin:0 auto;rotate:2deg;filter:drop-shadow(0 24px 30px rgba(0,0,0,.16))"><div style="background:${bg};padding:30px 28px 22px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px">
<p style="margin:0;text-align:center;font-weight:800;letter-spacing:.2em;text-transform:uppercase">[Name]</p><p style="margin:4px 0 20px;text-align:center;color:${muted};font-size:12px">[street, city]</p>
${[["Monthly plan", "$39.00"], ["Setup", "$0.00"], ["Support", "$0.00"], ["Moving your files", "$0.00"], ["Tax (est.)", "$7.80"]].map(([l, v]) => `<p style="margin:0;display:flex;gap:8px;padding:6px 0"><span>${l}</span><span aria-hidden="true" style="flex:1;border-bottom:1px dotted ${border};translate:0 -4px"></span><span>${v}</span></p>`).join("")}
<p style="margin:16px 0 0;padding-top:14px;border-top:2px dashed ${text};display:flex;justify-content:space-between;font-size:20px;font-weight:800"><span>Total</span><span>$<span data-count>46</span>.80</span></p><p style="margin:14px 0 0;text-align:center;color:${muted};font-size:12px">Thank you. See you soon.</p></div>
<div aria-hidden="true" style="height:12px;background:radial-gradient(circle at 10px 12px,transparent 8px,${bg} 8.5px) 0 0/20px 12px repeat-x"></div></div></div>`),
  },
  {
    id: "wf35", name: "Prices in big circles", description: "Three plans set in large overlapping circles that scale in one by one, the middle one larger and coloured with a magnetic button.",
    html: sec(`background:${bg};color:${text}`, `<div data-reveal="rise" style="text-align:center;max-width:640px;margin:0 auto clamp(36px,5vw,56px)">${kick("Memberships")}${h2("Find your circle", "clamp(34px,5vw,62px)", "", "")}</div>
<div data-stagger="scale" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px">${[["Visitor", "$12", "per visit", false], ["Member", "$45", "per month", true], ["Family", "$80", "per month", false]].map(([n, p, u, f]) => `<div style="width:${f ? "clamp(250px,30vw,340px)" : "clamp(220px,24vw,280px)"};aspect-ratio:1;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box;${f ? `background:${primary};color:#fff;position:relative;z-index:1;box-shadow:0 30px 60px -24px color-mix(in srgb, ${primary} 60%, transparent)` : `background:${surface};color:${text};border:1px solid ${border}`}"><h3 style="margin:0 0 6px;font-size:18px">${n}</h3><p style="margin:0;font-size:clamp(44px,5vw,64px);font-weight:800;line-height:1">${p}</p><p style="margin:4px 0 16px;opacity:.75">${u}</p>${f ? btn("Join now", "contact.html", true, `background:#fff;color:${primary};padding:12px 22px`) : line("Choose", "contact.html")}</div>`).join("")}</div>`),
  },
  {
    id: "wf36", name: "Two plans under a word band", description: "A moving band of promises runs between two rules, then a light plan slides in from the left and a dark plan from the right.",
    html: `<section style="padding:${PAD};background:${bg};color:${text};overflow:hidden"><div style="max-width:1100px;margin:0 auto;text-align:center">${kick("Pricing")}${h2("Two plans. That's it.", "clamp(36px,5.6vw,70px)")}</div>
<div data-marquee style="margin:clamp(32px,5vw,48px) 0;border-top:1px solid ${text};border-bottom:1px solid ${text};padding:14px 0;font-weight:700;font-size:clamp(16px,1.8vw,20px)"><div class="marquee-track">${["No setup fees", "Cancel anytime", "Free first month", "Real human help", "Keep your data"].map((t) => `<span style="padding:0 26px">${t}</span><span aria-hidden="true" style="color:${accent}">&#9679;</span>`).join("")}</div></div>
<div style="max-width:1000px;margin:0 auto;${GRID(300, "18px")}">
<div data-reveal="left" style="border:1px solid ${border};border-radius:20px;padding:clamp(28px,4vw,44px);display:grid;gap:18px"><h3 style="margin:0;font-size:22px">Personal</h3><p style="margin:0;font-size:clamp(48px,5.6vw,68px);font-weight:800;line-height:1">$15<span style="font-size:16px;font-weight:500;color:${muted}"> / month</span></p>${feats(["Everything for one person", "Up to 20 projects", "Email help"])}${line("Choose Personal", "contact.html")}</div>
<div data-reveal="right" data-delay="120" style="background:${INK};color:#fff;border-radius:20px;padding:clamp(28px,4vw,44px);display:grid;gap:18px"><h3 style="margin:0;font-size:22px">Business</h3><p style="margin:0;font-size:clamp(48px,5.6vw,68px);font-weight:800;line-height:1">$45<span style="font-size:16px;font-weight:500;color:${W1}"> / month</span></p>${feats(["Everything in Personal", "Unlimited projects and people", "Phone help, same day"], "#fff")}${line("Choose Business", "contact.html", "#fff")}</div></div></section>`,
  },
];

/* ---------------------------------------------------------------- next */
const next: SectionVariant[] = [
  {
    id: "wf37", name: "Three arched doors", description: "Three tall arched photos like doorways, each uncovered from the bottom up and leading to a different next step, under rising heading words.",
    html: sec(`background:${TINT};color:${text}`, `<div style="text-align:center;max-width:700px;margin:0 auto clamp(40px,6vw,64px)">${kick("Your next step")}${h2("Which door is yours?")}</div>
<div style="${GRID(240, "clamp(18px,3vw,32px)")}">${[["Come for a visit", "See the place and meet the people.", "contact.html"], ["Join a group", "Find a few friends with the same interests.", "services.html"], ["Lend a hand", "Give an hour a week and make a difference.", "about.html"]].map(([t, d, h], i) => `<a href="${h}" style="display:block;color:${text};text-decoration:none;text-align:center">${pic(`aspect-ratio:3/4.2;border-radius:999px 999px 14px 14px;border:8px solid ${bg}`, ` data-mask="up" data-delay="${i * 120}"`)}<h3 style="margin:20px 0 6px;font-size:clamp(22px,2.2vw,28px)">${t}</h3><p style="margin:0 0 12px;color:${muted}">${d}</p><span style="font-weight:700;color:${primary}">Open this door &rarr;</span></a>`).join("")}</div>`),
  },
  {
    id: "wf38", name: "Huge link rows with arrows", description: "Next steps as huge ruled link rows entering from the left in turn, each arrow sliding on hover, below a heading that fades in.",
    html: sec(`background:${bg};color:${text}`, `<style>.wf38-r a{transition:background .3s}.wf38-r a:hover{background:${TINT}}.wf38-r .wf38-ar{transition:translate .3s}.wf38-r a:hover .wf38-ar{translate:10px 0}</style><div data-reveal="fade" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:flex-end;margin-bottom:24px">${h2("Where to next?", "clamp(22px,2.4vw,28px)", "font-weight:700", "")}<span style="color:${muted}">Four good places to go from here</span></div>
<ul class="wf38-r" data-stagger="left" style="list-style:none;margin:0;padding:0;border-top:2px solid ${text}">${[["Our services", "What we do and how", "services.html"], ["Meet the team", "The people behind it all", "about.html"], ["What's on", "Dates for your diary", "events.html"], ["Say hello", "[phone number]", "contact.html"]].map(([t, d, h]) => `<li style="border-bottom:1px solid ${border}"><a href="${h}" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 24px;padding:clamp(18px,2.6vw,30px) 8px;color:${text};text-decoration:none"><span style="font-size:clamp(32px,6vw,80px);font-weight:800;letter-spacing:-.04em;line-height:1">${t}</span><span style="display:flex;align-items:center;gap:18px;color:${muted}">${d}<span class="wf38-ar" aria-hidden="true" style="display:inline-flex;width:54px;height:54px;border-radius:50%;background:${primary};color:#fff;align-items:center;justify-content:center;font-size:24px">&rarr;</span></span></a></li>`).join("")}</ul>`),
  },
  {
    id: "wf39", name: "Dark close with giant name", description: "A dark closing band whose heading words rise in, link columns that fade in one by one, and a giant brand name rising across the bottom.",
    html: `<section style="padding:clamp(56px,8vw,112px) 24px 0;background:${INK};color:#fff;overflow:hidden"><div style="max-width:1200px;margin:0 auto">
<div style="${GRID(300, "clamp(32px,5vw,64px)")};align-items:end;padding-bottom:clamp(36px,5vw,56px);border-bottom:1px solid ${WLINE}"><div>${h2("Come and see us soon", "clamp(34px,5vw,64px)")}<div style="margin-top:28px">${btn("Plan a visit", "contact.html", false, `background:#fff;color:${INK}`)}</div></div>
<div data-stagger="fade" style="${GRID(150, "24px")}">${[["Visit", ["[street, city]", "Open daily"]], ["Talk", ["[phone number]", "[email address]"]], ["Explore", ["About us", "What's on"]]].map(([t, ls]) => `<div><p style="margin:0 0 10px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:${W1}">${t}</p>${(ls as string[]).map((l) => `<p style="margin:0 0 6px"><a href="${t === "Explore" ? (l === "About us" ? "about.html" : "events.html") : "contact.html"}" style="color:#fff;text-decoration:none">${l}</a></p>`).join("")}</div>`).join("")}</div></div>
<p data-reveal="rise" style="margin:clamp(20px,3vw,36px) 0 0;font-size:clamp(80px,16vw,240px);font-weight:900;letter-spacing:-.06em;line-height:.78;white-space:nowrap;overflow:hidden;color:color-mix(in srgb, #fff 92%, ${primary})">[Name]</p></div></section>`,
  },
  {
    id: "wf40", name: "Map card with directions", description: "A drawn map card with a pin and address that leans toward the mouse, beside heading words rising in and directions that rise step by step.",
    html: sec(`background:${surface};color:${text}`, `<div style="${GRID(300, "clamp(36px,6vw,88px)")};align-items:center">
<div data-tilt data-tilt-max="6" style="position:relative;aspect-ratio:1;max-width:520px;width:100%;margin:0 auto;border-radius:28px;overflow:hidden;background-color:${bg};background-image:repeating-linear-gradient(0deg,transparent 0 46px,${border} 46px 47px),repeating-linear-gradient(90deg,transparent 0 46px,${border} 46px 47px);border:1px solid ${border}">
<div aria-hidden="true" style="position:absolute;left:-10%;top:58%;width:120%;height:22px;background:color-mix(in srgb, ${accent} 30%, ${bg});rotate:-16deg"></div><div aria-hidden="true" style="position:absolute;left:38%;top:-10%;width:16px;height:120%;background:color-mix(in srgb, ${primary} 22%, ${bg});rotate:8deg"></div><div aria-hidden="true" style="position:absolute;right:10%;top:12%;width:28%;height:22%;border-radius:18px;background:color-mix(in srgb, ${primary} 12%, ${bg})"></div>
<div aria-hidden="true" style="position:absolute;left:44%;top:40%;width:44px;height:44px;border-radius:50% 50% 50% 0;rotate:-45deg;background:${primary};box-shadow:0 0 0 10px color-mix(in srgb, ${primary} 22%, transparent)"></div>
<div style="position:absolute;left:16px;right:16px;bottom:16px;background:${bg};border-radius:16px;padding:16px 18px;box-shadow:0 10px 30px -12px rgba(0,0,0,.25)"><b style="display:block">[Name]</b><span style="color:${muted}">[street, city]</span></div></div>
<div>${kick("Finding us")}${h2("Getting here is easy", "clamp(30px,4.4vw,54px)")}
<ol data-stagger="rise" style="margin:26px 0 0;padding:0 0 0 22px;display:grid;gap:14px;line-height:1.6">${["Take the main road into town and follow signs for the centre.", "Turn left after the bakery. We are the blue door on the right.", "Free parking behind the building, with step-free access.", "Lost? Call [phone number] and we will guide you in."].map((t) => `<li style="padding-left:6px">${t}</li>`).join("")}</ol>
<div style="margin-top:26px">${line("Get directions", "contact.html")}</div></div></div>`),
  },
  {
    id: "wf41", name: "Pick what brings you here", description: "A friendly question with words rising in, then big choice pills in mixed colours that scale in one by one, and a magnetic button.",
    html: sec(`background:${bg};color:${text}`, `<div style="text-align:center;max-width:760px;margin:0 auto">${kick("Quick question")}${h2("What brings you here today?", "clamp(34px,5.4vw,68px)")}</div>
<div data-stagger="scale" style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;max-width:960px;margin:clamp(32px,5vw,52px) auto 0">${[["I'm new and curious", "about.html", `background:${primary};color:#fff`], ["I want to book", "contact.html", `background:${TINT};color:${text}`], ["I'm looking for events", "events.html", `background:${bg};color:${text};border:2px solid ${text}`], ["I have a question", "contact.html", `background:color-mix(in srgb, ${accent} 18%, ${bg});color:${text}`], ["Just browsing", "services.html", `background:${surface};color:${text}`]].map(([t, h, s], i) => `<a href="${h}" style="padding:${i % 2 ? "16px 26px" : "20px 32px"};border-radius:999px;font-size:clamp(17px,1.8vw,22px);font-weight:700;text-decoration:none;${s}">${t}</a>`).join("")}</div>
<div style="text-align:center;margin-top:clamp(32px,5vw,52px)"><p style="margin:0 0 16px;color:${muted}">Not sure? Talk to us at [phone number].</p>${btn("Get in touch", "contact.html", true)}</div>`),
  },
  {
    id: "wf42", name: "Sticky heading with link cards", description: "A heading that stays put while you scroll and slides in from the left, beside link cards with small photos entering from the right in turn.",
    html: sec(`background:${CREAM};color:${text}`, `<div style="${GRID(300, "clamp(32px,6vw,88px)")};align-items:start">
<div data-reveal="left" style="position:sticky;top:96px">${kick("Keep going")}${h2("A few good next steps", "clamp(32px,4.6vw,58px)", "", "")}${para("Pick whichever feels right. There is no wrong place to start.")}</div>
<ul data-stagger="right" style="list-style:none;margin:0;padding:0;display:grid;gap:14px">${[["Read our story", "How it all started in [year].", "about.html"], ["See what we offer", "Services, prices and what to expect.", "services.html"], ["Browse upcoming dates", "Workshops, open days and more.", "events.html"], ["Read the journal", "Notes, news and handy tips.", "blog.html"], ["Talk to a person", "[phone number] or [email address].", "contact.html"]].map(([t, d, h]) => `<li><a href="${h}" style="display:flex;align-items:center;gap:18px;padding:14px;border-radius:18px;background:${bg};color:${text};text-decoration:none;border:1px solid ${border}">${pic("flex:none;width:88px;height:88px;border-radius:12px")}<span style="flex:1;min-width:0"><b style="display:block;font-size:19px">${t}</b><span style="color:${muted}">${d}</span></span><span aria-hidden="true" style="flex:none;font-size:22px;color:${primary};padding-right:6px">&rarr;</span></a></li>`).join("")}</ul></div>`),
  },
];

/* ---------------------------------------------------------------- promote */
const promote: SectionVariant[] = [
  {
    id: "wf43", name: "Coupon with a cut line", description: "A dashed-edge coupon with a counting discount and a code box, leaning toward the mouse, under heading words that rise in.",
    html: sec(`background:${surface};color:${text}`, `<div style="text-align:center;margin-bottom:clamp(32px,5vw,48px)">${h2("A little welcome gift", "clamp(32px,4.6vw,56px)")}</div>
<div data-tilt data-tilt-max="4" style="max-width:900px;margin:0 auto;display:flex;flex-wrap:wrap;border:2px dashed ${text};border-radius:18px;padding:10px;background:${bg}">
<div style="flex:1 1 260px;background:${primary};color:#fff;border-radius:10px;padding:clamp(24px,4vw,40px);display:flex;flex-direction:column;justify-content:center"><p style="margin:0;font-size:14px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.85">New customers</p><p style="margin:6px 0 0;font-size:clamp(72px,11vw,140px);font-weight:900;line-height:.9;letter-spacing:-.05em"><span data-count>20</span>%</p><p style="margin:6px 0 0;font-size:20px;font-weight:700">off your first order</p></div>
<div style="flex:1 1 280px;padding:clamp(22px,4vw,40px);border-left:2px dashed ${border};display:flex;flex-direction:column;gap:16px;justify-content:center"><p style="margin:0;color:${muted}">Use this code at checkout or show it in store.</p><p style="margin:0;padding:14px;border:2px dashed ${primary};border-radius:10px;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:clamp(22px,3vw,30px);font-weight:800;letter-spacing:.14em;color:${primary}">WELCOME20</p><p style="margin:0;font-size:13px;color:${muted}">Valid until the end of [year]. One per person.</p>${btn("Shop now", "services.html", false, "align-self:flex-start")}</div></div>`),
  },
  {
    id: "wf44", name: "Photo grid around a handle", description: "A tight grid of square photos with a coloured handle tile in the middle, fading in one by one, above a moving band of hashtags.",
    html: `<section style="padding:clamp(56px,8vw,112px) 0 0;background:${bg};color:${text};overflow:hidden"><div style="max-width:1100px;margin:0 auto;padding:0 24px">
<div data-stagger="fade" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:6px">${pic("aspect-ratio:1")}${pic("aspect-ratio:1")}${pic("aspect-ratio:1")}<a href="#" style="aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:${primary};color:#fff;text-decoration:none;text-align:center;padding:12px"><span style="font-size:13px;opacity:.85">Follow along</span><h2 style="margin:0;font-size:clamp(18px,2vw,24px);line-height:1.15;overflow-wrap:anywhere;color:#fff">@[Name]</h2></a>${pic("aspect-ratio:1")}${pic("aspect-ratio:1")}${pic("aspect-ratio:1")}${pic("aspect-ratio:1")}</div></div>
<div data-marquee style="margin-top:clamp(36px,5vw,56px);background:${TINT};padding:22px 0;font-size:clamp(22px,3vw,38px);font-weight:800;letter-spacing:-.02em"><div class="marquee-track">${["#behindthescenes", "#newin", "#ourcommunity", "#madewithcare", "#seeyousoon"].map((t, i) => `<span style="padding:0 28px;color:${i % 2 ? accent : text}">${t}</span>`).join("")}</div></div></section>`,
  },
  {
    id: "wf45", name: "Sign-up written as a sentence", description: "A newsletter form written as one big sentence with fill-in blanks, rising into view under heading words that rise in one by one.",
    html: sec(`background:${CREAM};color:${text}`, `<div style="max-width:980px">${kick("The newsletter")}${h2("Good news, now and then", "clamp(32px,4.6vw,56px)")}
<form data-reveal="rise" action="contact.html" method="post" style="margin-top:clamp(28px,4vw,44px);font-size:clamp(24px,3.6vw,44px);font-weight:700;line-height:1.7;letter-spacing:-.01em">Hi, I'm <label>${hidden("Your name")}<input name="name" placeholder="your name" style="font:inherit;color:${primary};background:transparent;border:0;border-bottom:3px solid ${primary};width:min(260px,70vw);padding:0 4px"></label> and I'd like the <label>${hidden("How often")}<select name="often" style="font:inherit;color:${primary};background:transparent;border:0;border-bottom:3px solid ${primary};max-width:100%"><option>monthly letter</option><option>weekly notes</option><option>big news only</option></select></label> sent to <label>${hidden("Your email")}<input type="email" name="email" required placeholder="you@example.com" style="font:inherit;color:${primary};background:transparent;border:0;border-bottom:3px solid ${primary};width:min(340px,80vw);padding:0 4px"></label>.
<div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;font-size:16px;font-weight:500"><button type="submit" style="padding:15px 28px;border-radius:999px;border:0;background:${text};color:${bg};font:inherit;font-weight:700;cursor:pointer">Sign me up</button><span style="color:${muted}">No spam. Leave anytime.</span></div></form></div>`),
  },
  {
    id: "wf46", name: "Bring a friend, two circles", description: "Two round portraits uncovered in circles and joined by a looping dashed line, with the offer rising in between and a magnetic button.",
    html: sec(`background:${TINT};color:${text}`, `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(20px,4vw,48px);position:relative">
<svg aria-hidden="true" viewBox="0 0 1000 200" preserveAspectRatio="none" style="position:absolute;left:5%;width:90%;top:50%;height:160px;translate:0 -50%;opacity:.5"><path d="M20 120 C 200 -20, 360 220, 500 100 S 800 -10, 980 110" fill="none" stroke="${primary}" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round"/></svg>
${face("position:relative;flex:none;width:clamp(140px,18vw,220px);aspect-ratio:1;border-radius:50%;border:6px solid " + bg, ' data-mask="circle"')}
<div data-reveal="rise" style="position:relative;flex:1 1 300px;max-width:460px;text-align:center;background:${bg};border-radius:24px;padding:clamp(24px,4vw,40px)">${kick("Refer a friend")}${h2("Bring a friend, both get a month free", "clamp(26px,3.4vw,40px)", "", "")}${para("Share your link. When they join, you both get your next month on us.", muted, "margin-left:auto;margin-right:auto")}<div style="margin-top:24px">${btn("Get my link", "contact.html", true)}</div></div>
${face("position:relative;flex:none;width:clamp(140px,18vw,220px);aspect-ratio:1;border-radius:50%;border:6px solid " + bg, ' data-mask="circle"')}</div>`),
  },
  {
    id: "wf47", name: "Gift card with amounts", description: "A gift card that leans toward the mouse beside amount choices rising in one by one, with a magnetic buy button.",
    html: sec(`background:${bg};color:${text}`, `<div style="${GRID(300, "clamp(40px,7vw,96px)")};align-items:center">
<div data-tilt data-tilt-max="12" style="max-width:420px;width:100%;margin:0 auto;aspect-ratio:1.586;border-radius:22px;padding:clamp(20px,3vw,30px);box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;color:#fff;background:linear-gradient(135deg,${primary},color-mix(in srgb, ${accent} 70%, #0b0f14));box-shadow:0 30px 60px -24px rgba(0,0,0,.45);position:relative;overflow:hidden"><span aria-hidden="true" style="position:absolute;right:-60px;top:-60px;width:200px;height:200px;border-radius:50%;border:28px solid rgba(255,255,255,.12)"></span><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">[Name]</b><span style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;opacity:.8">Gift card</span></div><div><span aria-hidden="true" style="display:block;width:46px;height:34px;border-radius:7px;background:rgba(255,255,255,.35);margin-bottom:14px"></span><p style="margin:0;font-size:clamp(30px,4vw,44px);font-weight:800">$50</p></div></div>
<div>${kick("Gift cards")}${h2("Give them something they'll love", "clamp(30px,4.4vw,52px)", "", "")}${para("Sent by email in seconds, or printed in a card. Good for a whole year.")}
<ul data-stagger="rise" style="list-style:none;margin:26px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px">${["$25", "$50", "$100", "$200", "Your amount"].map((a, i) => `<li><a href="contact.html" style="display:inline-block;padding:12px 20px;border-radius:12px;font-weight:800;text-decoration:none;${i === 1 ? `background:${primary};color:#fff` : `border:1px solid ${border};color:${text}`}">${a}</a></li>`).join("")}</ul>
<div style="margin-top:28px">${btn("Buy a gift card", "contact.html", true)}</div></div></div>`),
  },
  {
    id: "wf48", name: "Event poster", description: "A tall turned event poster with a photo uncovered from the top and a date that counts up, beside the details sliding in from the right.",
    html: sec(`background:${surface};color:${text}`, `<div style="${GRID(300, "clamp(40px,7vw,96px)")};align-items:center">
<div style="max-width:380px;width:100%;margin:0 auto;rotate:-3deg;background:${accent};color:#fff;padding:18px 18px 24px;box-shadow:0 30px 50px -24px rgba(0,0,0,.4)">${pic("aspect-ratio:4/4.4", ' data-mask="down"')}<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:16px"><p style="margin:0;font-size:clamp(72px,10vw,112px);font-weight:900;line-height:.8;letter-spacing:-.05em"><span data-count>14</span></p><p style="margin:0;text-align:right;font-weight:800;text-transform:uppercase;letter-spacing:.08em;line-height:1.3">June<br>[year]<br>7pm</p></div><p style="margin:14px 0 0;padding-top:12px;border-top:2px solid rgba(255,255,255,.5);font-size:22px;font-weight:800;text-transform:uppercase;letter-spacing:.02em">Summer open night</p></div>
<div data-reveal="right">${kick("Save the date")}${h2("An evening to remember", "clamp(32px,4.6vw,58px)", "", "")}${para("Live music, good food and the whole team in one place. Bring friends, bring family, bring an appetite.")}
<dl style="margin:26px 0 0;display:grid;grid-template-columns:auto 1fr;gap:10px 22px"><dt style="font-weight:800">Where</dt><dd style="margin:0;color:${muted}">[street, city]</dd><dt style="font-weight:800">Tickets</dt><dd style="margin:0;color:${muted}">Free, but please book</dd><dt style="font-weight:800">Questions</dt><dd style="margin:0;color:${muted}">[phone number]</dd></dl>
<div style="margin-top:28px;display:flex;flex-wrap:wrap;gap:16px;align-items:center">${btn("Book a free ticket", "events.html")}${line("All events", "events.html")}</div></div></div>`),
  },
  {
    id: "wf49", name: "What's new card carousel", description: "Announcement cards with a photo, tag and date slide along on their own under a heading whose words rise in one by one.",
    html: sec(`background:${bg};color:${text}`, `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:32px"><div>${kick("Fresh this season")}${h2("What's new", "clamp(36px,5.6vw,72px)")}</div>${line("See everything", "blog.html")}</div>
<div class="ui-carousel" data-carousel="auto" aria-label="New announcements" style="--carousel-item:min(340px,85%)"><ul class="ui-carousel-track">${[["New", "Longer opening hours", "We now stay open until 8pm on Thursdays."], ["Offer", "Half price on Mondays", "All day, every Monday this month."], ["Event", "Workshop weekend", "Two days of hands-on sessions for all levels."], ["News", "A second location", "Find us soon at [street, city]."], ["New", "Online booking", "Book any time, day or night, in a few taps."]].map(([tg, t, d], i) => `<li><a href="blog.html" style="display:block;height:100%;color:${text};text-decoration:none;background:${surface};border-radius:20px;overflow:hidden">${pic("aspect-ratio:16/10")}<div style="padding:20px 22px 24px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="padding:4px 12px;border-radius:999px;font-size:12px;font-weight:800;background:${i % 2 ? accent : primary};color:#fff">${tg}</span><span style="font-size:13px;color:${muted}">[year]</span></div><h3 style="margin:0 0 6px;font-size:21px">${t}</h3><p style="margin:0;color:${muted};line-height:1.55">${d}</p></div></a></li>`).join("")}</ul></div>`),
  },
  {
    id: "wf50", name: "Member perks on drifting colour", description: "A dark band with drifting colour holding perk tiles that catch a light following the mouse, each with a number that counts up.",
    html: sec(`background:${DARK};color:#fff`, `<div style="${GRID(300, "24px")};align-items:end;margin-bottom:clamp(36px,5vw,56px)"><div>${kick("Membership", W1)}${h2("Members get more", "clamp(36px,5.6vw,72px)", "", "")}</div><div style="justify-self:start">${para("Join for free and the perks start the same day.", W1, "margin-top:0")}<div style="margin-top:20px">${btn("Join free", "contact.html", false, `background:#fff;color:${primary}`)}</div></div></div>
<div data-spotlight style="${GRID(220, "14px")}">${[["10", "%", "off every visit"], ["2", "x", "points on weekends"], ["1", "", "free guest pass a month"], ["48", "h", "early access to events"]].map(([n, u, l], i) => `<div style="border-radius:${i % 2 ? "8px" : "22px"};padding:28px 24px;background:rgba(255,255,255,.07);border:1px solid ${WLINE}"><p style="margin:0;font-size:clamp(48px,5.6vw,72px);font-weight:800;line-height:1;letter-spacing:-.03em"><span data-count>${n}</span>${u}</p><p style="margin:12px 0 0;color:${W1};font-size:17px">${l}</p></div>`).join("")}</div>`, " data-mesh"),
  },
];

export const PACK_F: Record<string, SectionVariant[]> = { cta, how, faq, pricing, next, promote };
