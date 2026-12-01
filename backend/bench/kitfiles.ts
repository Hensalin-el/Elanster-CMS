/* Writes the motion kit files (css/kit.css, js/kit.js) for the given modules into a bench output folder, to open an agent-built site outside the CMS.
   Usage: npx tsx bench/kitfiles.ts <out-folder> stagger reveal stepper ... */
import fs from "node:fs";
import path from "node:path";
import { buildKit, pickKit } from "../src/lib/motionkit";

const [dir, ...mods] = process.argv.slice(2);
const k = buildKit(pickKit(mods));
for (const f of k.files) { const p = path.join(__dirname, "out", dir, f.path); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, f.content); }
console.log(k.files.map((f) => f.path).join(", "));
