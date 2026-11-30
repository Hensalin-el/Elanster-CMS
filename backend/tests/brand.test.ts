import test from "node:test";
import assert from "node:assert/strict";
import { brandCheck, contrastIssues, enforceBrand, parseColor, contrastRatio } from "../src/lib/brand";
import type { DraftFile } from "../src/db/schema";

const css = (content: string): DraftFile => ({ path: "css/style.css", content });

test("reads colours and contrast", () => {
  const black = parseColor("#000")!; const white = parseColor("rgb(255,255,255)")!;
  assert.equal(Math.round(contrastRatio(black, white)), 21);
  assert.equal(parseColor("not-a-colour"), null);
});

test("finds dark text on a dark background", () => {
  const issues = contrastIssues([css(`.nav { color: #101010; background-color: #121212; } .ok { color: #fff; background: #111; }`)]);
  assert.equal(issues.length, 1);
  assert.match(issues[0].selector, /\.nav/);
});

test("makes the client's colour the main accent and uses named variables", () => {
  const files = [css(`:root{--primary:#00ff00;--accent:#ff0000} .btn{background:#ff0000;color:#fff}`)];
  const r = enforceBrand(files, "#123456");
  const out = r.files[0].content;
  assert.match(out, /#123456/);
  assert.doesNotMatch(out, /#ff0000/);
  assert.equal(brandCheck(r.files, "#123456").status, "ok");
});

test("the brand colour is set on the accent variable only, never on the text ON the accent or its hover shade", () => {
  const page: DraftFile = { path: "index.html", content: `<!doctype html><html><head><title>x</title></head><body><main>x</main></body></html>` };
  const r = enforceBrand([page, css(":root{--accent:#aa0000;--accent-hover:#880000;--on-accent:#ffffff;--primary-dark:#550000;--brand:#aa0000}")], "#1f5fbf");
  const theme = /data-el-theme="1">:root\{([^}]*)\}/.exec(r.files[0].content)?.[1] ?? "";
  assert.match(theme, /--accent:#1f5fbf/); assert.match(theme, /--brand:#1f5fbf/);
  assert.ok(!/--on-accent/.test(theme), `text on the accent must keep its own colour: ${theme}`);
  assert.ok(!/--accent-hover/.test(theme) && !/--primary-dark/.test(theme), `shades keep their own value: ${theme}`);
});

test("reports a brand colour that is not used", () => {
  const b = brandCheck([css(`.x{color:#fff;background:#222}`)], "#abcdef");
  assert.equal(b.status, "fail");
});
