#!/usr/bin/env node
/**
 * Keeps the replica of the current live app (`src/current/`, served at `/current`) honest:
 * the live app's screens in the design system, with nothing of future Maropost in them.
 *
 * Fails when a file under `src/current/`:
 *   - imports a sandbox page (the Service, Chatbots and Merchandising screens excepted) or a future-Maropost part (Da Vinci's copilot, PLG, tours, this app's
 *     own user menu or notification centre, the stores behind them);
 *   - writes an address outside `/current` (every live path goes through `cur()`), or a named route;
 *   - uses a raw `v-dialog` or `v-alert`, or an `mdi-` icon;
 *   - paints a hex or rgb() colour or a raw px size in its styles (tokens only; 1px and 2px lines allowed);
 *   - reads a custom property nothing in `src/` defines (a misspelt token paints nothing);
 *   - holds an email address outside `example.*` (no live customer data in the repo).
 *
 * `npm run current:check`, or `node scripts/check-current-app.mjs <path>` for one folder.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const start = join(root, process.argv[2] ?? 'src/current')

function files(dir, pattern = /\.(vue|ts)$/) {
  if (statSync(dir).isFile()) return [dir]
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : files(path, pattern)
    return pattern.test(entry.name) ? [path] : []
  })
}

// Every custom property something in src/ declares: tokens, theme aliases, skins, component seams.
const DEFINED = new Set(
  files(join(root, 'src'), /\.(css|scss|vue)$/).flatMap((path) =>
    [...readFileSync(path, 'utf8').matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]),
  ),
)

const FORBIDDEN_IMPORTS = [
  // Service and ticketing are the target app's own screens (the product owner's ask, 17 Dec 2026).
  // So are a store's Merchandising screens, under the first-wave menu (the same day).
  // And the Chatbots flow. An account someone signed up for has a plan, a trial and setup steps, which the
  // target's own Plans, Account & Billing, trial-ended and Get started pages show (24 Dec 2026).
  [/['"]@\/views\/(?!GetStarted\.vue|Plg\/(?:PlansView|TrialEndedView)\.vue|Billing\/BillingView\.vue|Service\/Ticket|Service\/Chatbot|Settings\/pages\/service\/|Merchandising\/)/, 'a sandbox page (only the Service, Chatbots, Merchandising and plan screens are shown as they are)'],
  [/['"]@\/components\/copilot\/(?!voice\/DvOrbitOrb\.vue)/, "Da Vinci's copilot (only the orb in the top bar's DaVinci pill)"],
  [/['"]@\/components\/(plg\/(?!PlgTrial(?:Banner|Chip)\.vue|PlgTwoStepGate\.vue)|tour\/|onboarding\/)/, "a PLG, tour or onboarding part (only the trial's banner and chip and the two-step gate)"],
  [/MpUserDropdown|MpNotificationsMenu|MpDaVinciBot/, "this app's user menu, notification centre or Da Vinci (the replica has its own, in shell/)"],
  [/['"]@\/stores\/(useCopilot|usePlg|useDemoTour|useOnboarding|useTrialLab|useAccounts|useNotifications)['"]/, 'a store of future Maropost'],
]
// The one file that reads the target's account, plan and setup stores, for an account someone signed up for.
const TRIAL_ACCOUNT = 'src/current/kit/trialAccount.ts'
const LIVE_ROOT = /(['"`])\/(accounts|commerce|service|merchandise|neto|davinci|preview)\//g
// Where the live addresses are written down: the prefix itself and the menu, which builds them.
const ADDRESS_BOOK = new Set(['src/current/paths.ts', 'src/current/nav/currentMenu.ts'])
const NAMED_ROUTE = /(?::to="\{\s*name\s*:|push\(\{\s*name\s*:)/
const RAW = [
  [/<v-dialog\b/, 'a raw v-dialog (compose MpDialog or MpDrawerWrapper)'],
  [/<v-alert\b/, 'a raw v-alert (compose MpAlert)'],
  [/['"]mdi-/, 'an mdi- icon (use a Lucide name)'],
]
const EMAIL = /[\w.+-]+@([\w-]+)\.[a-z.]{2,}/gi

const failures = []
for (const path of files(start)) {
  const file = relative(root, path)
  const text = readFileSync(path, 'utf8')
  const style = (text.match(/<style[\s\S]*?<\/style>/g) ?? []).join('\n')

  for (const [pattern, what] of FORBIDDEN_IMPORTS) {
    if (file === TRIAL_ACCOUNT && what === 'a store of future Maropost') continue
    for (const line of text.split('\n')) {
      if (/^\s*import\b(?!\s+type\b)/.test(line) && pattern.test(line)) failures.push(`${file}: imports ${what}.`)
    }
  }
  for (const match of ADDRESS_BOOK.has(file) ? [] : text.matchAll(LIVE_ROOT)) {
    const before = text.slice(Math.max(0, match.index - 4), match.index)
    if (before !== 'cur(') failures.push(`${file}: the address ${match[0].slice(1)}… does not go through cur(), so it leaves /current.`)
  }
  if (NAMED_ROUTE.test(text)) failures.push(`${file}: a named route; replica links are /current addresses made with cur().`)
  for (const [pattern, what] of RAW) if (pattern.test(text)) failures.push(`${file}: ${what}.`)
  if (/#[0-9a-fA-F]{3,8}\b/.test(style)) failures.push(`${file}: a hex colour in its styles (use a token).`)
  if (/\brgba?\(\s*\d/.test(style)) failures.push(`${file}: an rgb() colour in its styles (use a token).`)
  for (const [, name] of style.matchAll(/var\((--[\w-]+)/g)) {
    if (!name.startsWith('--v-') && !DEFINED.has(name)) failures.push(`${file}: ${name} is not defined anywhere (a misspelt token paints nothing).`)
  }
  for (const px of style.match(/(?<![\w-])\d+(\.\d+)?px\b/g) ?? []) {
    if (px !== '1px' && px !== '2px') failures.push(`${file}: ${px} in its styles (use a token).`)
  }
  for (const match of text.matchAll(EMAIL)) {
    if (!/^example$/i.test(match[1])) failures.push(`${file}: the email ${match[0]} (sample data uses example.com).`)
  }
}

if (failures.length) {
  console.error('\nThe replica of the current app has problems:\n')
  for (const line of [...new Set(failures)]) console.error(`  ✗ ${line}`)
  console.error('\nSee docs/current-app/recipe.md.\n')
  process.exit(1)
}
console.log('current: the replica links only inside /current, uses no future-Maropost part, and paints with tokens')
