#!/usr/bin/env node
/**
 * Keeps the page background and the dashboard's top bar as Deepak chose them
 * (PR #84, 2026-12-14). They were made on 8 Dec and undone by mistake the same
 * evening, so this runs before every Vercel build: a branch that takes them out
 * fails its build, and the live site stays on the last good version.
 *
 *   - Light page bed (`--mp-canvas-bed`) is the nav gray, with dots at 14%.
 *   - The dashboard's title and date row paint the nav's own surface.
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
    expect: '--mp-canvas-bed: var(--mp-color-light-navSurfaceGray);',
    what: 'the light page background is the nav gray',
  },
  {
    file: 'src/styles/shell-variants.css',
    selector: 'html',
    expect: '--mp-canvas-dot-alpha: 0.14;',
    what: 'the light page background’s dots are at 14%',
  },
  {
    file: 'src/views/DashboardView.vue',
    selector: '.dashboard-page-header',
    expect: 'background: var(--mp-nav-surface);',
    what: 'the dashboard’s top bar takes the nav colour',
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
  console.error('This look was chosen on purpose (PR #84). If this branch is an older one,')
  console.error('merge master into it. To change the look on purpose, update')
  console.error('scripts/check-canvas-colours.mjs in the same PR, with Deepak’s OK.\n')
  process.exit(1)
}

console.log(`canvas colours: ${checks.length} checks pass`)
