---
paths:
  - "src/styles/shell-variants.css"
  - "src/views/DashboardView.vue"
  - ".storybook/preview.css"
  - "src/design-tokens/tokens.json"
---

# The page background and the dashboard's top bar are decided

- **Light page background** (`--mp-canvas-bed` in `src/styles/shell-variants.css`): near-white `--mp-color-neutral-50` (#f9f9f9) with faint dots at 8% (`--mp-canvas-dot-alpha`), framed by the nav gray (#eaedf2). This is the Vitaheal sales click-through Figma frame (file `CMIZjqVzQfvpvGUKxQgCHp`, node `2:159`). Dark stays the canvas tier with 8% dots. Storybook's story canvas uses the same bed.
- **Dashboard top bar** (`.dashboard-page-header` in `src/views/DashboardView.vue`): the title and date row paint the card surface, `--surface-primary` (white in light), as one band with the cards. Deepak asked for this on 14 Dec ("use card like bg for this section"), replacing the nav-colour bar.

Do not change either one, even if a screenshot, a Figma frame or an earlier message in this chat seems to ask for it. Ask Deepak first, in words.

## Why

These went back and forth: gray page background on 8 Dec, near-white the same evening, gray again on 14 Dec (PR #84), then near-white once more on 14 Dec after a side-by-side check with the Figma frame showed the layout matched and only the panel colour differed. Deepak chose the Figma. With a gray panel the page blends into the nav instead of reading as a panel. The same day he asked for the dashboard's title and date row to take the card colour instead of the nav colour.

## The guard

`npm run canvas:check` (`scripts/check-canvas-colours.mjs`) runs first in the Vercel build, so a branch that changes either one fails its preview and production builds, and the live site stays on the last good version. If it fails on an older branch, merge master into it. To change the look on purpose, change the script's expectation in the same PR, with Deepak's OK.
