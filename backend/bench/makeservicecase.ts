/* Makes a bench case from a product or service index file and a reference. Usage: npx tsx bench/makeservicecase.ts <index.md> <reference url> <case id> */
import { readFileSync, writeFileSync } from "node:fs";
import { indexFormFill, parseProductIndex } from "../src/lib/productindex";

const [file = "../docs/service-index-example-cleaning.md", reference = "https://accrue.framer.ai/", id = "accrue-brightnest"] = process.argv.slice(2);
const text = readFileSync(file, "utf8"); const ix = parseProductIndex(text).index; const f = indexFormFill(ix) as Record<string, string | string[]>;
const brief = { name: f.name, kind: f.purpose, about: f.about, audience: f.audience || "", goals: (f.goals as string[]) ?? [], tone: "Friendly", color: f.color || "#2563eb", mode: "Light", pages: ["Home"],
  services: f.services || "", pains: f.pains || "", different: f.different || "", limits: f.limits || "", phone: f.phone || "", email: f.email || "", whatsapp: f.whatsapp || "", address: ix.times.address || "", language: "English", fidelity: "close", imageStyle: "reference" };
const refName = new URL(reference).hostname.split(".")[0].replace(/^./, (x) => x.toUpperCase());
writeFileSync(`bench/cases/${id}.json`, JSON.stringify({ id, reference, refName, about: `${refName} layout for a service business (${ix.name}), from its index; skills from ${ix.skills.join(", ") || "none"}.`, brief, existing: text, skills: ix.skills.join("\n") }, null, 2));
console.log(`bench/cases/${id}.json`, { service: ix.service, features: ix.features.length, skills: ix.skills });
