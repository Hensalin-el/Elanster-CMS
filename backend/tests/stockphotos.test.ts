import { test } from "node:test";
import assert from "node:assert/strict";

test("a church site gets no photos of sleeping people, war, funerals or tombs", async () => {
  const { photoOkFor } = await import("../src/lib/stockphotos");
  for (const title of ["Sleeping church congregation", "Praying for Ukraine", "The Culpeper Monument at the Church of St. Peter", "Church funeral", "Abandoned chapel ruin"]) assert.equal(photoOkFor("church interior", { title, tags: [{ name: "church" }, { name: "chapel" }] }, "Church"), false, title);
  assert.equal(photoOkFor("church interior", { title: "Church Interior", tags: [] }, "Church"), true);
});

test("a clinic gets no military, cosmetic or historical photos", async () => {
  const { photoOkFor } = await import("../src/lib/stockphotos");
  for (const title of ["Doctor performing Fraxel consultation", "Doctor Spurzheim his consulting room", "U.S. Air Force medical team", "UFPU-11 MEDICAL TEAM navy", "Hospital ward 1890 engraving"]) assert.equal(photoOkFor("clinic reception", { title, tags: [] }, "Physiotherapy clinic"), false, title);
  assert.equal(photoOkFor("clinic reception", { title: "Reception clinical physiology", tags: [] }, "Physiotherapy clinic"), true);
  assert.equal(photoOkFor("church interior", { title: "The Church of the Disciples, 1875", tags: [{ name: "church" }] }, "Church"), true, "old church photos stay allowed for churches");
});

test("a restaurant gets food and dining photos, never a former cinema or a sign", async () => {
  const { photoOkFor } = await import("../src/lib/stockphotos");
  for (const title of ["Former Granada Cinema Maidstone", "Italian restaurant sign Providence", "Abandoned restaurant building"]) assert.equal(photoOkFor("restaurant interior", { title, tags: [] }, "Italian restaurant"), false, title);
  for (const title of ["Pasta in a meat sauce at an Italian restaurant", "Restaurant Kitchen", "Free Italian Restaurant photo"]) assert.equal(photoOkFor("restaurant interior", { title, tags: [] }, "Italian restaurant"), true, title);
});
