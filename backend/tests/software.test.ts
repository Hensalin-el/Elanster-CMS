import { test } from "node:test";
import assert from "node:assert/strict";
import { probeSite } from "../src/lib/sitecheck";
import type { DraftFile } from "../src/db/schema";

const page = (body: string): DraftFile => ({ path: "index.html", content: `<!doctype html><html lang="en"><head><title>Home</title><meta name="viewport" content="width=device-width"></head><body><main><h1>Acme</h1>${body}</main></body></html>` } as DraftFile);
const sw = (files: DraftFile[], kind = "SaaS") => probeSite(files, { kind } as Parameters<typeof probeSite>[1]).find((c) => c.id === "software");

test("a software site with no product, pricing, trial or proof is told what is missing", () => {
  const c = sw([page("<p>Hello</p>")])!;
  assert.equal(c.status, "warn");
  for (const w of ["show the product", "pricing", "try it", "proof"]) assert.ok(c.detail.includes(w), w);
});
test("a software site with a drawn product, pricing, a demo button and proof passes; other kinds are not checked", () => {
  const body = `<div data-sample role="img" aria-label="Dashboard of sample data"></div><h2>Pricing</h2><a href="#">Book a demo</a><p>Trusted by teams</p>`;
  assert.equal(sw([page(body)])!.status, "ok");
  assert.equal(sw([page("<p>Hello</p>")], "Restaurant"), undefined);
});
