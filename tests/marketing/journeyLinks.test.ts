import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prerequisiteCopy, templateSetupById } from '../../src/stores/journeyTemplateSetup.ts'

// In-app template URLs use the same :accountId token as the registered routes.
test('journey prerequisites and template actions target registered pages', () => {
  const router = readFileSync(new URL('../../src/router/index.ts', import.meta.url), 'utf8')
  const paths = new Set(Array.from(router.matchAll(/\bpath:\s*['"]([^'"]+)['"]/g), m => m[1]))
  function check(path: string) {
    assert.ok(paths.has(path), `Unregistered journey destination: ${path}`)
  }
  for (const prerequisite of Object.values(prerequisiteCopy)) {
    if (prerequisite.action) check(prerequisite.action.path)
  }
  for (const template of Object.values(templateSetupById)) {
    for (const step of template.emails) if (step.link) check(step.link.path)
    for (const block of template.details) if (block.link?.href.startsWith('/')) check(block.link.href)
  }
})
