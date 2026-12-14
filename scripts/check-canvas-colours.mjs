#!/usr/bin/env node
/**
 * Keeps the page background and the dashboard's top bar as Deepak chose them
 * (2026-12-14). They changed back and forth on 8 Dec and again on 14 Dec, so
 * this runs before every Vercel build: a branch that changes them fails its
 * build, and the live site stays on the last good version.
 *
 *   - Light page bed (`--mp-canvas-bed`) is near-white #f9f9f9 with 8% dots,
 *     as in the Vitaheal sales click-through Figma frame (node 2:159).
 *   - The dashboard's title and date row paint the card surface.
 *   - Storybook's story canvas uses the same bed.
 *
 * To change the look on purpose, change the expectation here in the same PR,
 * with Deepak's OK, and say so in the PR description.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(root + path, 'utf8')

/** The declarations of the first rule whose selector is exactly `selector`. */
function ruleBody(css, selector) {
  const at = css.split('\n').findIndex((line) => line.trim() === `${selector} {`)
  if (at < 0) return null
  const rest = css.split('\n').slice(at + 1).join('\n')
  return rest.slice(0, rest.indexOf('}'))
}

const checks = [
  {
    file: 'src/styles/shell-variants.css',
    selector: 'html',
    expect: '--mp-canvas-bed: var(--mp-color-neutral-50);',
    what: 'the light page background is near-white (#f9f9f9), as in the Figma',
  },
  {
    file: 'src/styles/shell-variants.css',
    selector: 'html',
    expect: '--mp-canvas-dot-alpha: 0.08;',
    what: 'the light page background’s dots are faint (8%)',
  },
  {
    file: 'src/views/DashboardView.vue',
    selector: '.dashboard-page-header',
    expect: 'background: var(--surface-primary);',
    what: 'the dashboard’s title and date row take the card colour',
  },
  {
    file: '.storybook/preview.css',
    expect: 'var(--mp-canvas-bed',
    what: 'Storybook’s story canvas uses the page background',
  },
]

const failures = checks.filter(({ file, selector, expect }) => {
  const text = read(file)
  const scope = selector ? ruleBody(text, selector) : text
  return !scope || !scope.includes(expect)
})

if (failures.length) {
  console.error('\nThe page background or the dashboard’s top bar has changed:\n')
  for (const f of failures) {
    console.error(`  ✗ ${f.what}`)
    console.error(`    expected \`${f.expect}\`${f.selector ? ` in \`${f.selector} { }\`` : ''} in ${f.file}\n`)
  }
  console.error('This look was chosen on purpose (see .claude/rules/canvas-colours.md). If this branch is an older one,')
  console.error('merge master into it. To change the look on purpose, update')
  console.error('scripts/check-canvas-colours.mjs in the same PR, with Deepak’s OK.\n')
  process.exit(1)
}

console.log(`canvas colours: ${checks.length} checks pass`)
