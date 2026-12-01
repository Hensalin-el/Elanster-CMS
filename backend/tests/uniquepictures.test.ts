import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { uniquePictures, pictureUses } from "../src/lib/uniquepictures";

const pic = (p: string) => ({ path: p, content: "x", b64: true }) as DraftFile;
test("a photo shown twice on a site is swapped for an unused one; logos may repeat", () => {
  const files = [
    { path: "index.html", content: `<img src="images/a.jpg" alt=""><img src="images/logo.png" alt=""><img src="images/a.jpg" alt="">` },
    { path: "menu.html", content: `<img src="images/a.jpg" alt=""><img src="images/logo.png" alt="">` },
    pic("images/a.jpg"), pic("images/b.jpg"), pic("images/logo.png"),
  ] as DraftFile[];
  const r = uniquePictures(files, ["index.html", "menu.html"]);
  assert.equal(r.swapped, 1); assert.equal(r.repeatsLeft, 1);   // one fresh photo (b.jpg) for two repeats
  assert.match(r.files[0].content, /images\/a\.jpg[\s\S]*images\/b\.jpg/);
  assert.equal([...pictureUses(r.files)].filter(([, at]) => at.length > 1).length, 1, "a.jpg still repeats once; the logo is not counted");
});
