---
description: Work with share image (OG) generation
agent: build
---

For OG image tasks: reference `src/utils/og-image-core.mjs`, which draws the cards, and `scripts/generate-og-images.mjs`, which writes them to `public/og/*.png` at build time. Test changes by running `node scripts/generate-og-images.mjs` and opening the PNGs.
