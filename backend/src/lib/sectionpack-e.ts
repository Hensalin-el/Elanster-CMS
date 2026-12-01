import type { SectionVariant } from "./sections";
/* Pack E: animated, visibly different features, testimonials, contact, events, news and resume designs, each driven by the motion kit's data attributes. */

const V = (name: string, fallback: string) => `var(--${name}, ${fallback})`;
const bg = V("background", "#fff"), surface = V("surface", "#f6f6f6"), text = V("text", "#101828"), muted = V("muted", "#667085"),
  border = V("border", "#e4e7ec"), primary = V("primary", "#2563eb"), accent = V("accent", "#2563eb");
const DARK = `color-mix(in srgb, ${primary} 22%, #0b0f14)`;
const INK = `color-mix(in srgb, ${text} 88%, ${primary})`;
const TINT = `color-mix(in srgb, ${primary} 8%, ${bg})`;
const ATINT = `color-mix(in srgb, ${accent} 16%, ${bg})`;
const PIC = `color-mix(in srgb, ${primary} 16%, ${surface})`;
const PAD = "padding:clamp(56px,8vw,112px) 24px";
const W1 = "rgba(255,255,255,.74)", WLINE = "rgba(255,255,255,.18)";
const AUTO = (min: number) => `grid-template-columns:repeat(auto-fit,minmax(min(100%,${min}px),1fr))`;

/** One section with the standard padding and a centred wrapper. `attrs` go on the section tag. */
const sec = (style: string, inner: string, max = 1200, attrs = "") =>
  `<section${attrs ? " " + attrs : ""} style="${PAD};${style}">\n  <div style="max-width:${max}px;margin:0 auto">${inner}</div>\n</section>`;
/** The exact placeholder picture pattern the CMS fills; motion attributes go after the style. */
const pic = (css: string, extra = "", label = "picture") =>
  `<div role="img" aria-label="Placeholder ${label}" style="background:${PIC};${css}"${extra ? " " + extra : ""}></div>`;
const kick = (t: string, css = "") => `<p style="margin:0 0 14px;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${accent};${css}">${t}</p>`;
const h2w = (t: string, css = "") => `<h2 data-words style="margin:0;font-size:clamp(30px,4.6vw,56px);line-height:1.05;letter-spacing:-.02em;${css}">${t}</h2>`;
const h2p = (t: string, css = "") => `<h2 style="margin:0;font-size:clamp(28px,4vw,48px);line-height:1.08;letter-spacing:-.015em;${css}">${t}</h2>`;
const btn = (label: string, href: string, css = "", extra = "") =>
  `<a href="${href}"${extra ? " " + extra : ""} style="display:inline-flex;align-items:center;gap:8px;padding:14px 26px;border-radius:999px;background:${primary};color:#fff;text-decoration:none;font-weight:600;${css}">${label}</a>`;
const link = (label: string, href: string, color = primary) =>
  `<a href="${href}" style="color:${color};font-weight:600;text-decoration:none;border-bottom:1px solid currentColor;padding-bottom:2px">${label}</a>`;
const lede = (t: string, css = "") => `<p style="margin:16px 0 0;color:${muted};font-size:clamp(16px,1.4vw,18px);line-height:1.6;max-width:560px;${css}">${t}</p>`;
const tab = (id: string, n: number, label: string, on: boolean) =>
  `<button type="button" role="tab" id="${id}-t${n}" aria-controls="${id}-p${n}" aria-selected="${on ? "true" : "false"}">${label}</button>`;
const panel = (id: string, n: number, inner: string, css = "") => `<div role="tabpanel" id="${id}-p${n}" aria-labelledby="${id}-t${n}" style="padding-top:28px;${css}">${inner}</div>`;
const pillTabs = (cls: string) => `<style>.${cls} [role=tablist]{border:0;gap:8px;flex-wrap:wrap}.${cls} [role=tab]{border:1px solid ${border};border-radius:999px;margin:0;padding:9px 18px;color:${text}}.${cls} [role=tab][aria-selected=true]{background:${primary};border-color:transparent;color:#fff}</style>`;
const inputCss = (dark: boolean) => dark
  ? `padding:13px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:inherit`
  : `padding:13px 14px;border-radius:12px;border:1px solid ${border};background:${bg};color:${text};font:inherit`;
const field = (label: string, input: string, dark = false) =>
  `<label style="display:grid;gap:6px;font-size:14px;font-weight:600;${dark ? "color:rgba(255,255,255,.9)" : ""}">${label}${input}</label>`;
/** Postage-stamp edge: holes only along the edges plus a solid middle (two mask layers). */
const STAMP = (s = 9) => {
  const m = `radial-gradient(var(--s),#0000 97%,#000) round calc(-1.5*var(--s)) calc(-1.5*var(--s))/calc(3*var(--s)) calc(3*var(--s)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3*var(--s)) calc(100% - 3*var(--s))`;
  return `--s:${s}px;padding:calc(2*var(--s));-webkit-mask:${m};mask:${m}`;
};
/** A thick looping decorative line, drawn behind or across a row. */
const loop = (color: string, css: string, d = "M-20 220 C 180 40, 320 40, 360 150 S 260 290, 470 210 S 760 20, 820 140 S 760 280, 960 190 S 1150 60, 1230 120") =>
  `<svg aria-hidden="true" viewBox="0 0 1200 300" preserveAspectRatio="none" style="position:absolute;pointer-events:none;${css}"><path d="${d}" style="fill:none;stroke:${color};stroke-width:14;stroke-linecap:round"/></svg>`;
const check = (color = primary) => `<svg aria-hidden="true" viewBox="0 0 24 24" style="flex:none;width:22px;height:22px"><circle cx="12" cy="12" r="11" style="fill:color-mix(in srgb, ${color} 14%, transparent)"/><path d="M7 12.5l3.2 3.2L17 9" style="fill:none;stroke:${color};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round"/></svg>`;
const stars = (color = accent) => `<span aria-label="5 out of 5 stars" style="color:${color};letter-spacing:3px;font-size:15px">★★★★★</span>`;

/* ---------------------------------------------------------------- features */
const FEATURES: SectionVariant[] = [
  { id: "we1", name: "Offset colour cards, looping line", description: "Four service cards in four different colours, each set a little higher or lower and slightly turned, with a thick looping line crossing them; the cards rise in turn and lean toward the mouse.", html: sec(`background:${bg};color:${text};overflow:hidden`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:clamp(36px,5vw,64px)">
      <div>${kick("What we do")}${h2w("Four things we do really well")}</div>${link("All services →", "services.html")}</div>
    <div style="position:relative">
      ${loop(accent, "inset:8% -4% auto;width:108%;height:80%;z-index:2;opacity:.32")}
      <div data-stagger="rise" style="display:grid;${AUTO(230)};gap:22px;position:relative;z-index:1">
        ${[["01", "Planning", "We map the job with you before anything starts, so there are no surprises.", primary, "#fff", "-2deg", "0 0"],
          ["02", "Making", "Skilled hands, good materials and a clear timeline you can follow.", INK, "#fff", "1.5deg", "0 26px"],
          ["03", "Checking", "Every detail is reviewed twice before we call it finished.", ATINT, text, "-1deg", "0 -8px"],
          ["04", "Looking after", "A year of free check-ups and a real person to call.", accent, "#fff", "2deg", "0 18px"]].map(([n, t, d, b, c, r, tr]) =>
          `<div data-tilt data-tilt-max="6" style="background:${b};color:${c};border-radius:22px;padding:30px 26px 34px;min-height:280px;display:flex;flex-direction:column;justify-content:space-between;rotate:${r};translate:${tr};box-shadow:0 18px 40px -24px rgba(0,0,0,.4)">
          <span style="font-size:14px;font-weight:700;opacity:.75">${n}</span>
          <div><h3 style="margin:0 0 10px;font-size:26px;letter-spacing:-.01em">${t}</h3><p style="margin:0;line-height:1.55;opacity:.85">${d}</p></div></div>`).join("\n        ")}
      </div>
    </div>`) },

  { id: "we2", name: "Feature cards fanned like a hand", description: "Five feature cards fanned out like playing cards that spread apart on hover; the fan pops in card by card and the main button follows the cursor.", html: sec(`background:${TINT};color:${text};overflow:hidden;text-align:center`, `
    <style>.we2-fan{display:flex;justify-content:center;flex-wrap:wrap;padding:30px 0 10px}.we2-fan>div{margin:0 -26px;transition:translate .35s ease,rotate .35s ease}.we2-fan>div:hover{translate:0 -22px;rotate:0deg!important;z-index:5}@media (max-width:760px){.we2-fan>div{margin:8px;rotate:0deg!important}}</style>
    ${kick("Why people choose us")}${h2w("Pick a card, any card", "max-width:760px;margin:0 auto")}
    ${lede("Five promises we keep on every job, big or small.", "margin:16px auto 0")}
    <div class="we2-fan" data-stagger="scale" style="margin-top:28px">
      ${[["Honest prices", "A fixed quote up front. The price you see is the price you pay.", "-12deg", bg],
        ["On time", "We agree a date and we keep it, or the next visit is on us.", "-6deg", surface],
        ["Local team", "Everyone you meet lives within twenty minutes of you.", "0deg", bg],
        ["Tidy work", "We protect your home and leave it cleaner than we found it.", "6deg", surface],
        ["Real guarantee", "Two years on every job, written down and easy to claim.", "12deg", bg]].map(([t, d, r, b], i) =>
        `<div style="position:relative;width:220px;max-width:100%;min-height:290px;background:${b};border:1px solid ${border};border-radius:18px;padding:24px;text-align:left;rotate:${r};box-shadow:0 20px 40px -26px rgba(0,0,0,.45)">
        <span style="display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:${i === 2 ? primary : TINT};color:${i === 2 ? "#fff" : primary};font-weight:800">${i + 1}</span>
        <h3 style="margin:60px 0 8px;font-size:21px">${t}</h3><p style="margin:0;color:${muted};line-height:1.55;font-size:15px">${d}</p></div>`).join("\n      ")}
    </div>
    <p style="margin:44px 0 0">${btn("Get a free quote", "contact.html", "", "data-magnetic")}</p>`) },

  { id: "we3", name: "Circle photo between two lists", description: "A round photo in the middle that opens like an iris, with three features on each side sliding in from the outer edges.", html: sec(`background:${bg};color:${text}`, `
    <div style="text-align:center;max-width:720px;margin:0 auto clamp(40px,6vw,72px)">${kick("Inside the studio")}${h2w("Everything you need, under one roof")}</div>
    <div style="display:grid;${AUTO(260)};gap:clamp(28px,4vw,56px);align-items:center">
      <ul data-stagger="left" style="list-style:none;margin:0;padding:0;display:grid;gap:34px;text-align:right">
        ${[["Bright rooms", "Large windows and calm colours in every space."], ["Kind teachers", "Trained, patient and happy to answer questions."], ["Small groups", "Never more than eight people per class."]].map(([t, d]) => `<li><h3 style="margin:0 0 6px;font-size:20px">${t}</h3><p style="margin:0;color:${muted};line-height:1.55">${d}</p></li>`).join("")}
      </ul>
      ${pic("aspect-ratio:1/1;border-radius:50%;width:100%;max-width:400px;margin:0 auto;box-shadow:0 0 0 14px " + TINT, 'data-mask="circle"')}
      <ul data-stagger="right" style="list-style:none;margin:0;padding:0;display:grid;gap:34px">
        ${[["Free parking", "Thirty spaces right outside the front door."], ["Easy booking", "Book, move or cancel online in a few taps."], ["Tea and coffee", "Always on, always free, before and after class."]].map(([t, d]) => `<li><h3 style="margin:0 0 6px;font-size:20px">${t}</h3><p style="margin:0;color:${muted};line-height:1.55">${d}</p></li>`).join("")}
      </ul>
    </div>`) },

  { id: "we4", name: "Pill accordion on a dark band", description: "A dark band with drifting colour blobs and six rounded pill rows in two columns that open to explain each service; the pills fade in one after another.", html: sec(`background:${DARK};color:#fff`, `
    <style>.we4-p summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:16px}.we4-p summary::-webkit-details-marker{display:none}.we4-p summary::after{content:"+";font-size:26px;line-height:1;transition:rotate .25s}.we4-p[open] summary::after{rotate:45deg}.we4-p[open]{background:rgba(255,255,255,.12)}</style>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px;align-items:end;margin-bottom:40px">
      <div>${kick("Services", "color:rgba(255,255,255,.7)")}${h2w("Open any service to learn more", "color:#fff;max-width:640px")}</div>
      ${btn("Book a call", "contact.html", `background:#fff;color:${primary}`)}</div>
    <div data-stagger="fade" style="display:grid;${AUTO(340)};gap:14px;align-items:start">
      ${[["Design", "Sketches, mood boards and a plan you can hold in your hand."], ["Build", "A steady team on site every day until the work is done."], ["Repair", "Fast fixes for the small things that get in the way."],
        ["Advice", "An honest hour with an expert, at your place or ours."], ["Upkeep", "Seasonal check-ups so small problems stay small."], ["Aftercare", "A direct line to the people who did the work."]].map(([t, d], i) =>
        `<details class="we4-p" style="border:1px solid ${WLINE};border-radius:999px;padding:18px 28px;transition:background .25s"><summary><span style="display:flex;gap:16px;align-items:baseline"><span style="font-size:13px;color:${W1}">0${i + 1}</span><b style="font-size:20px">${t}</b></span></summary><p style="margin:12px 0 4px;color:${W1};line-height:1.6">${d}</p></details>`).join("\n      ")}
    </div>`, 1200, "data-mesh") },

  { id: "we5", name: "Striped frame with rounded panels", description: "Soft vertical stripes frame three rounded panels: a big counting number, a photo uncovered from below and a short list; the panels scale in one by one.", html: sec(`background:repeating-linear-gradient(90deg,${surface} 0 46px,${TINT} 46px 92px);color:${text}`, `
    <div style="display:grid;${AUTO(300)};gap:18px">
      <div data-reveal="scale" style="background:${bg};border-radius:28px;padding:clamp(28px,4vw,44px);display:flex;flex-direction:column;justify-content:space-between;min-height:360px">
        ${kick("Since day one")}
        <div><p style="margin:0;font-size:clamp(72px,10vw,132px);font-weight:800;line-height:.9;letter-spacing:-.04em;color:${primary}"><span data-count>18</span></p><h2 style="margin:12px 0 0;font-size:clamp(24px,2.6vw,32px);line-height:1.15">Years of doing one thing properly</h2></div></div>
      <div data-reveal="scale" data-delay="120" style="background:${bg};border-radius:28px;padding:12px;min-height:360px;display:flex">${pic("flex:1;border-radius:20px;min-height:336px", 'data-mask="up"')}</div>
      <div data-reveal="scale" data-delay="240" style="background:${INK};color:#fff;border-radius:28px;padding:clamp(28px,4vw,44px);min-height:360px">
        <h3 style="margin:0 0 22px;font-size:22px">What you can count on</h3>
        <ul style="list-style:none;margin:0;padding:0;display:grid;gap:16px">${["A named contact from start to finish", "Clear weekly updates", "Fair, fixed pricing", "Work that is built to last"].map((t) => `<li style="display:flex;gap:12px;align-items:center;padding-bottom:14px;border-bottom:1px solid ${WLINE}">${check("#fff")}<span>${t}</span></li>`).join("")}</ul>
        <p style="margin:26px 0 0">${link("How we work →", "about.html", "#fff")}</p></div>
    </div>`) },

  { id: "we6", name: "Sticky photo beside a long checklist", description: "A tall photo that stays put and drifts gently while a long checklist of eight benefits slides in on the right.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(32px,6vw,88px);align-items:start">
      <div style="position:sticky;top:24px;border-radius:24px;overflow:hidden">
        <div data-parallax="0.15">${pic("aspect-ratio:3/4;width:100%")}</div>
      </div>
      <div>
        ${kick("Membership")}${h2w("Everything that comes with joining")}
        ${lede("One simple monthly plan. No joining fee, no small print, cancel whenever you like.")}
        <ul data-stagger="left" style="list-style:none;margin:36px 0 0;padding:0">
          ${[["Unlimited visits", "Come every day or once a month, it's up to you."], ["Two guest passes", "Bring a friend along, twice a month, on us."], ["Personal plan", "A starting plan written for you by a coach."],
            ["Online booking", "Reserve a spot from your phone in seconds."], ["Member evenings", "Monthly get-togethers with talks and snacks."], ["Partner discounts", "Savings at a dozen local shops and cafés."],
            ["Freeze any time", "Pause for up to three months, no fee."], ["Real support", "Call or write and a person answers."]].map(([t, d]) =>
            `<li style="display:flex;gap:16px;padding:20px 0;border-top:1px solid ${border}">${check()}<div><h3 style="margin:0 0 4px;font-size:19px">${t}</h3><p style="margin:0;color:${muted};line-height:1.55">${d}</p></div></li>`).join("\n          ")}
        </ul>
        <p style="margin:30px 0 0">${btn("Join today", "contact.html")}</p>
      </div>
    </div>`) },

  { id: "we7", name: "Tall numbered cards that slide", description: "A self-advancing row of tall coloured cards, each with an oversized number at the top and the service at the bottom; the heading rises word by word.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;${AUTO(300)};gap:24px;align-items:end;margin-bottom:40px">
      <div>${kick("Our services")}${h2w("Six ways we can help this week")}</div>
      <div style="justify-self:start">${lede("Swipe through, or let the row move on its own. Every service can be booked online.", "margin:0 0 18px")}${btn("See prices", "services.html", "", "data-magnetic")}</div></div>
    <div class="ui-carousel" data-carousel="auto" aria-label="Services" style="--carousel-item:min(300px,82%)">
      <ul class="ui-carousel-track">
        ${[["Consultation", "45 minutes to understand what you need."], ["Full service", "Everything handled, start to finish."], ["Quick fix", "Same-week help for urgent jobs."],
          ["Workshops", "Learn the basics in a friendly group."], ["Gift cards", "Any amount, delivered by email."], ["Yearly care", "Four visits a year, one simple price."]].map(([t, d], i) => {
          const c = [[primary, "#fff"], [bg, text], [INK, "#fff"], [ATINT, text], [accent, "#fff"], [bg, text]][i];
          return `<li><div style="height:420px;background:${c[0]};color:${c[1]};border-radius:20px;padding:28px;display:flex;flex-direction:column;justify-content:space-between;border:1px solid ${border}">
          <span style="font-size:clamp(80px,9vw,120px);font-weight:800;line-height:.8;letter-spacing:-.05em;opacity:.9">0${i + 1}</span>
          <div><h3 style="margin:0 0 8px;font-size:24px">${t}</h3><p style="margin:0;opacity:.8;line-height:1.5">${d}</p></div></div></li>`;
        }).join("\n        ")}
      </ul>
    </div>`) },

  { id: "we8", name: "Photo with floating fact chips", description: "One large photo that leans toward the mouse, with four small fact chips pinned to its corners that pop in one after another.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(36px,6vw,80px);align-items:center">
      <div>
        ${kick("The details")}${h2w("Small touches that make a big difference")}
        ${lede("We sweat the little things so the whole experience feels easy, from the first call to the final handshake.")}
        <p style="margin:30px 0 0">${link("Read the full story →", "about.html")}</p>
      </div>
      <div data-tilt data-tilt-max="5" style="position:relative;padding:18px">
        ${pic("aspect-ratio:5/4;border-radius:28px;width:100%")}
        ${[["Open 7 days", "top:0;left:0"], ["4.9 average rating", "top:14%;right:0"], ["Free first visit", "bottom:18%;left:0"], ["Family run", "bottom:0;right:8%"]].map(([t, pos], i) =>
          `<div data-reveal="scale" data-delay="${120 + i * 140}" style="position:absolute;${pos};display:flex;align-items:center;gap:10px;background:${bg};color:${text};border-radius:999px;padding:10px 16px 10px 10px;box-shadow:0 14px 30px -14px rgba(0,0,0,.35);font-weight:600;font-size:15px;white-space:nowrap"><span style="width:26px;height:26px;border-radius:50%;background:${i % 2 ? accent : primary}"></span>${t}</div>`).join("\n        ")}
      </div>
    </div>`) },

  { id: "we9", name: "Old way versus our way rows", description: "Rows that cross out a common frustration on the left and show the fix on the right in a tinted pill; the rows rise in turn under a word-by-word heading.", html: sec(`background:${surface};color:${text}`, `
    <div style="max-width:760px;margin-bottom:44px">${kick("A better way")}${h2w("We took the hassle out of it")}</div>
    <ul data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;gap:12px">
      ${[["Waiting weeks for a quote", "A clear price within 24 hours"], ["Hidden extras on the bill", "One fixed price, agreed in writing"], ["Nobody answers the phone", "A named person who calls you back"],
        ["Mess left behind", "Floors covered, rooms tidied every day"], ["Guesswork on timing", "A shared calendar with every visit"]].map(([a, b]) =>
        `<li style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px 28px;align-items:center;background:${bg};border:1px solid ${border};border-radius:16px;padding:18px 22px">
        <span style="color:${muted};text-decoration:line-through;text-decoration-thickness:2px;font-size:17px">${a}</span>
        <span style="display:flex;align-items:center;gap:12px"><span aria-hidden="true" style="color:${accent};font-weight:800;font-size:20px">→</span><b style="background:${TINT};color:${primary};border-radius:999px;padding:9px 18px;font-size:17px">${b}</b></span></li>`).join("\n      ")}
    </ul>
    <p data-reveal="fade" style="margin:36px 0 0">${btn("Try us once", "contact.html")}</p>`) },

  { id: "we10", name: "Cards that stack as you scroll", description: "Large feature cards that pin one over another while scrolling, each in a different colour with a photo and a counting figure.", html: sec(`background:${bg};color:${text}`, `
    <div style="text-align:center;max-width:720px;margin:0 auto 48px">${kick("How it adds up")}${h2w("Three reasons, stacked")}</div>
    <div style="display:grid;gap:28px">
      ${[["Faster", "Most jobs are finished in a single visit, so life gets back to normal quickly.", "2", " days on average", bg, text],
        ["Friendlier", "Our team is trained to explain every step in plain words, not jargon.", "98", "% would recommend us", TINT, text],
        ["Fairer", "Prices are published on our site. Everyone pays the same, no haggling.", "0", " surprise charges", INK, "#fff"]].map(([t, d, n, u, b, c], i) =>
        `<div data-reveal="rise" style="position:sticky;top:${40 + i * 22}px;background:${b};color:${c};border:1px solid ${border};border-radius:28px;padding:clamp(22px,4vw,40px);display:grid;${AUTO(280)};gap:28px;align-items:center;box-shadow:0 -10px 40px -30px rgba(0,0,0,.4)">
        <div><span style="font-size:14px;font-weight:700;opacity:.7">0${i + 1} / 03</span><h3 style="margin:10px 0 12px;font-size:clamp(30px,4vw,48px);letter-spacing:-.02em">${t}</h3><p style="margin:0 0 22px;line-height:1.6;opacity:.85;max-width:440px">${d}</p>
          <p style="margin:0;font-size:clamp(36px,5vw,60px);font-weight:800;line-height:1"><span data-count>${n}</span><span style="font-size:17px;font-weight:600;opacity:.8">${u}</span></p></div>
        ${pic("aspect-ratio:16/11;border-radius:20px;width:100%")}</div>`).join("\n      ")}
    </div>`) },
];

/* ---------------------------------------------------------------- testimonials */
const quotesT: [string, string, string][] = [
  ["They listened first, then delivered exactly what we hoped for. It felt like working with friends.", "[Name]", "Customer since 2019"],
  ["Clear prices, no fuss and a result we still talk about. We have already booked again.", "[Name]", "Local business owner"],
  ["From the first call to the last visit, everything ran on time. I couldn't recommend them more.", "[Name]", "Parent of two"],
];
const TESTIMONIALS: SectionVariant[] = [
  { id: "we11", name: "Quote card over a full photo", description: "A full-width photo drifting slowly behind a white card pinned to the corner, where three quotes slide past with an 01 / 03 counter.", html: `<section style="position:relative;overflow:hidden;min-height:640px;display:flex;align-items:flex-end;padding:clamp(56px,8vw,112px) 24px;color:${text}">
  <div data-parallax="0.18" style="position:absolute;inset:-12% 0;z-index:0">${pic("position:absolute;inset:0")}</div>
  <div style="position:absolute;inset:0;z-index:0;background:linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,.05))"></div>
  <div style="position:relative;z-index:1;max-width:1200px;width:100%;margin:0 auto;display:flex;justify-content:flex-end">
    <div data-reveal="right" style="background:${bg};border-radius:24px;padding:clamp(24px,4vw,40px);max-width:480px;width:100%;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)">
      ${kick("Kind words")}${h2p("What our guests say", "font-size:clamp(24px,3vw,34px);margin-bottom:18px")}
      <div class="ui-carousel" data-carousel aria-label="Guest quotes" style="--carousel-item:100%">
        <ul class="ui-carousel-track">
          ${quotesT.map(([q, n, r], i) => `<li><p style="margin:0 0 6px;font-size:13px;font-weight:700;color:${muted};letter-spacing:.1em">0${i + 1} / 03</p><blockquote style="margin:0 0 18px;font-size:clamp(18px,2vw,22px);line-height:1.5">"${q}"</blockquote><p style="margin:0"><b>${n}</b><span style="color:${muted}"> · ${r}</span></p></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
  </div>
</section>` },

  { id: "we12", name: "Review receipt with dotted leaders", description: "A paper receipt with a torn zig-zag edge that totals up the review scores with dotted leaders and counting numbers, beside a word-by-word heading.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(36px,6vw,88px);align-items:center">
      <div>${kick("The numbers")}${h2w("Here's what people paid us in praise")}
        ${lede("Every score below comes from real reviews left by customers in the last twelve months.")}
        <p style="margin:28px 0 0">${link("Read all reviews →", "#")}</p></div>
      <div data-reveal="rise" style="justify-self:center;width:100%;max-width:420px;rotate:2deg">
        <div style="background:${bg};padding:34px 30px 54px;font-family:ui-monospace,Menlo,Consolas,monospace;box-shadow:0 24px 50px -30px rgba(0,0,0,.45);-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/26px 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/26px 100%">
          <p style="margin:0;text-align:center;font-weight:700;letter-spacing:.2em">[Name]</p>
          <p style="margin:4px 0 22px;text-align:center;color:${muted};font-size:13px">REVIEW SUMMARY · [year]</p>
          <ul style="list-style:none;margin:0;padding:16px 0;border-top:2px dashed ${border};border-bottom:2px dashed ${border};display:grid;gap:12px">
            ${[["Friendly staff", "4.9"], ["Value for money", "4.8"], ["On time", "4.9"], ["Would come back", "99%"]].map(([k, v]) => `<li style="display:flex;align-items:baseline;gap:8px"><span>${k}</span><span aria-hidden="true" style="flex:1;border-bottom:2px dotted ${border}"></span><b><span data-count>${v}</span></b></li>`).join("")}
          </ul>
          <p style="display:flex;justify-content:space-between;margin:16px 0 0;font-size:20px;font-weight:700"><span>TOTAL</span><span><span data-count>4.9</span> / 5</span></p>
          <p style="margin:8px 0 0;color:${muted};font-size:13px;text-align:center">from <span data-count>320</span> reviews · thank you!</p>
        </div>
      </div>
    </div>`) },

  { id: "we13", name: "Sticky-note quote wall", description: "Short quotes written on square sticky notes in different colours, each held by a strip of tape and turned at its own angle; the notes pop in and lean toward the mouse.", html: sec(`background:${bg};color:${text}`, `
    <style>.we13-n{position:relative}.we13-n::before{content:"";position:absolute;top:-12px;left:50%;width:84px;height:24px;margin-left:-42px;background:rgba(255,255,255,.6);border:1px solid rgba(0,0,0,.06);rotate:-3deg}</style>
    <div style="text-align:center;margin-bottom:52px">${kick("Left on our board")}${h2w("Notes from the people we've helped")}</div>
    <div data-stagger="scale" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:34px 26px">
      ${[["Best decision we made this year.", ATINT, "-3deg"], ["Quick, kind and spotless. Thank you!", TINT, "2deg"], ["They remembered my name on the second visit.", `color-mix(in srgb, ${accent} 30%, ${bg})`, "-1deg"],
        ["Worth every penny, honestly.", `color-mix(in srgb, ${primary} 20%, ${bg})`, "3deg"], ["My kids ask when we're going back.", surface, "-2deg"], ["Five stars isn't enough.", ATINT, "1.5deg"],
        ["Fixed in an hour. Life saver.", TINT, "-2.5deg"], ["Friendly from start to finish.", `color-mix(in srgb, ${accent} 30%, ${bg})`, "2.5deg"]].map(([q, b, r], i) =>
        `<figure class="we13-n" data-tilt data-tilt-max="8" style="margin:0;aspect-ratio:1/1;background:${b};rotate:${r};padding:28px 22px 18px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 16px 26px -18px rgba(0,0,0,.45)"><blockquote style="margin:0;font-size:20px;line-height:1.35;font-weight:600">"${q}"</blockquote><figcaption style="font-size:14px;color:${muted}">— [Name], visitor ${i + 1}</figcaption></figure>`).join("\n      ")}
    </div>`) },

  { id: "we14", name: "Video story with side quotes", description: "A wide photo with a play badge that is uncovered from the left, beside two short quotes that slide in from the right.", html: sec(`background:${TINT};color:${text}`, `
    <div style="margin-bottom:40px;max-width:720px">${kick("Customer stories")}${h2w("Hear it from them, not us")}</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:28px;align-items:stretch">
      <a href="#" style="position:relative;display:block;border-radius:24px;overflow:hidden;color:#fff;text-decoration:none;min-height:360px">
        ${pic("position:absolute;inset:0", 'data-mask="left"')}
        <span style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.6),rgba(0,0,0,0) 55%)"></span>
        <span aria-hidden="true" style="position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#fff;display:grid;place-items:center"><span style="width:0;height:0;border-left:22px solid ${primary};border-top:14px solid transparent;border-bottom:14px solid transparent;margin-left:6px"></span></span>
        <span style="position:absolute;left:24px;bottom:22px;right:24px"><b style="display:block;font-size:22px">Watch [Name]'s story</b><span style="opacity:.85">3 minutes · How a small change made a big difference</span></span>
      </a>
      <div data-stagger="right" style="display:grid;gap:20px">
        ${quotesT.slice(0, 2).map(([q, n, r]) => `<figure style="margin:0;background:${bg};border-radius:20px;padding:28px;display:flex;flex-direction:column;justify-content:space-between;gap:18px">${stars()}<blockquote style="margin:0;font-size:18px;line-height:1.55">"${q}"</blockquote><figcaption style="display:flex;align-items:center;gap:12px">${pic("width:44px;height:44px;border-radius:50%;flex:none", "", "portrait")}<span><b>${n}</b><br><span style="color:${muted};font-size:14px">${r}</span></span></figcaption></figure>`).join("\n        ")}
      </div>
    </div>`) },

  { id: "we15", name: "One giant quote, tiny portrait", description: "A single oversized quote set as the heading, words rising one by one, with a small round portrait that opens like an iris above it.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:flex;align-items:center;gap:18px;margin-bottom:34px">
      ${pic("width:96px;height:96px;border-radius:50%;flex:none", 'data-mask="circle"', "portrait")}
      <div data-reveal="fade"><b style="display:block;font-size:18px">[Name]</b><span style="color:${muted}">Has been coming here for six years</span></div></div>
    <h2 data-words style="margin:0;font-size:clamp(34px,6.4vw,92px);line-height:1.02;letter-spacing:-.035em;font-weight:700;max-width:1100px">"I tell everyone about this place. It simply changed how I spend my weekends."</h2>
    <div data-reveal="rise" data-delay="200" style="display:flex;flex-wrap:wrap;align-items:center;gap:20px 40px;margin-top:48px;padding-top:28px;border-top:1px solid ${border}">
      <div style="display:flex">${[0, 1, 2, 3].map((i) => pic(`width:44px;height:44px;border-radius:50%;border:3px solid ${bg};margin-left:${i ? "-12px" : "0"}`, "", "portrait")).join("")}</div>
      <p style="margin:0;color:${muted}">${stars()} <b style="color:${text}">4.9</b> from more than 300 neighbours</p>
      <span style="margin-left:auto">${link("More stories →", "#")}</span></div>`) },

  { id: "we16", name: "Mixed-colour quote masonry", description: "Quote cards of different lengths and colours flowing in newspaper-style columns, rising in turn while a soft light follows the mouse.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:40px">${h2w("A few words from a lot of people", "max-width:640px")}${btn("Leave a review", "#")}</div>
    <div data-stagger="rise" data-spotlight style="column-width:270px;column-gap:20px">
      ${[["Wonderful from start to finish. The team explained every step and the result was even better than the drawings.", bg, text],
        ["Fast, friendly and fair.", primary, "#fff"],
        ["I was nervous about the whole thing, but they made it feel easy. Would happily do it all again tomorrow.", TINT, text],
        ["The best service I've had in years, and I've tried a few. Honest prices too.", INK, "#fff"],
        ["Spotless work.", ATINT, text],
        ["They came back to adjust one tiny detail without me even asking. That told me everything about how they work.", bg, text],
        ["Booked again already!", accent, "#fff"],
        ["Kind people who clearly love what they do. My whole family noticed the difference.", bg, text]].map(([q, b, c]) =>
        `<figure style="margin:0 0 20px;break-inside:avoid;background:${b};color:${c};border-radius:18px;padding:26px;border:1px solid ${border}"><blockquote style="margin:0 0 18px;font-size:${q.length < 30 ? "26px;font-weight:700;line-height:1.2" : "17px;line-height:1.6"}">"${q}"</blockquote><figcaption style="font-size:14px;opacity:.75"><b>[Name]</b> · Verified customer</figcaption></figure>`).join("\n      ")}
    </div>`) },

  { id: "we17", name: "Case study with before and after", description: "One customer's story: a portrait and quote on the left, and on the right before-and-after figures that count up beside filling bars.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(32px,6vw,80px);align-items:center">
      <div data-reveal="left">
        ${kick("Case study")}${h2p("How [Name] got their evenings back", "margin-bottom:22px")}
        <blockquote style="margin:0 0 24px;padding-left:20px;border-left:4px solid ${accent};font-size:clamp(18px,1.8vw,21px);line-height:1.55">"Before, the job ate every evening. Now it's done by five and I actually see my family."</blockquote>
        <div style="display:flex;gap:14px;align-items:center">${pic("width:56px;height:56px;border-radius:50%;flex:none", "", "portrait")}<span><b>[Name]</b><br><span style="color:${muted}">Shop owner, [street, city]</span></span></div>
      </div>
      <div style="background:${surface};border-radius:24px;padding:clamp(24px,4vw,40px);display:grid;gap:26px">
        ${([["Hours of admin a week", "14", "3", 100, 22], ["Orders handled a day", "40", "95", 42, 100], ["Customer rating", "3.9", "4.8", 78, 96]] as [string, string, string, number, number][]).map(([k, a, b, wa, wb]) =>
          `<div><p style="margin:0 0 10px;font-weight:700">${k}</p>
          <div style="display:grid;grid-template-columns:56px 1fr 48px;gap:10px;align-items:center;font-size:14px;color:${muted}"><span>Before</span><div class="ui-bar"><span class="ui-bar-fill" style="--w:${wa}%;background:${border}" data-bar="${wa}"></span></div><b style="color:${text}"><span data-count>${a}</span></b>
          <span>After</span><div class="ui-bar"><span class="ui-bar-fill" style="--w:${wb}%" data-bar="${wb}"></span></div><b style="color:${primary}"><span data-count>${b}</span></b></div></div>`).join("\n        ")}
      </div>
    </div>`) },

  { id: "we18", name: "Portrait cloud around a quote", description: "A central quote card ringed above and below by round portraits of different sizes that scale in one by one, the quote fading in last.", html: sec(`background:${TINT};color:${text};text-align:center;overflow:hidden`, `
    ${kick("Our community")}${h2w("Thousands of happy regulars", "margin-bottom:36px")}
    <div data-stagger="scale" style="display:flex;justify-content:center;align-items:end;flex-wrap:wrap;gap:16px;margin-bottom:24px">
      ${[64, 92, 56, 120, 72, 100, 60].map((s, i) => pic(`width:${s}px;height:${s}px;border-radius:50%;border:4px solid ${bg};translate:0 ${i % 2 ? 14 : 0}px`, "", "portrait")).join("")}
    </div>
    <figure data-reveal="fade" data-delay="300" style="margin:0 auto;max-width:720px;background:${bg};border-radius:28px;padding:clamp(28px,5vw,52px);box-shadow:0 30px 60px -40px rgba(0,0,0,.45)">
      ${stars()}
      <blockquote style="margin:16px 0 20px;font-size:clamp(20px,2.4vw,28px);line-height:1.4;font-weight:600">"It feels less like a business and more like a neighbourhood. Everyone knows your name."</blockquote>
      <figcaption style="color:${muted}"><b style="color:${text}">[Name]</b> · Member since 2018</figcaption></figure>
    <div data-stagger="scale" style="display:flex;justify-content:center;align-items:start;flex-wrap:wrap;gap:16px;margin-top:24px">
      ${[80, 54, 104, 68, 88].map((s, i) => pic(`width:${s}px;height:${s}px;border-radius:50%;border:4px solid ${bg};translate:0 ${i % 2 ? -12 : 0}px`, "", "portrait")).join("")}
    </div>`) },

  { id: "we19", name: "Thank-you letter on lined paper", description: "A handwritten-style thank-you letter on ruled paper with a stamp-edged photo in its corner; the letter rises in and leans toward the mouse.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;${AUTO(300)};gap:clamp(32px,6vw,80px);align-items:center">
      <div>${kick("In the post")}${h2w("Sometimes people write to say thanks")}
        ${lede("We keep every card and letter on our wall. This one made the whole team smile.")}</div>
      <div data-reveal="rise" style="justify-self:center;width:100%;max-width:520px">
        <div data-tilt data-tilt-max="5" style="position:relative;background:repeating-linear-gradient(${bg} 0 33px,color-mix(in srgb, ${primary} 18%, ${bg}) 33px 34px);border-left:3px solid color-mix(in srgb, ${accent} 50%, ${bg});padding:46px 30px 34px 40px;rotate:-1.5deg;box-shadow:0 30px 50px -30px rgba(0,0,0,.45)">
          <div style="position:absolute;top:-18px;right:-6px;width:104px;rotate:6deg;background:${bg};${STAMP(6)}">${pic("aspect-ratio:4/5;width:100%")}</div>
          <p style="margin:0;padding-right:96px;font-family:'Segoe Script','Bradley Hand',cursive;font-size:19px;line-height:34px">Dear team,</p>
          <p style="margin:0;font-family:'Segoe Script','Bradley Hand',cursive;font-size:19px;line-height:34px">Thank you for making our day so special. Everything was ready before we arrived, and every guest asked who helped us. We'll be back next spring! With love,</p>
          <p style="margin:0;font-family:'Segoe Script','Bradley Hand',cursive;font-size:26px;line-height:34px;color:${primary}">[Name]</p>
        </div>
      </div>
    </div>`) },

  { id: "we20", name: "Reviews along a year line", description: "A vertical line through the middle with quotes hanging off it left and right, each marked with its year; entries slide in from their own side and a total counts up.", html: sec(`background:${bg};color:${text}`, `
    <style>.we20-l{position:relative;display:grid;gap:28px}.we20-l::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;background:${border}}.we20-e{width:calc(50% - 36px)}.we20-e.r{margin-left:auto}@media (max-width:760px){.we20-l::before{left:8px}.we20-e,.we20-e.r{width:auto;margin-left:30px}}</style>
    <div style="text-align:center;margin-bottom:52px">${kick("Through the years")}${h2w("A long line of happy customers")}
      <p style="margin:16px 0 0;color:${muted}"><b style="font-size:22px;color:${primary}"><span data-count>1200+</span></b> reviews and counting</p></div>
    <div class="we20-l">
      ${[["2016", "We opened our doors and they were the very first through them. Still the best welcome we've had."], ["2018", "Moved house and kept driving back across town. That says it all."],
        ["2021", "Through a tricky year they found a way to keep helping us. We won't forget it."], ["2024", "The new space is lovely, and the people are exactly as kind as ever."]].map(([y, q], i) =>
        `<figure class="we20-e${i % 2 ? " r" : ""}" data-reveal="${i % 2 ? "right" : "left"}" style="position:relative;margin:0;background:${surface};border-radius:18px;padding:24px"><span style="display:inline-block;background:${primary};color:#fff;border-radius:999px;padding:4px 12px;font-weight:700;font-size:14px;margin-bottom:12px">${y}</span><blockquote style="margin:0 0 12px;line-height:1.6">"${q}"</blockquote><figcaption style="color:${muted};font-size:14px">— [Name]</figcaption></figure>`).join("\n      ")}
    </div>`) },
];

/* ---------------------------------------------------------------- contact */
const CONTACT: SectionVariant[] = [
  { id: "we21", name: "Photo with a cream next-steps card", description: "A full-bleed photo drifting behind a cream card pinned bottom-left that shows what happens after you get in touch, with three step bars filling in turn.", html: `<section style="position:relative;overflow:hidden;min-height:660px;display:flex;align-items:flex-end;padding:clamp(56px,8vw,112px) 24px;color:${text}">
  <div data-parallax="0.2" style="position:absolute;inset:-14% 0;z-index:0">${pic("position:absolute;inset:0")}</div>
  <div style="position:relative;z-index:1;max-width:1200px;width:100%;margin:0 auto">
    <div data-reveal="rise" style="max-width:460px;background:color-mix(in srgb, ${accent} 6%, #fbf7ef);border-radius:22px;padding:clamp(24px,4vw,40px);box-shadow:0 30px 60px -30px rgba(0,0,0,.5)">
      ${kick("Contact")}${h2p("Write to us, we'll take it from there", "font-size:clamp(24px,3vw,34px)")}
      <ol style="list-style:none;margin:24px 0;padding:0;display:grid;gap:16px">
        ${[["Today", "You send a message or call", 33], ["Within 24 hours", "We reply with a few questions", 66], ["This week", "We meet and agree a plan", 100]].map(([w, d, p]) => `<li><p style="display:flex;justify-content:space-between;gap:10px;margin:0 0 6px;font-size:14px"><b>${d}</b><span style="color:${muted}">${w}</span></p><div class="ui-bar"><span class="ui-bar-fill" style="--w:${p}%" data-bar="${p}"></span></div></li>`).join("")}
      </ol>
      <p style="margin:0 0 4px"><a href="tel:" style="color:${text};font-weight:700;text-decoration:none">[phone number]</a></p>
      <p style="margin:0 0 20px"><a href="mailto:" style="color:${primary};font-weight:600">[email address]</a></p>
      ${btn("Send a message", "contact.html", "", "data-magnetic")}
    </div>
  </div>
</section>` },

  { id: "we22", name: "Coloured half with a loop, photo half", description: "A split band: a brand-coloured half with a looping line and a short form, and a photo half uncovered from the right; the main button follows the cursor.", html: `<section style="display:grid;${AUTO(340)};background:${primary};color:#fff">
  <div style="position:relative;overflow:hidden;padding:clamp(56px,8vw,104px) clamp(24px,5vw,72px)">
    ${loop("#fff", "inset:auto -10% 0 -10%;width:120%;height:60%;opacity:.16", "M-20 260 C 160 80, 300 60, 380 170 S 300 300, 520 230 S 760 40, 860 150 S 820 300, 1000 210 S 1140 90, 1230 140")}
    <div style="position:relative;max-width:480px">
      ${kick("Say hello", "color:rgba(255,255,255,.75)")}${h2w("Tell us what you have in mind", "color:#fff")}
      <form action="mailto:" method="post" enctype="text/plain" style="display:grid;gap:14px;margin-top:30px">
        ${field("Your name", `<input type="text" name="name" autocomplete="name" style="${inputCss(true)}">`, true)}
        ${field("Email", `<input type="email" name="email" autocomplete="email" style="${inputCss(true)}">`, true)}
        ${field("A few words", `<textarea name="message" rows="3" style="${inputCss(true)}"></textarea>`, true)}
        <button type="submit" data-magnetic style="justify-self:start;padding:14px 28px;border:0;border-radius:999px;background:#fff;color:${primary};font:inherit;font-weight:700;cursor:pointer">Send message</button>
      </form>
      <p style="margin:22px 0 0;color:${W1};font-size:15px">Or call <a href="tel:" style="color:#fff">[phone number]</a></p>
    </div>
  </div>
  ${pic("min-height:420px;height:100%", 'data-mask="right"')}
</section>` },

  { id: "we23", name: "Business cards on a desk", description: "Two business cards lying on a surface, the front one turned slightly with all your details and leaning toward the mouse; the cards scale into place.", html: sec(`background:${surface};color:${text};overflow:hidden`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(40px,7vw,100px);align-items:center">
      <div>${kick("Keep in touch")}${h2w("Take our card, we'd love to hear from you")}
        ${lede("Save our details, or reach out now. We usually answer the same day.")}
        <p style="margin:30px 0 0;display:flex;gap:18px;flex-wrap:wrap;align-items:center">${btn("Message us", "contact.html")}${link("Get directions", "#")}</p></div>
      <div data-reveal="scale" style="position:relative;justify-self:center;width:100%;max-width:440px;padding:30px 0">
        <div aria-hidden="true" style="position:absolute;inset:30px 0;background:${accent};border-radius:16px;rotate:7deg;translate:16px 10px"></div>
        <div data-tilt data-tilt-max="7" style="position:relative;aspect-ratio:1.75/1;background:${bg};border-radius:16px;padding:clamp(20px,4vw,32px);display:flex;flex-direction:column;justify-content:space-between;rotate:-3deg;box-shadow:0 30px 50px -28px rgba(0,0,0,.5)">
          <div style="display:flex;justify-content:space-between;align-items:start;gap:12px"><b style="font-size:clamp(20px,3vw,26px);letter-spacing:-.01em">[Name]</b><span style="width:34px;height:34px;border-radius:50%;background:${primary};flex:none"></span></div>
          <div style="display:grid;gap:4px;font-size:clamp(13px,1.6vw,15px)"><a href="tel:" style="color:${text};text-decoration:none">[phone number]</a><a href="mailto:" style="color:${text};text-decoration:none;overflow-wrap:anywhere">[email address]</a><span style="color:${muted}">[street, city]</span></div>
        </div>
      </div>
    </div>`) },

  { id: "we24", name: "Opening hours as a week strip", description: "Seven day blocks in a row with today's hours highlighted, rising in turn, and the phone, email and address fading in underneath.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:36px">
      <div>${kick("Opening hours")}${h2w("Drop by any day but Sunday")}</div>
      <p style="margin:0;color:${muted};max-width:340px;line-height:1.6">Holiday hours are posted a week ahead. No appointment needed for a quick question.</p></div>
    <ul data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:10px">
      ${[["Mon", "9–18"], ["Tue", "9–18"], ["Wed", "9–20"], ["Thu", "9–18"], ["Fri", "9–18"], ["Sat", "10–16"], ["Sun", "Closed"]].map(([d, h], i) =>
        `<li style="border-radius:16px;padding:22px 18px;min-height:150px;display:flex;flex-direction:column;justify-content:space-between;${i === 2 ? `background:${primary};color:#fff` : i === 6 ? `background:${surface};color:${muted}` : `background:${TINT}`}"><span style="font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${d}${i === 2 ? " · late" : ""}</span><b style="font-size:clamp(22px,2.4vw,28px)">${h}</b></li>`).join("\n      ")}
    </ul>
    <div data-reveal="fade" data-delay="200" style="display:grid;${AUTO(240)};gap:16px;margin-top:36px;padding-top:28px;border-top:1px solid ${border}">
      ${[["Call", `<a href="tel:" style="color:inherit">[phone number]</a>`], ["Email", `<a href="mailto:" style="color:inherit">[email address]</a>`], ["Visit", "[street, city]"]].map(([k, v]) => `<p style="margin:0"><span style="display:block;color:${muted};font-size:14px">${k}</span><b style="font-size:19px;overflow-wrap:anywhere">${v}</b></p>`).join("")}
    </div>`) },

  { id: "we25", name: "Form inside an envelope", description: "A contact form that sits inside an envelope with a folded flap on top; the envelope rises in, the heading builds word by word and the send button follows the cursor.", html: sec(`background:${TINT};color:${text}`, `
    <div style="text-align:center;margin-bottom:44px">${kick("Write to us")}${h2w("Send us a letter, the quick way")}</div>
    <div data-reveal="rise" style="max-width:640px;margin:0 auto;position:relative">
      <div aria-hidden="true" style="height:110px;background:color-mix(in srgb, ${primary} 30%, ${bg});clip-path:polygon(0 100%,50% 0,100% 100%)"></div>
      <div style="background:${bg};border-radius:0 0 18px 18px;padding:clamp(24px,5vw,44px);box-shadow:0 30px 60px -36px rgba(0,0,0,.45);border-top:4px dashed color-mix(in srgb, ${accent} 40%, ${bg})">
        <form action="mailto:" method="post" enctype="text/plain" style="display:grid;gap:14px">
          <div style="display:grid;${AUTO(220)};gap:14px">${field("Name", `<input type="text" name="name" autocomplete="name" style="${inputCss(false)}">`)}${field("Email", `<input type="email" name="email" autocomplete="email" style="${inputCss(false)}">`)}</div>
          ${field("Subject", `<input type="text" name="subject" style="${inputCss(false)}">`)}
          ${field("Your letter", `<textarea name="message" rows="5" style="${inputCss(false)};background:repeating-linear-gradient(${bg} 0 27px,${border} 27px 28px);line-height:28px"></textarea>`)}
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-top:6px"><span style="color:${muted};font-size:14px">Or post it to [street, city]</span><button type="submit" data-magnetic style="padding:14px 28px;border:0;border-radius:999px;background:${primary};color:#fff;font:inherit;font-weight:700;cursor:pointer">Seal and send</button></div>
        </form>
      </div>
    </div>`) },

  { id: "we26", name: "Department directory rows", description: "A directory of who to contact for what, one ruled row per department with a person, phone and email; rows fade in one after another.", html: sec(`background:${bg};color:${text}`, `
    <style>.we26-r{transition:background .2s}.we26-r:hover{background:${TINT}}</style>
    <div style="display:grid;${AUTO(320)};gap:24px;align-items:end;margin-bottom:40px">${h2w("Who to talk to")}<p style="margin:0;color:${muted};line-height:1.6;max-width:420px">Reach the right person first time. Not sure? Call the front desk on [phone number].</p></div>
    <ul data-stagger="fade" style="list-style:none;margin:0;padding:0;border-top:2px solid ${text}">
      ${[["Bookings", "Reservations and changes"], ["Billing", "Invoices and payments"], ["Partnerships", "Working together"], ["Press", "Interviews and images"], ["Careers", "Jobs and placements"]].map(([d, s]) =>
        `<li class="we26-r" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px 24px;align-items:center;padding:20px 12px;border-bottom:1px solid ${border}"><div><h3 style="margin:0;font-size:21px">${d}</h3><span style="color:${muted};font-size:14px">${s}</span></div><span>[Name]</span><a href="tel:" style="color:${text};text-decoration:none">[phone number]</a><a href="mailto:" style="color:${primary};font-weight:600;overflow-wrap:anywhere">[email address]</a></li>`).join("\n      ")}
    </ul>`) },

  { id: "we27", name: "Sliding location cards", description: "A row of location cards, one per branch, each with a photo, address, hours and phone; the row slides and each card leans toward the mouse.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:36px">
      <div>${kick("Find us")}${h2w("Four places to visit")}</div>${link("Plan your visit →", "contact.html")}</div>
    <div class="ui-carousel" data-carousel aria-label="Our locations" style="--carousel-item:min(340px,85%)">
      <ul class="ui-carousel-track">
        ${["City centre", "Riverside", "North side", "Old town"].map((t, i) =>
          `<li><div data-tilt data-tilt-max="5" style="background:${bg};border-radius:22px;overflow:hidden;border:1px solid ${border}">
          ${pic("aspect-ratio:16/10;width:100%")}
          <div style="padding:22px 24px 26px"><span style="display:inline-block;background:${i === 0 ? primary : TINT};color:${i === 0 ? "#fff" : primary};border-radius:999px;padding:4px 12px;font-size:13px;font-weight:700">${i === 0 ? "Main branch" : "Branch"}</span>
            <h3 style="margin:12px 0 6px;font-size:22px">${t}</h3><p style="margin:0 0 4px;color:${muted}">[street, city]</p><p style="margin:0 0 14px;color:${muted}">Mon–Sat · 9:00–18:00</p><a href="tel:" style="color:${text};font-weight:700;text-decoration:none">[phone number]</a></div></div></li>`).join("\n        ")}
      </ul>
    </div>`) },

  { id: "we28", name: "Dark band with a giant name", description: "A dark band with drifting colour blobs: three contact columns slide up in turn and the brand name, set enormous, rises across the bottom.", html: `<section data-mesh style="background:${DARK};color:#fff;overflow:hidden;padding:clamp(56px,8vw,112px) 24px 0">
  <div style="max-width:1200px;margin:0 auto">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:24px;margin-bottom:48px">${h2w("Come say hello", "color:#fff")}${btn("Book a visit", "contact.html", `background:#fff;color:${primary}`, "data-magnetic")}</div>
    <div data-stagger="rise" style="display:grid;${AUTO(240)};gap:24px;padding-bottom:40px;border-bottom:1px solid ${WLINE}">
      ${[["Call", `<a href="tel:" style="color:#fff;text-decoration:none">[phone number]</a>`, "Weekdays 8:30–18:00"], ["Write", `<a href="mailto:" style="color:#fff;text-decoration:none;overflow-wrap:anywhere">[email address]</a>`, "Replies within a day"], ["Visit", "[street, city]", "Parking round the back"]].map(([k, v, s]) =>
        `<div><p style="margin:0 0 10px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:${W1}">${k}</p><p style="margin:0 0 6px;font-size:clamp(20px,2.2vw,26px);font-weight:700">${v}</p><p style="margin:0;color:${W1}">${s}</p></div>`).join("\n      ")}
    </div>
    <p data-reveal="rise" aria-hidden="true" style="margin:0;font-size:clamp(80px,16vw,240px);font-weight:800;line-height:.82;letter-spacing:-.05em;text-align:center;overflow-wrap:anywhere;translate:0 .12em;color:rgba(255,255,255,.92)">[Name]</p>
  </div>
</section>` },
];

/* ---------------------------------------------------------------- events */
const EVENTS: SectionVariant[] = [
  { id: "we29", name: "Gig poster with a huge date", description: "One featured event as a bold poster with a giant counting day number, scaling in, and three more dates sliding in beside it.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(32px,5vw,64px);align-items:center">
      <a href="events.html" data-reveal="scale" style="display:block;background:${accent};color:#fff;text-decoration:none;border-radius:6px;padding:clamp(26px,4vw,44px);rotate:-1.5deg;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)">
        <p style="margin:0;font-size:14px;font-weight:700;letter-spacing:.2em;text-transform:uppercase">Saturday · June</p>
        <p style="margin:6px 0 0;font-size:clamp(120px,20vw,230px);font-weight:900;line-height:.8;letter-spacing:-.06em"><span data-count>14</span></p>
        <h2 style="margin:22px 0 8px;font-size:clamp(30px,4vw,48px);line-height:1;text-transform:uppercase;letter-spacing:-.01em">Summer open night</h2>
        <p style="margin:0;opacity:.88">[street, city] · Doors 19:00 · Free entry</p>
      </a>
      <div>
        ${kick("Also coming up")}
        <ul data-stagger="left" style="list-style:none;margin:0;padding:0">
          ${[["21 Jun", "Morning workshop", "Learn the basics in two friendly hours."], ["05 Jul", "Family afternoon", "Games, food and music for all ages."], ["19 Jul", "Talk and tasting", "An expert evening with small bites."]].map(([d, t, s]) =>
            `<li style="display:flex;gap:20px;padding:20px 0;border-top:1px solid ${border}"><b style="flex:none;width:76px;color:${primary};font-size:18px">${d}</b><div><h3 style="margin:0 0 4px;font-size:20px">${t}</h3><p style="margin:0;color:${muted}">${s}</p></div></li>`).join("")}
        </ul>
        <p style="margin:24px 0 0">${link("Full programme →", "events.html")}</p>
      </div>
    </div>`) },

  { id: "we30", name: "Month calendar with marked days", description: "A month laid out as a calendar with event days filled in colour, its days fading in one by one, beside the list of what's on sliding in from the right.", html: sec(`background:${surface};color:${text}`, `
    <div style="margin-bottom:40px">${kick("Calendar")}${h2w("What's on this month")}</div>
    <div style="display:grid;${AUTO(320)};gap:clamp(28px,5vw,64px);align-items:start">
      <div style="background:${bg};border-radius:22px;padding:clamp(18px,3vw,30px)">
        <p style="display:flex;justify-content:space-between;margin:0 0 16px;font-weight:700"><span>June</span><span style="color:${muted}">[year]</span></p>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;font-size:12px;color:${muted};margin-bottom:6px">${["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span>${d}</span>`).join("")}</div>
        <div data-stagger="fade" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">
          ${Array.from({ length: 30 }, (_, i) => i + 1).map((d) => { const on = [6, 14, 21, 27].includes(d); return `<span style="display:grid;place-items:center;aspect-ratio:1/1;border-radius:10px;font-weight:${on ? 800 : 500};${on ? `background:${primary};color:#fff` : d === 18 ? `border:2px solid ${accent}` : `background:${surface}`}">${d}</span>`; }).join("")}
        </div>
      </div>
      <ul data-reveal="right" style="list-style:none;margin:0;padding:0;display:grid;gap:12px">
        ${[["06", "Open studio day", "10:00 – 16:00"], ["14", "Summer open night", "19:00 – 23:00"], ["21", "Beginners' workshop", "09:30 – 12:00"], ["27", "Members' picnic", "12:00 – 15:00"]].map(([d, t, h]) =>
          `<li style="display:flex;gap:18px;align-items:center;background:${bg};border-radius:16px;padding:16px 20px"><span style="flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:12px;background:${TINT};color:${primary};font-weight:800;font-size:20px">${d}</span><div><h3 style="margin:0 0 2px;font-size:18px">${t}</h3><span style="color:${muted};font-size:14px">${h}</span></div></li>`).join("\n        ")}
      </ul>
    </div>`) },

  { id: "we31", name: "Big event rows that invert on hover", description: "Large ruled rows with a date block, a big title and the place; a row flips to the brand colour on hover, and the rows slide in from the left.", html: sec(`background:${bg};color:${text}`, `
    <style>.we31-r a{display:grid;grid-template-columns:auto 1fr auto;gap:14px 28px;align-items:center;padding:24px 16px;color:${text};text-decoration:none;border-bottom:1px solid ${border};transition:background .25s,color .25s}.we31-r a:hover{background:${primary};color:#fff}.we31-r a:hover span{color:#fff}@media (max-width:640px){.we31-r a{grid-template-columns:auto 1fr}}</style>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:30px">${h2w("Upcoming", "font-size:clamp(44px,8vw,112px);letter-spacing:-.04em")}${link("Past events", "events.html")}</div>
    <ul class="we31-r" data-stagger="left" style="list-style:none;margin:0;padding:0;border-top:2px solid ${text}">
      ${[["12", "Jun", "Evening talk: starting out", "Main hall"], ["18", "Jun", "Hands-on weekend course", "Studio 2"], ["02", "Jul", "Summer party and awards", "The garden"], ["16", "Jul", "Open day for families", "Whole site"]].map(([d, m, t, p]) =>
        `<li><a href="events.html"><span style="display:grid;place-items:center;width:72px;height:72px;border:2px solid currentColor;border-radius:50%;line-height:1;color:inherit"><b style="font-size:24px">${d}</b><span style="font-size:12px;text-transform:uppercase;color:inherit">${m}</span></span><span style="color:inherit"><b style="display:block;font-size:clamp(20px,2.8vw,34px);letter-spacing:-.01em">${t}</b><span style="color:${muted}">${p} · [street, city]</span></span><span aria-hidden="true" style="font-size:28px;color:inherit">→</span></a></li>`).join("\n      ")}
    </ul>`) },

  { id: "we32", name: "Line-up poster on a dark band", description: "A festival-style line-up: names in mixed sizes set centred and separated by dots on a dark band with drifting colour blobs, popping in one after another.", html: sec(`background:${DARK};color:#fff;text-align:center`, `
    ${kick("[year] line-up", "color:rgba(255,255,255,.7)")}${h2w("Three days, one field, twenty acts", "color:#fff;max-width:820px;margin:0 auto 44px")}
    <p data-stagger="scale" style="margin:0 auto;max-width:1000px;display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:6px 22px;text-transform:uppercase;font-weight:800;letter-spacing:-.01em;line-height:1.05">
      ${[["The Morning Choir", 64], ["Northline", 40], ["Marlow &amp; Kit", 40], ["Paper Boats", 52], ["Low Tide", 30], ["Ada Fern", 30], ["Sun Club", 46], ["The Long Walk", 30], ["Kestrel", 36], ["Juniper Hall", 30], ["Field Notes", 26], ["Open Mic Stage", 22]].map(([n, s], i) =>
        `<span style="font-size:clamp(${Math.round((s as number) * 0.55)}px,${((s as number) / 12).toFixed(1)}vw,${s}px);${i % 3 === 1 ? `color:color-mix(in srgb, ${accent} 60%, #fff)` : ""}">${n}</span>`).join(`<span aria-hidden="true" style="opacity:.4;font-size:22px">●</span>`)}
    </p>
    <p data-reveal="fade" data-delay="300" style="margin:48px 0 0">${btn("Get tickets", "events.html", `background:#fff;color:${primary}`, "data-magnetic")}</p>`, 1200, "data-mesh") },

  { id: "we33", name: "Stamp-edged event cards", description: "Three events printed as postage stamps with perforated edges, each turned a little; they rise in turn and lean toward the mouse.", html: sec(`background:${TINT};color:${text}`, `
    <div style="text-align:center;margin-bottom:52px">${kick("Mark your calendar")}${h2w("Three dates worth collecting")}</div>
    <div data-stagger="rise" style="display:grid;${AUTO(260)};gap:36px;max-width:1040px;margin:0 auto">
      ${[["Sat 14 Jun", "Summer open night", "-2deg", bg], ["Sun 06 Jul", "Riverside market", "1.5deg", `color-mix(in srgb, ${accent} 18%, ${bg})`], ["Fri 22 Aug", "Late-night tour", "-1deg", bg]].map(([d, t, r, b]) =>
        `<a href="events.html" data-tilt data-tilt-max="7" style="display:block;color:${text};text-decoration:none;rotate:${r};filter:drop-shadow(0 16px 20px rgba(0,0,0,.18))"><div style="background:${b};${STAMP(9)}">
        ${pic("aspect-ratio:4/3;width:100%")}
        <div style="padding:16px 4px 6px;display:flex;justify-content:space-between;align-items:end;gap:10px"><div><span style="color:${primary};font-weight:700;font-size:14px">${d}</span><h3 style="margin:4px 0 0;font-size:21px">${t}</h3></div><b style="font-size:13px;color:${muted}">[Name]</b></div></div></a>`).join("\n      ")}
    </div>`) },

  { id: "we34", name: "Weekly class timetable", description: "A week of classes as columns of time slots, each column fading in after the last, with one highlighted session per day.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:36px">
      <div>${kick("Timetable")}${h2w("Your week with us")}</div>${btn("Book a class", "contact.html")}</div>
    <div data-stagger="fade" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px">
      ${[["Mon", [["07:00", "Wake-up stretch"], ["18:30", "Strong start"]]], ["Tue", [["09:00", "Gentle flow"], ["19:00", "Evening calm"]]], ["Wed", [["07:00", "Wake-up stretch"], ["12:15", "Lunch express"]]],
        ["Thu", [["09:00", "Gentle flow"], ["18:30", "Strong start"]]], ["Fri", [["07:00", "Wake-up stretch"], ["17:30", "Weekend warm-up"]]], ["Sat", [["10:00", "Family class"], ["11:30", "Open session"]]]].map(([d, slots], i) =>
        `<div style="background:${surface};border-radius:16px;padding:14px">
        <h3 style="margin:0 0 12px;font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:${muted}">${d}</h3>
        ${(slots as string[][]).map(([h, c], j) => `<p style="margin:0 0 8px;border-radius:12px;padding:12px;${(i + j) % 3 === 0 ? `background:${primary};color:#fff` : `background:${bg}`}"><span style="display:block;font-size:13px;opacity:.75">${h}</span><b style="font-size:15px">${c}</b></p>`).join("")}</div>`).join("\n      ")}
    </div>`) },

  { id: "we35", name: "Wide photo with vertical date columns", description: "One wide photo uncovered from the left, beside narrow coloured columns that each carry an upcoming date in vertical type; the columns rise in turn.", html: sec(`background:${surface};color:${text}`, `
    <style>.we35-c{transition:flex-grow .35s}.we35-c:hover{flex-grow:1.6}</style>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:32px">${h2w("Next at the venue")}${link("All events →", "events.html")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;min-height:460px">
      <div style="flex:4 1 300px;border-radius:22px;overflow:hidden;min-height:320px;display:flex">${pic("flex:1", 'data-mask="left"')}</div>
      <div data-stagger="rise" style="flex:1 1 260px;display:flex;gap:10px;min-height:420px">
        ${[["14 Jun", "Summer open night", primary, "#fff"], ["28 Jun", "Makers' market", INK, "#fff"], ["12 Jul", "Garden concert", ATINT, text]].map(([d, t, b, c]) =>
          `<a href="events.html" class="we35-c" style="flex:1;min-width:70px;background:${b};color:${c};border-radius:22px;padding:22px 0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-decoration:none"><b style="font-size:15px">${d.split(" ")[0]}</b><span style="writing-mode:vertical-rl;rotate:180deg;font-size:clamp(20px,2vw,26px);font-weight:700;white-space:nowrap">${t}</span><span style="font-size:13px;text-transform:uppercase;letter-spacing:.12em">${d.split(" ")[1]}</span></a>`).join("\n        ")}
      </div>
    </div>`) },

  { id: "we36", name: "Agenda beside a sign-up form", description: "The day's agenda as a numbered list sliding in from the left and a sign-up form sliding in from the right, with a button that follows the cursor.", html: sec(`background:${TINT};color:${text}`, `
    <div style="max-width:760px;margin-bottom:44px">${kick("Workshop · Saturday 21 June")}${h2p("A morning to learn something new")}</div>
    <div style="display:grid;${AUTO(320)};gap:clamp(28px,5vw,64px);align-items:start">
      <ol data-reveal="left" style="list-style:none;margin:0;padding:0;border-left:2px solid color-mix(in srgb, ${primary} 30%, ${bg})">
        ${[["09:30", "Coffee and hello", "Meet the group and the teacher."], ["10:00", "The basics", "Tools, materials and a first try."], ["11:00", "Make your own", "Start a piece to take home."], ["12:15", "Show and tell", "Share what you made, ask anything."]].map(([h, t, d]) =>
          `<li style="position:relative;padding:0 0 26px 28px"><span style="position:absolute;left:-8px;top:4px;width:14px;height:14px;border-radius:50%;background:${primary}"></span><span style="font-weight:700;color:${primary}">${h}</span><h3 style="margin:4px 0 4px;font-size:20px">${t}</h3><p style="margin:0;color:${muted}">${d}</p></li>`).join("")}
      </ol>
      <form data-reveal="right" action="mailto:" method="post" enctype="text/plain" style="display:grid;gap:14px;background:${bg};border-radius:20px;padding:clamp(22px,4vw,36px);box-shadow:0 24px 50px -36px rgba(0,0,0,.4)">
        <p style="margin:0;font-weight:700;font-size:19px">Save your seat · 8 left</p>
        ${field("Name", `<input type="text" name="name" autocomplete="name" style="${inputCss(false)}">`)}
        ${field("Email", `<input type="email" name="email" autocomplete="email" style="${inputCss(false)}">`)}
        ${field("Places", `<select name="places" style="${inputCss(false)}"><option>1</option><option>2</option><option>3</option></select>`)}
        <button type="submit" data-magnetic style="padding:14px;border:0;border-radius:999px;background:${primary};color:#fff;font:inherit;font-weight:700;cursor:pointer">Reserve my place</button>
        <p style="margin:0;color:${muted};font-size:14px">[street, city] · Questions? [phone number]</p>
      </form>
    </div>`) },
];

/* ---------------------------------------------------------------- news */
const NEWS: SectionVariant[] = [
  { id: "we37", name: "Broadsheet front page", description: "A newspaper front page with a masthead, a lead story whose photo is uncovered from the top, and ruled text columns that fade in.", html: sec(`background:color-mix(in srgb, ${surface} 60%, #f4efe4);color:${text};font-family:Georgia,'Times New Roman',serif`, `
    <div style="text-align:center;border-bottom:4px double ${text};padding-bottom:14px;margin-bottom:8px">
      <p style="margin:0 0 6px;font-family:system-ui,sans-serif;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:${muted}">The [Name] Gazette · Issue 42 · [year]</p>
      <h2 data-words style="margin:0;font-size:clamp(40px,8vw,104px);line-height:.95;letter-spacing:-.02em;font-weight:900">News from the house</h2></div>
    <p style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:0 0 30px;padding:6px 0;border-bottom:1px solid ${text};font-family:system-ui,sans-serif;font-size:13px"><span>[street, city]</span><span>Free to read</span><span>${link("All stories", "blog.html", text)}</span></p>
    <div style="display:grid;${AUTO(300)};gap:28px">
      <article style="grid-column:1/-1;display:grid;${AUTO(320)};gap:28px;padding-bottom:28px;border-bottom:1px solid ${border}">
        ${pic("aspect-ratio:16/10;width:100%", 'data-mask="down"')}
        <div><h3 style="margin:0 0 14px;font-size:clamp(28px,3.6vw,44px);line-height:1.05">New season, new rooms and a longer opening day</h3><p style="margin:0 0 16px;line-height:1.7;font-size:18px">After months of quiet work behind the scenes, we're ready to show you what's changed. Here's everything you need to know before your next visit.</p>${link("Read the full story →", "blog.html")}</div></article>
      ${[["Meet the newest member of the team", "She joins us after ten years abroad and brings fresh ideas with her."], ["Five things we learned this spring", "Small lessons from a busy season, shared honestly."], ["A thank-you to our neighbours", "How the street came together for our charity weekend."]].map(([t, d], i) =>
        `<article data-reveal="fade" data-delay="${i * 140}" style="${i ? `border-left:1px solid ${border};padding-left:24px` : ""}"><h3 style="margin:0 0 10px;font-size:22px;line-height:1.15">${t}</h3><p style="margin:0 0 12px;line-height:1.65;color:${muted}">${d}</p><a href="blog.html" style="color:${text};font-family:system-ui,sans-serif;font-size:14px;font-weight:700">Continue</a></article>`).join("\n      ")}
    </div>`) },

  { id: "we38", name: "Headline ticker over a lead story", description: "A moving band of the latest headlines runs above one big lead story with a photo that leans toward the mouse.", html: `<section style="background:${bg};color:${text};padding:0 0 clamp(56px,8vw,112px)">
  <div data-marquee style="background:${INK};color:#fff;padding:14px 0;font-weight:600">
    <div class="marquee-track">${["Latest: new opening hours from Monday", "Spring workshop places now open", "We've been shortlisted for a local award", "Gift cards are back in stock", "Our new space opens next month"].map((t) => `<span style="padding:0 28px;white-space:nowrap"><span aria-hidden="true" style="color:color-mix(in srgb, ${accent} 70%, #fff)">●</span> ${t}</span>`).join("")}</div>
  </div>
  <div style="max-width:1200px;margin:0 auto;padding:clamp(48px,7vw,96px) 24px 0;display:grid;${AUTO(320)};gap:clamp(28px,5vw,64px);align-items:center">
    <div data-tilt data-tilt-max="4">${pic("aspect-ratio:4/3;width:100%;border-radius:8px")}</div>
    <div data-reveal="rise">
      ${kick("Top story")}${h2p("We're opening a second home across town", "font-size:clamp(30px,4.4vw,54px)")}
      ${lede("More space, longer hours and a garden at the back. Here is what changes for you, and what stays exactly the same.")}
      <p style="margin:26px 0 0;display:flex;gap:16px;align-items:center;flex-wrap:wrap">${btn("Read more", "blog.html")}<span style="color:${muted};font-size:14px">4 min read · by [Name]</span></p>
    </div>
  </div>
</section>` },

  { id: "we39", name: "Posts in topic tabs", description: "Tabs for news, guides and stories; each tab shows a short row of posts that rise in turn, under a heading that builds word by word.", html: sec(`background:${surface};color:${text}`, `${pillTabs("we39-tabs")}
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:28px">${h2w("From the journal")}${link("Browse everything →", "blog.html")}</div>
    <div class="we39-tabs" data-tabs>
      <div role="tablist" aria-label="Post topics">${tab("we39", 1, "News", true)}${tab("we39", 2, "Guides", false)}${tab("we39", 3, "Stories", false)}</div>
      ${[["News", ["New hours from Monday", "Shortlisted for an award", "Our autumn programme"]], ["Guides", ["How to prepare for your first visit", "Choosing the right option", "A beginner's checklist"]], ["Stories", ["A day behind the counter", "Why we started", "The regulars who became friends"]]].map(([k, ts], i) =>
        panel("we39", i + 1, `<div data-stagger="rise" style="display:grid;${AUTO(260)};gap:20px">${(ts as string[]).map((t, j) => `<a href="blog.html" style="display:block;background:${bg};border-radius:${j === 0 ? "20px" : "8px"};padding:14px;color:${text};text-decoration:none">${pic("aspect-ratio:3/2;width:100%;border-radius:" + (j === 0 ? "12px" : "4px"))}<span style="display:block;margin:14px 4px 4px;color:${primary};font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.1em">${k}</span><b style="display:block;margin:0 4px 6px;font-size:20px;line-height:1.25">${t}</b></a>`).join("")}</div>`)).join("\n      ")}
    </div>`) },

  { id: "we40", name: "Lead post with a most-read list", description: "A tall lead post whose photo is uncovered from the left, beside a numbered most-read list sliding in from the right.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(28px,5vw,60px)">
      <a href="blog.html" style="display:block;color:${text};text-decoration:none">
        ${pic("aspect-ratio:4/5;width:100%;border-radius:20px", 'data-mask="left"')}
        <span style="display:block;margin:18px 0 6px;color:${muted};font-size:14px">Feature · 6 min read</span>
        <b style="display:block;font-size:clamp(26px,3vw,38px);line-height:1.1;letter-spacing:-.01em">The quiet craft behind every single thing we make</b></a>
      <div>
        ${h2w("Most read this week", "font-size:clamp(26px,3vw,38px);margin-bottom:20px")}
        <ol data-stagger="right" style="list-style:none;margin:0;padding:0">
          ${["Ten small changes for a calmer home", "What to expect on your first visit", "Behind the scenes of our biggest project", "Answers to the questions we hear most", "A short history of our street"].map((t, i) =>
            `<li style="display:flex;gap:18px;align-items:start;padding:18px 0;border-bottom:1px solid ${border}"><span style="flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:${i === 0 ? primary : TINT};color:${i === 0 ? "#fff" : primary};font-weight:800">${i + 1}</span><div><a href="blog.html" style="color:${text};text-decoration:none;font-weight:700;font-size:18px;line-height:1.3">${t}</a><p style="margin:4px 0 0;color:${muted};font-size:14px">[Name] · 3 min</p></div></li>`).join("\n          ")}
        </ol>
      </div>
    </div>`) },

  { id: "we41", name: "Horizontal timeline of updates", description: "Recent updates hung from a horizontal line with dots and dates, sliding in from the left one after another.", html: sec(`background:${TINT};color:${text}`, `
    <div style="margin-bottom:48px">${kick("What's new")}${h2w("A year of updates, at a glance")}</div>
    <ul data-stagger="left" style="list-style:none;margin:0;padding:0;display:grid;${AUTO(220)};gap:0 18px;position:relative">
      ${[["Jan", "New booking system", "Book and change visits online, any time."], ["Apr", "Garden reopened", "Seats outside for the warmer months."], ["Jul", "Evening hours", "Open until eight on Wednesdays."], ["Oct", "Gift cards", "Any amount, sent straight to an inbox."]].map(([m, t, d], i) =>
        `<li style="padding-top:34px;border-top:3px solid ${i === 3 ? accent : primary};position:relative;padding-bottom:26px"><span style="position:absolute;top:-11px;left:0;width:19px;height:19px;border-radius:50%;background:${bg};border:4px solid ${i === 3 ? accent : primary}"></span><span style="font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${primary}">${m} [year]</span><h3 style="margin:8px 0 6px;font-size:21px">${t}</h3><p style="margin:0 0 12px;color:${muted};line-height:1.55">${d}</p><a href="blog.html" style="color:${text};font-weight:600;font-size:14px">Details</a></li>`).join("\n      ")}
    </ul>`) },

  { id: "we42", name: "Photos with overlapping text panels", description: "Three post cards whose text panels overlap the bottom of their photos, offset to one side; the cards rise in turn and lean toward the mouse.", html: sec(`background:${surface};color:${text}`, `
    <div style="text-align:center;margin-bottom:48px">${kick("Blog")}${h2w("Fresh from the blog")}</div>
    <div data-stagger="rise" style="display:grid;${AUTO(280)};gap:28px 24px">
      ${[["Guide", "How to get the most from your visit"], ["Story", "Meet the people behind the counter"], ["News", "Everything new this season"]].map(([k, t], i) =>
        `<a href="blog.html" data-tilt data-tilt-max="5" style="display:block;color:${text};text-decoration:none;padding-bottom:10px">${pic("aspect-ratio:1/1;width:88%;border-radius:4px" + (i % 2 ? ";margin-left:12%" : ""))}
        <div style="position:relative;margin:-90px ${i % 2 ? "16%" : "0"} 0 ${i % 2 ? "0" : "16%"};background:${i === 1 ? INK : bg};color:${i === 1 ? "#fff" : text};padding:22px;border-radius:4px;box-shadow:0 20px 40px -26px rgba(0,0,0,.4)"><span style="font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.7">${k} · [year]</span><b style="display:block;margin-top:8px;font-size:21px;line-height:1.25">${t}</b></div></a>`).join("\n      ")}
    </div>`) },

  { id: "we43", name: "Press mentions with counters", description: "A strip of publication names fading in, a few press quotes beneath, and counting figures for features and interviews.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:24px;align-items:end;margin-bottom:40px">
      <div>${kick("In the press")}${h2w("What the papers are saying")}</div>
      <p style="margin:0;display:flex;gap:36px;flex-wrap:wrap"><span><b style="display:block;font-size:44px;line-height:1;color:${primary}"><span data-count>36</span></b><span style="color:${muted}">features</span></span><span><b style="display:block;font-size:44px;line-height:1;color:${primary}"><span data-count>12</span></b><span style="color:${muted}">interviews</span></span></p></div>
    <ul data-stagger="fade" style="list-style:none;margin:0 0 40px;padding:22px 0;border-top:1px solid ${border};border-bottom:1px solid ${border};display:flex;flex-wrap:wrap;justify-content:space-around;gap:18px 40px;color:${muted}">
      ${[["The Daily Ledger", "Georgia,serif;font-style:italic"], ["CITY WEEKLY", "system-ui,sans-serif;letter-spacing:.2em"], ["Morning Post", "Georgia,serif"], ["the local", "system-ui,sans-serif;font-weight:900"], ["Home & Garden", "Georgia,serif;font-variant:small-caps"]].map(([n, f]) => `<li style="font-family:${f};font-size:22px">${n.replace("&", "&amp;")}</li>`).join("")}
    </ul>
    <div style="display:grid;${AUTO(280)};gap:20px">
      ${[["A small business doing big, thoughtful things.", "The Daily Ledger"], ["The kind of place every neighbourhood needs.", "Morning Post"], ["Worth the trip across town, every time.", "City Weekly"]].map(([q, s], i) =>
        `<figure data-reveal="rise" data-delay="${i * 120}" style="margin:0;background:${surface};border-radius:14px;padding:26px"><blockquote style="margin:0 0 14px;font-family:Georgia,serif;font-size:21px;line-height:1.4">"${q}"</blockquote><figcaption style="color:${muted};font-size:14px">— ${s}</figcaption></figure>`).join("\n      ")}
    </div>
    <p style="margin:30px 0 0">${link("Press kit and contacts →", "contact.html")}</p>`) },

  { id: "we44", name: "Newsletter issues archive", description: "Past newsletter issues as big numbered rows that fade in, next to a sticky sign-up card that rises into place.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(28px,5vw,64px);align-items:start">
      <div>
        ${kick("The newsletter")}${h2w("Every issue, in one place")}
        <ul data-stagger="fade" style="list-style:none;margin:30px 0 0;padding:0">
          ${[["24", "Spring is here, and so are the long evenings", "Apr [year]"], ["23", "Five quiet changes you might have missed", "Mar [year]"], ["22", "A letter from the founder", "Feb [year]"], ["21", "Plans for the year ahead", "Jan [year]"]].map(([n, t, d]) =>
            `<li><a href="blog.html" style="display:grid;grid-template-columns:auto 1fr;gap:6px 22px;align-items:baseline;padding:20px 0;border-top:1px solid ${border};color:${text};text-decoration:none"><span style="font-size:clamp(34px,4vw,52px);font-weight:800;line-height:1;color:${primary};letter-spacing:-.03em">No.${n}</span><span><b style="display:block;font-size:19px;line-height:1.3">${t}</b><span style="color:${muted};font-size:14px">${d}</span></span></a></li>`).join("\n          ")}
        </ul>
      </div>
      <div data-reveal="rise" style="position:sticky;top:24px;background:${primary};color:#fff;border-radius:24px;padding:clamp(26px,4vw,40px)">
        <h3 style="margin:0 0 10px;font-size:clamp(24px,2.6vw,32px)">Get the next one</h3>
        <p style="margin:0 0 22px;color:rgba(255,255,255,.82);line-height:1.6">One short email a month. Unsubscribe with a click.</p>
        <form action="#" method="post" style="display:grid;gap:12px">${field("Email", `<input type="email" name="email" autocomplete="email" style="${inputCss(true)}">`, true)}<button type="submit" data-magnetic style="padding:14px;border:0;border-radius:999px;background:#fff;color:${primary};font:inherit;font-weight:700;cursor:pointer">Subscribe</button></form>
      </div>
    </div>`) },
];

/* ---------------------------------------------------------------- resume */
const RESUME: SectionVariant[] = [
  { id: "we45", name: "Sidebar CV with dark column", description: "A two-column CV: a dark sidebar with a round portrait that opens like an iris and contact details, and a main column of roles rising in turn.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));background:${bg};border-radius:24px;overflow:hidden;box-shadow:0 30px 60px -40px rgba(0,0,0,.4)">
      <aside style="background:${DARK};color:#fff;padding:clamp(26px,4vw,40px)">
        ${pic("width:140px;height:140px;border-radius:50%;margin-bottom:22px", 'data-mask="circle"', "portrait")}
        <h2 data-words style="margin:0 0 6px;font-size:clamp(28px,3vw,36px);color:#fff">[Name]</h2><p style="margin:0 0 26px;color:${W1}">Designer and project lead</p>
        <dl style="margin:0;display:grid;gap:12px;font-size:15px">${[["Phone", "[phone number]"], ["Email", "[email address]"], ["Based in", "[street, city]"]].map(([k, v]) => `<div><dt style="color:${W1};font-size:12px;letter-spacing:.12em;text-transform:uppercase">${k}</dt><dd style="margin:2px 0 0;overflow-wrap:anywhere">${v}</dd></div>`).join("")}</dl>
        <p style="margin:26px 0 8px;color:${W1};font-size:12px;letter-spacing:.12em;text-transform:uppercase">Languages</p><p style="margin:0">English · Spanish · French</p>
      </aside>
      <div style="padding:clamp(26px,4vw,48px);grid-column:span 2">
        <h3 style="margin:0 0 20px;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:${accent}">Experience</h3>
        <ul data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;gap:24px">
          ${[["Lead designer", "Studio North", "2020 – now", "Leads a team of six across brand, print and web."], ["Senior designer", "Field & Co.", "2016 – 2020", "Shaped the look of forty-plus client launches."], ["Designer", "Harbour Press", "2013 – 2016", "Books, posters and the odd album cover."]].map(([r, c, y, d]) =>
            `<li style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:4px 24px;padding-bottom:22px;border-bottom:1px solid ${border}"><span style="color:${muted};font-size:14px">${y}</span><div style="grid-column:span 2"><b style="font-size:19px">${r}</b> <span style="color:${muted}">· ${c.replace("&", "&amp;")}</span><p style="margin:6px 0 0;line-height:1.6">${d}</p></div></li>`).join("\n          ")}
        </ul>
        <p style="margin:26px 0 0">${btn("Download CV", "#")}</p>
      </div>
    </div>`) },

  { id: "we46", name: "Skill rings with counters", description: "Skills shown as round progress rings with a counting percentage in the middle, popping in one after another under a word-by-word heading.", html: sec(`background:${bg};color:${text};text-align:center`, `
    ${kick("Skills")}${h2w("What I bring to a team", "margin-bottom:48px")}
    <ul data-stagger="scale" style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:34px 20px">
      ${[["Planning", 92], ["Design", 88], ["Writing", 76], ["Leading", 84], ["Research", 70]].map(([k, v], i) =>
        `<li><div style="width:150px;max-width:100%;aspect-ratio:1/1;margin:0 auto 14px;border-radius:50%;background:conic-gradient(${i % 2 ? accent : primary} ${v}%,${surface} 0);display:grid;place-items:center"><div style="width:78%;aspect-ratio:1/1;border-radius:50%;background:${bg};display:grid;place-items:center;font-size:30px;font-weight:800"><span data-count>${v}%</span></div></div><h3 style="margin:0;font-size:18px">${k}</h3></li>`).join("\n      ")}
    </ul>
    <p data-reveal="fade" style="margin:44px auto 0;max-width:560px;color:${muted};line-height:1.6">Self-rated, honestly. Happy to talk through any of these in more depth.</p>`) },

  { id: "we47", name: "Experience in tabs by role", description: "Tabs for each past role; each panel shows the place, years, a short summary and highlights that slide in, under a heading built word by word.", html: sec(`background:${TINT};color:${text}`, `${pillTabs("we47-tabs")}
    <div style="margin-bottom:28px">${kick("Career")}${h2w("Where I've worked")}</div>
    <div class="we47-tabs" data-tabs>
      <div role="tablist" aria-label="Roles">${tab("we47", 1, "Studio North", true)}${tab("we47", 2, "Field and Co.", false)}${tab("we47", 3, "Harbour Press", false)}</div>
      ${[["Lead designer", "2020 – now", "Leading a small team on brand, print and digital projects for local and national clients."], ["Senior designer", "2016 – 2020", "Took projects from first sketch to launch, and mentored three junior designers."], ["Designer", "2013 – 2016", "Learned the trade on books, posters and packaging, with a lot of late nights."]].map(([r, y, d], i) =>
        panel("we47", i + 1, `<div style="display:grid;${AUTO(300)};gap:28px;background:${bg};border-radius:22px;padding:clamp(22px,4vw,40px)"><div><h3 style="margin:0 0 4px;font-size:clamp(24px,2.8vw,32px)">${r}</h3><p style="margin:0 0 16px;color:${primary};font-weight:700">${y}</p><p style="margin:0;line-height:1.65;color:${muted}">${d}</p></div><ul data-stagger="left" style="list-style:none;margin:0;padding:0;display:grid;gap:12px">${["Grew the client list by a third", "Ran weekly reviews for the team", "Won two regional design awards"].map((h) => `<li style="display:flex;gap:12px;align-items:center">${check()}<span>${h}</span></li>`).join("")}</ul></div>`)).join("\n      ")}
    </div>`) },

  { id: "we48", name: "Certificates as a badge cloud", description: "Education and awards as a cloud of pills and circular seals in different colours that pop in one by one, beside a short summary that slides in.", html: sec(`background:${surface};color:${text}`, `
    <div style="display:grid;${AUTO(300)};gap:clamp(32px,6vw,80px);align-items:center">
      <div data-reveal="left">${kick("Education and awards")}${h2p("Always learning")}
        ${lede("A degree, a handful of certificates and a few prizes collected along the way.")}
        <p style="margin:22px 0 0">${link("Full list on request →", "contact.html")}</p></div>
      <ul data-stagger="scale" style="list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:14px;align-items:center">
        ${[["BA in Design", "pill", primary, "#fff"], ["Award", "seal", accent, "#fff"], ["Project management", "pill", bg, text], ["First aid", "pill", TINT, text], ["2019", "seal", INK, "#fff"], ["Typography course", "pill", bg, text], ["Public speaking", "pill", ATINT, text], ["Best newcomer", "seal", primary, "#fff"], ["Spanish B2", "pill", bg, text], ["Mentor of the year", "pill", INK, "#fff"]].map(([t, s, b, c], i) =>
          s === "seal"
            ? `<li style="width:110px;height:110px;border-radius:50%;background:${b};color:${c};display:grid;place-items:center;text-align:center;padding:12px;font-weight:800;font-size:14px;outline:2px dashed ${b};outline-offset:5px;rotate:${i % 2 ? 8 : -8}deg">${t}</li>`
            : `<li style="background:${b};color:${c};border:1px solid ${border};border-radius:999px;padding:12px 20px;font-weight:600;font-size:${i % 3 ? 16 : 19}px">${t}</li>`).join("\n        ")}
      </ul>
    </div>`) },

  { id: "we49", name: "Project carousel with roles", description: "A sliding row of past projects, each with a picture, the year, the role played and the result, under a heading that rises word by word.", html: sec(`background:${bg};color:${text}`, `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:20px;margin-bottom:36px"><div>${kick("Selected work")}${h2w("Projects I'm proud of")}</div>${btn("Work with me", "contact.html", "", "data-magnetic")}</div>
    <div class="ui-carousel" data-carousel aria-label="Projects" style="--carousel-item:min(380px,86%)">
      <ul class="ui-carousel-track">
        ${[["Town library rebrand", "Lead designer", "Visits up 30% in a year"], ["Harbour food festival", "Art director", "12,000 visitors"], ["Family clinic website", "Project lead", "Bookings doubled"], ["Local makers guide", "Editor", "Three print runs"]].map(([t, r, o], i) =>
          `<li><article style="border:1px solid ${border};border-radius:${i % 2 ? "4px" : "22px"};overflow:hidden;background:${surface}">${pic("aspect-ratio:4/3;width:100%")}<div style="padding:22px"><p style="margin:0 0 6px;display:flex;justify-content:space-between;color:${muted};font-size:14px"><span>${r}</span><span>${2024 - i * 2}</span></p><h3 style="margin:0 0 12px;font-size:22px">${t}</h3><span style="display:inline-block;background:${TINT};color:${primary};border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700">${o}</span></div></article></li>`).join("\n        ")}
      </ul>
    </div>`) },

  { id: "we50", name: "Tilted ID card with year strip", description: "A profile shown as a tilted ID card that leans toward the mouse, with a strip of career years below that rise in turn and counting totals.", html: sec(`background:${TINT};color:${text};overflow:hidden`, `
    <div style="display:grid;${AUTO(320)};gap:clamp(36px,6vw,88px);align-items:center">
      <div data-tilt data-tilt-max="8" style="justify-self:center;width:100%;max-width:380px;background:${bg};border-radius:22px;padding:28px;rotate:-4deg;box-shadow:0 34px 60px -34px rgba(0,0,0,.5);border-top:14px solid ${primary}">
        <div style="display:flex;gap:18px;align-items:center;margin-bottom:22px">${pic("width:96px;height:116px;border-radius:12px;flex:none", "", "portrait")}<div><p style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${muted}">Profile</p><b style="display:block;font-size:24px;line-height:1.15">[Name]</b><span style="color:${muted}">Project lead</span></div></div>
        <dl style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:14px">${[["Based in", "[street, city]"], ["Available", "From [year]"], ["Phone", "[phone number]"], ["Email", "[email address]"]].map(([k, v]) => `<div><dt style="color:${muted};font-size:12px">${k}</dt><dd style="margin:2px 0 0;font-weight:600;overflow-wrap:anywhere">${v}</dd></div>`).join("")}</dl>
        <div aria-hidden="true" style="margin-top:20px;height:34px;background:repeating-linear-gradient(90deg,${text} 0 2px,transparent 2px 5px,${text} 5px 6px,transparent 6px 10px);opacity:.75"></div>
      </div>
      <div>
        ${kick("About me")}${h2w("Ten years of making things work")}
        <p style="display:flex;gap:36px;flex-wrap:wrap;margin:26px 0 30px"><span><b style="display:block;font-size:42px;line-height:1;color:${primary}"><span data-count>60+</span></b><span style="color:${muted}">projects</span></span><span><b style="display:block;font-size:42px;line-height:1;color:${primary}"><span data-count>25</span></b><span style="color:${muted}">clients</span></span></p>
        <ol data-stagger="rise" style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,110px),1fr));gap:8px">
          ${[["2013", "First job"], ["2016", "Senior role"], ["2020", "Team lead"], ["Now", "Open to work"]].map(([y, t], i) => `<li style="background:${i === 3 ? primary : bg};color:${i === 3 ? "#fff" : text};border-radius:12px;padding:14px"><b style="display:block;font-size:20px">${y}</b><span style="font-size:14px;opacity:.8">${t}</span></li>`).join("")}
        </ol>
      </div>
    </div>`) },
];

export const PACK_E: Record<string, SectionVariant[]> = {
  features: FEATURES,
  testimonials: TESTIMONIALS,
  contact: CONTACT,
  events: EVENTS,
  news: NEWS,
  resume: RESUME,
};
