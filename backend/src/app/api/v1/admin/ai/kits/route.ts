import { admin, json } from "@/lib/http";
import { BUILD_KITS, MAX_KITS } from "@/lib/designkits";

/** The design kits a build can read (the research kits are used by the research step only). No network call: the list is part of the code.
    Only these fields are sent: never the GitHub link or a kit's text. */
export const GET = admin(async () => json({
  kits: BUILD_KITS.map((k) => ({ id: k.id, name: k.name, by: k.by, group: k.group, about: k.about, licence: k.licence, repo: k.repo, chars: k.chars, on: k.on })),
  max: MAX_KITS,
}), { superOnly: true });
