import { admin, json } from "@/lib/http";
import { briefSchema, buildDesign } from "@/lib/aibrief";
import { buildMasterPrompt } from "@/lib/masterprompt";
import { hasAiKey } from "@/lib/aisite";

/** The client's answers → design.json and PROMPT.md (no AI is called, so this is instant and free). PROMPT.md is exactly the prompt
    ai/generate sends (buildMasterPrompt): the review screen used to show buildPrompt, a different text, so what the person read was not what the AI got. */
export const POST = admin(async (req) => {
  const brief = briefSchema.parse(await req.json()); const design = buildDesign(brief);
  return json({ design, promptMd: buildMasterPrompt({ brief, design }), aiReady: hasAiKey() });
}, { superOnly: true });
