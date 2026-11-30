import { test } from "node:test";
import assert from "node:assert/strict";

test("a church site gets no photos of sleeping people, war, funerals or tombs", async () => {
  const { photoOkFor } = await import("../src/lib/stockphotos");
  for (const title of ["Sleeping church congregation", "Praying for Ukraine", "The Culpeper Monument at the Church of St. Peter", "Church funeral", "Abandoned chapel ruin"]) assert.equal(photoOkFor("church interior", { title, tags: [{ name: "church" }, { name: "chapel" }] }, "Church"), false, title);
  assert.equal(photoOkFor("church interior", { title: "Church Interior", tags: [] }, "Church"), true);
});
