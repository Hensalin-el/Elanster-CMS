/* rebrand.mjs — send OUR generated HTML to an AI API and rewrite copy only.
   No scraping. No reference code or media is sent.

   Env:
     AI_API_KEY   (required)
     AI_BASE_URL  default https://api.openai.com/v1
     AI_MODEL     default gpt-4o-mini
*/
import fs from 'node:fs';
import path from 'node:path';

const key = process.env.AI_API_KEY;
if (!key) {
  console.error('Set AI_API_KEY first.');
  process.exit(1);
}

const base = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
const model = process.env.AI_MODEL || 'gpt-4o-mini';
const pageDir = 'website';
const outDir = 'website/rebranded';
const prompt = fs.readFileSync('website/tools/REBRAND_PROMPT.md', 'utf8');
const brief = fs.readFileSync(process.argv[2] || 'website/data/brief.md', 'utf8');

fs.mkdirSync(outDir, { recursive: true });

const pages = process.argv.slice(3).length
  ? process.argv.slice(3)
  : fs.readdirSync(pageDir).filter(f => f.endsWith('.html'));

for (const name of pages) {
  const file = path.join(pageDir, name);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');

  const body = {
    model,
    temperature: 0.2,
    messages: [
      { role: 'system', content: prompt + '\n\nBRIEF:\n' + brief },
      { role: 'user', content: 'Rewrite this HTML file only as instructed:\n\n' + html }
    ]
  };

  try {
    const res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(res.status + ' ' + (await res.text()).slice(0, 200));
    const data = await res.json();
    let text = data.choices?.[0]?.message?.content || '';
    text = text.replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/, '');
    fs.writeFileSync(path.join(outDir, name), text);
    console.log('Wrote', path.join(outDir, name));
  } catch (e) {
    console.error('Failed', name, e.message);
  }
}
