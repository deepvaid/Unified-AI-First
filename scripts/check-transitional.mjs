#!/usr/bin/env node
/**
 * Keeps Transitional components apart from the design system (decided with Deepak, 2026-12-14).
 *
 * A Transitional component exists only so the current live app can wear the Marobase skin;
 * future Maropost, which this sandbox designs, does not use it. They all live in
 * `src/components/transitional/` and are filed under Storybook's `Transitional` bucket.
 * The one place allowed to use them is the replica of the current live app, `src/current/` (served at
 * `/current`): it *is* the current app they were designed for. Nothing else may import from the
 * replica, apart from the router that mounts it.
 *
 * This runs before every Vercel build and fails when:
 *
 *   - a file outside that folder and outside `src/current/` imports from it (a sandbox page or a
 *     design-system component has started to depend on something that is meant to be retired);
 *   - a file outside `src/current/`, other than the router, imports from the replica;
 *   - a story is written inside `src/current/` (the replica has no stories);
 *   - a story in the folder is not titled `Transitional/…` or lacks the `transitional` tag;
 *   - a story or docs page outside the folder uses that title or tag.
 *
 * To use one of these in future Maropost, promote it: move the file to `src/components/`, retitle
 * its story into a tier and drop the tag. See Storybook › Transitional › Overview.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const FOLDER = 'src/components/transitional/'
const CONSUMER = 'src/current/'
const ROUTER = 'src/router/index.ts'

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'generated' ? [] : files(path)
    return /\.(vue|ts|tsx|mdx)$/.test(entry.name) ? [path] : []
  })
}

const IMPORT = /(?:from|import)\s*\(?\s*['"][^'"]*\btransitional\/[^'"]*['"]/
const REPLICA_IMPORT = /(?:from|import)\s*\(?\s*['"](?:@|\.\.?)\/(?:[^'"]*\/)?current\/[^'"]*['"]/
const TITLE = /title[:=]\s*['"`]Transitional\//
const TAG = /tags:\s*\[[^\]]*['"]transitional['"]/

const failures = []
for (const path of files(join(root, 'src'))) {
  const file = relative(root, path)
  const text = readFileSync(path, 'utf8')
  const inside = file.startsWith(FOLDER)
  const consumer = file.startsWith(CONSUMER)
  const story = /\.stories\.tsx?$/.test(file)

  if (!inside && !consumer && IMPORT.test(text)) {
    failures.push(`${file} imports a Transitional component. Future Maropost does not use these; promote the component first.`)
  }
  if (!consumer && file !== ROUTER && REPLICA_IMPORT.test(text)) {
    failures.push(`${file} imports from the replica of the current app (${CONSUMER}). Only the router mounts it.`)
  }
  if (consumer && story) {
    failures.push(`${file}: the replica of the current app has no stories.`)
  }
  if (!inside && (TITLE.test(text) || (story && TAG.test(text)))) {
    failures.push(`${file} uses the Transitional title or tag but is not in ${FOLDER}.`)
  }
  if (inside && story && !(TITLE.test(text) && TAG.test(text))) {
    failures.push(`${file} needs the title \`Transitional/…\` and the \`transitional\` tag.`)
  }
}

if (failures.length) {
  console.error('\nTransitional components are not kept apart:\n')
  for (const line of failures) console.error(`  ✗ ${line}`)
  console.error('\nSee Storybook › Transitional › Overview, or the header of scripts/check-transitional.mjs.\n')
  process.exit(1)
}

console.log('transitional: nothing outside the folder depends on it, and its stories are marked')
