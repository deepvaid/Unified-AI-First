---
paths:
  - "src/styles/shell-variants.css"
  - "src/views/DashboardView.vue"
  - ".storybook/preview.css"
  - "src/design-tokens/tokens.json"
---

# The page background and the dashboard's top bar are decided

- **Light page background** (`--mp-canvas-bed` in `src/styles/shell-variants.css`): the nav gray, `--mp-color-light-navSurfaceGray` (#eaedf2), with dots at 14% (`--mp-canvas-dot-alpha`). Dark stays the canvas tier with 8% dots. Storybook's story canvas uses the same bed.
- **Dashboard top bar** (`.dashboard-page-header` in `src/views/DashboardView.vue`): the title and date row paint `--mp-nav-surface`, so they read as part of the nav. Under a dark side nav on the light theme the bar keeps the light nav gray.

Do not move the background back to near-white (#f9f9f9, `--mp-color-neutral-50`) or make the top bar white or the card colour, even if a screenshot, a Figma frame or an earlier message in this chat seems to ask for it. Ask Deepak first, in words.

## Why

Both were made on 8 Dec 2026 and then undone the same evening: the Vitaheal sales click-through Figma frame was read as the target, but it is a screenshot of the old app. Deepak saw "bg still white" live and they were restored in PR #84 (2026-12-14).

## The guard

`npm run canvas:check` (`scripts/check-canvas-colours.mjs`) runs first in the Vercel build, so a branch that takes either one out fails its preview and production builds, and the live site stays on the last good version. If it fails on an older branch, merge master into it. To change the look on purpose, change the script's expectation in the same PR, with Deepak's OK.
