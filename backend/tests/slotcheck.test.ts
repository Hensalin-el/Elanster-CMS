import { test } from "node:test";
import assert from "node:assert/strict";
import type { BpSection } from "../src/lib/refblueprint";
import { classifyPageName, classifySection, contentFrom, matchedPages, pageCheck, pageNotes, slotCheck, slotNotes, slotText, supportedSections } from "../src/lib/slotcheck";

// the structure of a real church reference (measured from its live page), with generic wording of our own
const sec = (i: number, o: Partial<BpSection> & { head?: string; label?: string; tag?: string }): BpSection => ({
  i, y: 0, h: 600, tag: o.tag ?? "div", cls: o.cls ?? "section", ground: "#fff", dark: o.dark ?? false, gradient: false, layout: "left heading",
  eyebrow: o.label, heading: o.head ? { tag: i === 1 ? "h1" : "h3", text: o.head, size: 35, weight: 400, accents: [], align: "left" } : undefined,
  lead: o.lead, groups: o.groups ?? [], media: o.media ?? [], controls: [], motion: [], buttons: o.buttons ?? [],
});
const REF: BpSection[] = [
  sec(1, { head: "See what God can do through you", buttons: ["Next Steps", "Watch Online"], cls: "hero-section" }),
  sec(2, { groups: [{ n: 3, w: 371, h: 357, has: ["text"], sample: "Summer camps are open" }] }),
  sec(3, { head: "Welcome to our church", label: "GOD LOVES YOU", media: ["picture 523x450"], buttons: ["About Us"] }),
  sec(4, { head: "Watch our sermons", label: "LET IT REVIVE YOU", groups: [{ n: 4, w: 565, h: 270, has: ["picture", "title", "link or button", "numbers"], sample: "Where is God" }] }),
  sec(5, { head: "Events", groups: [{ n: 3, w: 371, h: 283, has: ["picture", "title", "link or button", "numbers"], sample: "Bible study Apr 25" }] }),
  sec(6, { head: "Our Ministries", label: "COME, GET INVOLVED", groups: [{ n: 5, w: 350, h: 350, has: ["picture", "link or button"], sample: "Kids" }] }),
  sec(7, { head: "Take your next step", label: "DON'T HESITATE", media: ["picture 523x450"], buttons: ["Next Steps"] }),
  sec(8, { cls: "footer-section", dark: true, groups: [{ n: 3, w: 86, h: 299, has: ["link or button"], sample: "PAGES Home" }] }),
];

test("each section of the reference is recognised for what it is, from its wording and its structure", () => {
  const kinds = REF.map((s, i) => classifySection(s, i === REF.length - 1));
  assert.deepEqual(kinds, ["hero", "highlights", "welcome", "people-cards", "dated-cards", "tiles", "cta-split", "footer"]);
  assert.equal(classifySection(sec(2, { head: "Plans and pricing" }), false), "pricing");
  assert.equal(classifySection(sec(3, { head: "Frequently asked questions" }), false), "faq");
  assert.equal(classifySection(sec(3, { groups: [{ n: 4, w: 1, h: 1, has: ["picture", "link or button"], sample: "" }] }), false), "tiles", "no heading: the structure decides");
});

const SMALL = contentFrom({ about: "A friendly neighbourhood church in Leith that meets on Sundays and welcomes first-time visitors.", services: "Sunday gathering, 10:00 at Mill Street Hall\nToddler group, Wednesdays 09:30\nFood bank, Fridays 14:00", phone: "0131 496 0000" });

test("a thin brief fills what it can, swaps what it can, and says exactly what is missing", () => {
  const s = slotCheck({ sections: REF }, SMALL);
  const by = (k: string) => s.find((x) => x.kind === k)!;
  assert.equal(by("hero").status, "filled"); assert.equal(by("welcome").status, "filled"); assert.equal(by("footer").status, "filled"); assert.equal(by("cta-split").status, "filled");
  assert.equal(by("dated-cards").status, "swap"); assert.match(by("dated-cards").with!, /Toddler group/);
  for (const k of ["highlights", "people-cards", "tiles"]) { assert.equal(by(k).status, "missing", k); assert.ok(by(k).question && by(k).question!.endsWith("?"), `${k} has a question`); }
  assert.ok(!s.some((x) => x.status === "missing" && x.with), "a missing slot is never given invented content");
  assert.equal(supportedSections(s), 7);
});

test("the same weekly times are not used for two different sections", () => {
  const s = slotCheck({ sections: REF }, SMALL); const used = s.filter((x) => x.with && /Toddler group/.test(x.with));
  assert.equal(used.length, 1);
});

test("a rich index fills every section, every section on the home page, and asks nothing", () => {
  const index = `# PRODUCT INDEX — Hope Fellowship\n\n## 1. Identity\n- Name: Hope Fellowship\n\n## 5. Times and places\n- Sunday: 10:00\n\n## 7. People\n### Ann Reid\n- Role: Pastor\n- One line about them: Leads the Sunday gathering.\n\n## 9. FAQ\n### When do you meet?\nSundays.\n### Is there parking?\nYes.\n\n## 10. Extra content\n- Events: Summer picnic, 14 June, 12:00; Harvest supper, 11 October, 18:00\n- Sermons: Hope in hard times, Ann Reid, 2 November\n- Announcements: Holiday club registration is open\n`;
  const rich = contentFrom({ about: "A friendly neighbourhood church in Leith.", services: "Toddler group\nFood bank\nYouth night", address: "12 Mill Street" }, index);
  assert.ok(rich.events.length >= 2 && rich.talks.length >= 1 && rich.announcements.length >= 1, JSON.stringify(rich));
  const s = slotCheck({ sections: REF }, rich);
  assert.deepEqual(s.map((x) => x.status), ["filled", "filled", "filled", "filled", "filled", "filled", "filled", "filled"]);
  assert.equal(supportedSections(s), 7);
  assert.deepEqual(slotNotes(s).slice(1), []);
});

test("the plan text lists every slot with its state and tells the planner not to invent", () => {
  const t = slotText(slotCheck({ sections: REF }, SMALL));
  assert.match(t, /^REFERENCE SLOTS \(the reference has 8 sections/);
  assert.match(t, /MISSING: nothing real to put here yet/); assert.match(t, /SWAP: their regular times/); assert.match(t, /never state a made-up fact/i);
  assert.match(t, /up to 7 sections/);
  assert.equal(slotText([]), "");
});

const MENU = ["Home", "Home Video", "Next Steps", "Sermons", "Events", "Ministries", "About", "Contact", "Give", "Staff"].map((name, i) => ({ name, href: i === 0 ? "/" : "/" + name.toLowerCase().replace(/\s+/g, "-") }));

test("pages of the reference's menu are recognised, and pages that are not content are skipped", () => {
  const kinds = MENU.map((m) => classifyPageName(m.name, m.href));
  assert.deepEqual(kinds, ["home", "skip", "cta-split", "people-cards", "dated-cards", "tiles", "welcome", "contact", "pricing", "people-cards"]);
  for (const n of ["Log in", "Privacy Policy", "Style Guide", "Search"]) assert.equal(classifyPageName(n), "skip", n);
});

test("the page check shows which reference pages the chosen pages already cover, which the content can fill, and which need content", () => {
  const p = pageCheck(MENU, ["Home", "About", "Services", "Contact"], SMALL);
  const by = (n: string) => p.find((x) => x.name === n)!;
  for (const n of ["Home", "About", "Contact", "Ministries"]) assert.equal(by(n).status, "have", `${n} is covered by a chosen page`);
  assert.equal(by("Home Video").status, "skip");
  assert.equal(by("Events").status, "swap"); assert.match(by("Events").with!, /Toddler group/);
  assert.equal(by("Next Steps").status, "can-add");
  for (const n of ["Sermons", "Give"]) { assert.equal(by(n).status, "missing", n); assert.ok(by(n).question!.endsWith("?")); }
  assert.equal(by("Staff").status, "have", "a second page of the same kind is covered by the first");
});

test("page notes summarise the gap, and 'match the reference' adds only the pages the content can fill", () => {
  const chosen = ["Home", "About", "Services", "Contact"]; const p = pageCheck(MENU, chosen, SMALL);
  const n = pageNotes(p, chosen);
  assert.match(n[0], /menu has 9 pages and you chose 4\. Your content could also fill: Next Steps, Events\. Nothing real yet for: Sermons, Give\./);
  assert.equal(n.length, 3);
  assert.deepEqual(matchedPages(chosen, p), ["Home", "About", "Services", "Contact", "Next Steps", "Events"]);
  assert.equal(matchedPages(chosen, p, 5).length, 5);
});

test("the notes give one question for each missing section and a one-line summary", () => {
  const n = slotNotes(slotCheck({ sections: REF }, SMALL));
  assert.match(n[0], /reference has 8 sections\. Your content fills 4, can stand in for 1, and has nothing for 3/);
  assert.equal(n.length, 4);
  assert.ok(n.some((x) => /sermons|talks/i.test(x)) && n.some((x) => /ministries|groups/i.test(x)) && n.some((x) => /announcements/i.test(x)));
});
