import { test } from "node:test";
import assert from "node:assert/strict";
import { fillPhotos, sitePhotos } from "../src/lib/sitephotos";

const files = [
  { path: "index.html", content: `<img src="images/garden.jpg"><img src="images/logo.png"><div style="background:url('https://cdn.example.com/a.webp')"></div><img src="data:image/png;base64,xx">` },
  { path: "about/team.html", content: `<img src="../images/team.jpg"><img src="https://cdn.example.com/b.jpg">` },
] as never;

test("the site's own photos are found, logos and inline data are skipped, paths fit the page", () => {
  assert.deepEqual(sitePhotos(files, "index.html"), ["images/garden.jpg", "https://cdn.example.com/a.webp", "images/team.jpg", "https://cdn.example.com/b.jpg"]);
  assert.deepEqual(sitePhotos(files, "about/team.html"), ["../images/team.jpg", "https://cdn.example.com/b.jpg", "../images/garden.jpg", "https://cdn.example.com/a.webp"]);
  assert.deepEqual(sitePhotos(files, "index.html", true), ["https://cdn.example.com/a.webp", "https://cdn.example.com/b.jpg"]);
});

test("empty picture frames get the photos in turn; without photos nothing changes", () => {
  const block = `<div role="img" aria-label="Placeholder picture" style="aspect-ratio:4/3"></div><div role="img" aria-label="Placeholder portrait" style="width:64px"></div><div role="img" aria-label="Placeholder picture" style="x:y"></div>`;
  const out = fillPhotos(block, ["a.jpg", "b.jpg"]);
  assert.equal((out.match(/background:url\('a\.jpg'\)/g) ?? []).length, 2);
  assert.match(out, /aria-label="Portrait \(replace with a description\)" style="width:64px;background:url\('b\.jpg'\)/);
  assert.ok(!/Placeholder/.test(out));
  assert.equal(fillPhotos(block, []), block);
});
