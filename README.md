# My Market Check

A phone app for my own stock tracking. It is a thinking aid, not SEBI-registered advice.

- `index.html`, `sw.js`, `manifest.json`, `icon.png`: the app (GitHub Pages).
- `data.enc`: my data, locked with a key that is not in this repository.
- `price-feed.gs`: Google Apps Script that returns Google Finance prices (up to 20 minutes late).
- `tools/pack.mjs`: makes `data.enc`.
