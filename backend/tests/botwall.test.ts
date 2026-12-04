import { test } from "node:test";
import assert from "node:assert/strict";
import { isBotWall, isLauncher, BOT_WALL_PROBE } from "../src/lib/botwall";
import { matchTaste } from "../src/lib/tastematch";
import type { Ref } from "../src/lib/framerrefs";

test("a Cloudflare check page is a bot wall, a real website is not", () => {
  assert.ok(isBotWall("Just a moment...", "themeforest.net Performing security verification This website uses a security service to protect against malicious bots."));
  assert.ok(isBotWall("", "", true));
  assert.ok(!isBotWall("Grace Harbour Church", "Sunday worship in English at 9:00 am. Join us this Sunday. ".repeat(60)));
  assert.ok(!isBotWall("Agrace", "Embracing all with redeeming love. Our latest articles. Frequently asked questions."));
});

test("marketplace launchers are recognised by their address, real demos are not", () => {
  assert.ok(isLauncher("https://themeforest.net/item/agrace/full_screen_preview/47879940"));
  assert.ok(isLauncher("https://preview.themeforest.net/item/x/full_screen_preview/1"));
  assert.ok(!isLauncher("https://bethel-church.webflow.io/"));
  assert.ok(!isLauncher(undefined));
});

test("the in-page probe is valid ES5-style code that returns a boolean", () => {
  const fn = new Function("document", `return ${BOT_WALL_PROBE};`);
  assert.equal(fn({ title: "Just a moment...", body: { innerText: "Performing security verification" }, querySelector: () => null }), true);
  assert.equal(fn({ title: "Church", body: { innerText: "Welcome. Sunday at 9." }, querySelector: () => null }), false);
});

test("the AI picks a reference it can open before one behind a marketplace launcher with the same points", () => {
  const ref = (slug: string, preview: string): Ref => ({ source: "other", slug, name: slug, creator: null, categories: ["church"], categoryLabels: ["Church"], url: "https://x.test/" + slug, description: "Church website template", tags: ["Church"], status: "", image: null, preview, price: null });
  const r = matchTaste({ kind: "Church", styles: ["Editorial"] }, [ref("aaa-launcher", "https://themeforest.net/item/a/full_screen_preview/1"), ref("zzz-live", "https://zzz.webflow.io/")]);
  assert.equal(r.matches[0].slug, "zzz-live");
  assert.equal(r.matches[0].seeable, true);
  assert.equal(r.matches[1].seeable, false);
  assert.ok(r.matches[1].reasons.some((x) => /security check/.test(x)));
});
