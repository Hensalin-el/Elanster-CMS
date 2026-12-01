import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { siteTokens, paintedTokens } from "../src/lib/sitetokens";

test("a site without named colour variables gets its painted colours, never a size variable", () => {
  const css = `:root{--token-a1:#c2410c;--text-decoration:var(--x);--line-height:var(--y)}body{background:#fbf8f4;color:#1c1917}.btn{background:var(--token-a1)}.tag{color:#c2410c}.h{color:#c2410c}`;
  const t = siteTokens([{ path: "index.html", content: `<html><head><style>${css}</style></head><body></body></html>` }] as DraftFile[], "index.html");
  assert.equal(t["--primary"], "#c2410c"); assert.equal(t["--background"], "#fbf8f4"); assert.equal(t["--text"], "#1c1917");
  assert.ok(!Object.values(t).some((v) => /decoration|line-height/.test(v)), JSON.stringify(t));
  assert.deepEqual(paintedTokens(""), {});
});
