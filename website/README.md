# Cadence Cloud — standalone site

Plain HTML, CSS and JS. No framework, no build step.

## Pages

- `index.html` — home
- `services.html`
- `labs.html`
- `sign-up.html` — contact form
- `404.html`

## Components

All components are in `index.html` / `services.html` / `labs.html`:

- header + text-roll nav
- hero + product window (tilt)
- guided tour chips
- big word-by-word statement
- feature split + product tiles
- service rows with sticky heading
- sticky process steps
- stats counters
- ticker strip
- pricing plans
- FAQ with smooth height
- CTA band
- footer + wordmark

Styling: `css/style.css`
Motion: `js/motion.js`, `js/galaxy.js`, `js/spec-player.js`

## Use your own image as the background

1. Put the file in `website/images/` (for example `my-galaxy.jpg`).
2. Open `css/style.css` and add to `:root`:

```css
:root {
  --galaxy-image: url("../images/my-galaxy.jpg");
}
```

That replaces the generated SVG. No other code changes needed.

For a vector, use the same pattern:

```css
:root {
  --galaxy-image: url("../images/my-stars.svg");
}
```

## Run locally

```bash
node C:\Users\hemal\AppData\Local\Temp\oc-draft\serve-website.js
```

Then open `http://localhost:4174/`.

Or open `index.html` directly in a browser.

## Motion pipeline

- `tools/measure-motion.js` — paste into DevTools on a page you may inspect; records numbers only.
- `tools/build-motion.mjs` — turns the measurements into `js/motion-spec.js` + `css/spec.css`.
- `js/spec-player.js` — replays the measured scroll motion.

## Asset pipeline

See `tools/ASSET_PIPELINE.md` and `tools/import-assets.mjs`.

Only use images/vectors you own, have a licence for, or that come from a free
source. The importer refuses unknown licences.
