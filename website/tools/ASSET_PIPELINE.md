# Asset pipeline (owned / licensed only)

This pipeline will not download assets from a site you do not own or licence.
If you buy the reference template, its assets become licensed — add them to the
manifest and this script will import them.

## 0. Optional: scan a page you own

This only inventories URLs from a site you own or have permission to copy.
It does not download. It writes `license: "UNKNOWN"`, which the importer refuses
until you set a real licence.

```bash
node website/tools/scan-page.mjs https://my-own-site.com
node website/tools/scan-page.mjs https://my-own-site.com --allow-host cdn.my-own-site.com
```

It blocks Framer-template hosts and only keeps same-origin assets by default.

## 1. Put your licensed assets in a manifest

Copy `website/data/assets.example.json` to `website/data/assets.json` and fill it:

```json
{
  "confirm": "I own or have a licence for every asset in this list",
  "assets": [
    { "url": "https://.../hero.jpg", "file": "hero.jpg", "license": "owned", "credit": "My company" }
  ]
}
```

Allowed licenses: `owned`, `licensed`, `cc0`, `public-domain`, `unsplash`, `pexels`, `pixabay`.

## Free-source only

If you want to use only free assets, use `--free-only`. It refuses any URL that
is not from a known free-source domain:

```bash
node website/tools/import-assets.mjs website/data/assets.json --free-only
```

Allowed free domains: Unsplash, Pexels, Pixabay, Wikimedia Commons, NASA.
You still must use the **original URL** from that source, not a copy hosted on
another website.

## 2. Dry run

```bash
node website/tools/import-assets.mjs website/data/assets.json --dry-run
```

## 3. Import

```bash
node website/tools/import-assets.mjs website/data/assets.json
```

Files go to `website/images/imported/` and a credit log is written to
`website/data/asset-credits.json`.

## 4. Use an image as the galaxy

In `website/css/style.css`, change:

```css
background: #0b0c0e url("../images/galaxy.svg") center / cover no-repeat fixed;
```

to your imported file:

```css
background: #0b0c0e url("../images/imported/hero.jpg") center / cover no-repeat fixed;
```

## 5. Rebrand the copy

Read `website/tools/REBRAND_PROMPT.md`, then run:

```bash
set AI_API_KEY=your-key
node website/tools/rebrand.mjs
```

## 6. Motion

Measure numbers only:

1. Open a page you have the right to inspect.
2. Paste `website/tools/measure-motion.js` into DevTools Console.
3. Run `node website/tools/build-motion.mjs website/data/motion-spec.json`.

## What this pipeline does not do

- It does not copy HTML, CSS, JS, images, videos or vectors from a paid template.
- It does not bypass logins or paywalls.
- It does not invent company facts, testimonials, prices or addresses.
