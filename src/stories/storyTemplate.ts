/**
 * Shared render helpers for the standard story template.
 *
 * Every component's stories follow the same shape (CLAUDE.md → Marobase working rules):
 *
 *   Default · Variants (one grid) · Sizes (one grid) · States (one grid)
 *
 * The three grid stories are structurally identical across ~30 components, so the
 * wrapper lives here once instead of being pasted into every file. Specimens are
 * labelled so a reviewer can read the grid without opening the controls panel.
 */

import { QA_COMPONENTS } from './qa/liquidskyMap'

export interface Specimen {
  /** Caption shown above the specimen. */
  label: string
  /** Props merged over the story's base args. */
  args: Record<string, unknown>
  /** Optional inner markup for components driven by slots. */
  slot?: string
}

interface GridOptions {
  /** Grid column width; `1fr` stacks one specimen per row. Default: auto-fit at 260px. */
  columns?: string
  /** Class added to each rendered component. */
  itemClass?: string
}

/**
 * Builds a Storybook `render` function that lays specimens out in a labelled grid.
 *
 * @param component  the component under test, keyed by the tag used in `template`
 * @param specimens  one entry per variant / size / state
 */
export function grid(
  component: Record<string, unknown>,
  specimens: Specimen[],
  options: GridOptions = {},
) {
  const columns = options.columns ?? 'repeat(auto-fit, minmax(260px, 1fr))'
  const name = Object.keys(component)[0]

  return (args: Record<string, unknown>) => ({
    components: component,
    setup: () => ({ args, specimens }),
    template: `
      <div class="sb-grid" style="display: grid; grid-template-columns: ${columns}; gap: var(--mp-space-24);">
        <div v-for="(s, index) in specimens" :key="index" class="sb-grid__item" style="min-width: 0;">
          <div class="sb-grid__label" style="
            margin-bottom: var(--mp-space-8);
            font-size: var(--mp-fontSize-11);
            font-weight: var(--mp-fontWeight-semibold);
            letter-spacing: var(--mp-text-eyebrow-letterSpacing);
            text-transform: uppercase;
            color: var(--text-muted);
          ">{{ s.label }}</div>
          <${name} v-bind="{ ...args, ...s.args }" ${options.itemClass ? `class="${options.itemClass}"` : ''}>
            <template v-if="s.slot" #default><span v-html="s.slot" /></template>
          </${name}>
        </div>
      </div>
    `,
  })
}

/**
 * Single-column variant of `grid` — for components that need the full content
 * width to be legible (page headers, toolbars, empty states, list rows).
 */
export function stack(component: Record<string, unknown>, specimens: Specimen[]) {
  return grid(component, specimens, { columns: '1fr' })
}

/**
 * The "In LiquidSky" line at the top of a reference component's docs page: the LiquidSky
 * names (their `Mp*` and `MpV*` components) whose design is this component, read from
 * `qa/liquidskyMap.ts` so the names are kept in one place.
 *
 * Prepend it to `parameters.docs.description.component` and give the file the `liquidsky` tag.
 *
 * @param componentId  the Storybook id before `--`, e.g. `molecules-mpdialog`
 */
export function liquidskyDocs(componentId: string): string {
  const names = [...new Set(
    QA_COMPONENTS
      .filter((entry) => entry.stories.some((story) => story.id.startsWith(`${componentId}--`)))
      .flatMap((entry) => entry.liquidsky),
  )]
  if (!names.length) return ''
  const list = names.map((name) => `\`${name}\``).join(' · ')
  return `> **In LiquidSky:** ${list} — these take their design from this page. [Every LiquidSky name](?path=/docs/liquidsky--docs)\n\n`
}

/**
 * The banner at the top of a Transitional component's docs page: it is for the current app only,
 * and why. Prepend it to `parameters.docs.description.component` (before `liquidskyDocs()`), title
 * the story `Transitional/…` and give the file the `transitional` tag.
 * `npm run transitional:check` holds the three together.
 *
 * @param why  one sentence: what future Maropost has in its place
 */
export function transitionalDocs(why: string): string {
  return `> **Transitional: for the current app only.** ${why} Do not use it in a new design. [What Transitional means](?path=/docs/transitional-overview--docs)\n\n`
}

/** The bulk actions the stories offer: one label and one icon per action, in every story. */
const BULK_ACTIONS = {
  fulfill: { label: 'Mark fulfilled', icon: 'package-check' },
  export: { label: 'Export', icon: 'download' },
  tag: { label: 'Tag', icon: 'tag' },
  move: { label: 'Move to folder', icon: 'folder-input' },
  cancel: { label: 'Cancel orders', icon: 'ban', danger: true },
  delete: { label: 'Delete', icon: 'trash-2', danger: true },
} as const

export type BulkAction = keyof typeof BULK_ACTIONS

/**
 * The buttons inside an `MpFloatingBulkBar`, for a story's `template:`.
 *
 * Every story gets the same button the app's most common bar uses (`size="small"
 * variant="text"`, icon first, `text-none`), the same label and icon for the same action, and
 * the destructive action last in `text-error`, whatever order the story lists them in. A story
 * names its actions; it does not write the markup, so the bars cannot drift apart.
 *
 *   `<MpFloatingBulkBar …>${bulkActions(['move', 'delete'], { move: 'bulkMoveOpen = true' })}</MpFloatingBulkBar>`
 *
 * @param actions   which actions to show
 * @param handlers  an expression for `@click`, by action
 */
export function bulkActions(actions: BulkAction[], handlers: Partial<Record<BulkAction, string>> = {}): string {
  const ordered = [...actions].sort((a, b) => Number('danger' in BULK_ACTIONS[a]) - Number('danger' in BULK_ACTIONS[b]))
  return ordered.map((action) => {
    const { label, icon } = BULK_ACTIONS[action]
    const danger = 'danger' in BULK_ACTIONS[action]
    const click = handlers[action] ? ` @click="${handlers[action]}"` : ''
    return `<v-btn size="small" variant="text" class="text-none${danger ? ' text-error' : ''}" prepend-icon="${icon}"${click}>${label}</v-btn>`
  }).join('\n')
}
