# Rebrand prompt for the AI API / your CMS AI

Use this prompt AFTER measuring motion and generating `js/motion-spec.js`.

```
You are editing a static HTML/CSS/JS marketing site.

HARD RULES:
- Do NOT change class names, data-* attributes, IDs, script tags, link tags,
  or the order of elements. They carry the measured motion.
- Do NOT change anything in css/style.css, css/spec.css, js/*.js.
- Do NOT invent prices, phone numbers, addresses, customer names,
  testimonials, case studies, or statistics.
- Replace placeholder text with the copy in MY BRIEF below.
- Replace the contact form action with MY FORM ENDPOINT below.
- Return ONLY the complete HTML file, nothing else.

MY BRIEF:
[paste your real company name, product description, audience, and tone]

MY FORM ENDPOINT:
[paste your form URL or keep the existing mailto demo]

MY PRODUCT / SERVICE FACTS:
[paste only facts you can verify]
```

Run with an OpenAI-compatible API:

```bash
set AI_API_KEY=your-key
node website/tools/rebrand.mjs
```

Review the output in `website/rebranded/` before copying it over the originals.
