import { onUnmounted, ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpNotificationsMenu from './MpNotificationsMenu.vue'
import { useNotifications, type AppNotification } from '@/stores/useNotifications'
import { NOTIFICATIONS } from '@/stories/fixtures'
import { liquidskyDocs } from '@/stories/storyTemplate'
import { overlayDocs } from '@/stories/decorators'

const meta = {
  title: 'Molecules/MpNotificationsMenu',
  component: MpNotificationsMenu,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpnotificationsmenu') + `
### Overview
\`MpNotificationsMenu\` is the app bar's notification centre, aligned with the real product's
feed: a bell trigger whose unread badge **wraps** the button (the app's \`v-badge\` convention,
capped at 99+), opening a \`role="dialog"\` panel of notification rows — **one generic icon**
(the real system carries no classification, so severity iconography would be invented), the
message with an **absolute timestamp** ("Aug 26, 2026 at 02:40 AM"), a **download action** on
report/export rows — with "See all" (→ the /notifications page) and "Mark all read" in the
header, and an \`MpEmptyState\` when the feed is empty. The row itself is the shared
\`notifications/NotificationRow\`, used by the panel and the page.

It is **store-driven** — it reads \`useNotifications\` (items, unread count) and calls
\`markRead\`/\`markAllRead\` on it, exactly like the app bar reads the accounts and theme stores.
Another app with a feed of its own (the partner portal) passes it as \`feed\` and keeps what was
read itself, on \`read\` and \`readAll\`; there is no See all then. Attrs fall through to the bell button, so the app bar passes
\`class="appbar-action-btn"\` for its 40px utility-button treatment.

**Use when:** the global app bar needs its notification bell. This is a singleton surface —
one per app frame.

**Don't use when:** a page needs an inline activity feed (compose \`MpListRow\`s directly —
see the ActivityFeed story on MpListRow) or a transient confirmation (that's \`useToast\`).

### Usage
\`\`\`html
<MpNotificationsMenu class="appbar-action-btn" />
\`\`\`

### 🟢 Do's
- **Do** keep timestamps absolute ("Aug 26, 2026 at 02:40 AM") — this feed mirrors the real
  centre, which never shows relative times.
- **Do** set \`downloadable\` only on rows that genuinely produce a file (reports, exports) —
  the trailing action is a promise.

### 🔴 Don'ts
- **Don't** render a second bell anywhere — one notification centre per frame.
- **Don't** push transient confirmations into the store — auto-dismissing feedback is
  \`useToast\`'s job; notifications are a persistent, catch-up feed.

### A11y
- **Provides:** the trigger's \`aria-label\` carries the live unread count
  ("Notifications, 3 unread"), \`aria-haspopup="dialog"\` (the panel has a header and a
  button — it is a dialog, not a \`role="menu"\`), and Vuetify wires \`aria-expanded\`; the
  panel is \`role="dialog"\` with an accessible name; every row is a real button
  (\`MpListRow clickable\`) with an sr-only "Unread — " prefix; the download button carries a
  per-row \`aria-label\` and swallows its click (it never marks the row read); the badge is
  decorative (the label already announces the count).
- **Consumer must:** nothing — the component is self-contained.
- **Gaps:** no \`aria-live\` region announces count changes while the panel is closed (the
  pre-existing app-bar gap, carried over); the download action is a prototype stub (toast).

### Controls
State comes from \`useNotifications\` unless \`feed\` is given. Each story seeds the store
in \`setup()\` and puts back what was there when it unmounts. The unread, all-read and empty
states are separate stories, not one grid, because the bell reads one store: two bells on a
canvas always show the same feed.
        `,
      },
    },
  },
} satisfies Meta<typeof MpNotificationsMenu>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Seeds the `useNotifications` store for one story and puts back what was there when the story
 * unmounts, so the seed never reaches another story's bell (the AppBar stories read the same
 * store). `open` clicks the bell after mount; those stories get their own frame on the docs page.
 */
function seededStory(seed: AppNotification[], open = false): Story {
  return {
    ...(open ? { parameters: overlayDocs('560px') } : {}),
    render: () => ({
      components: { MpNotificationsMenu },
      setup() {
        const store = useNotifications()
        const before = store.items
        store.items = seed.map((n) => ({ ...n }))
        onUnmounted(() => { store.items = before })
        return {}
      },
      template: `
        <div class="d-flex justify-end">
          <MpNotificationsMenu />
        </div>
      `,
    }),
    ...(open
      ? {
          play: async ({ canvasElement }) => {
            await new Promise((r) => setTimeout(r, 300))
            canvasElement.querySelector<HTMLElement>('[aria-label^="Notifications"]')?.click()
          },
        }
      : {}),
    args: {} as never,
  }
}

/** The resting trigger: bell + wrapping unread badge. Click it to open the panel. */
export const Default: Story = seededStory(NOTIFICATIONS as AppNotification[])

/** The open panel: See all + Mark all read in the header, generic-icon rows with absolute
 * times, unread dots, and download actions on the report/export rows — the download swallows
 * its click, so it never marks the row read or closes the panel. */
export const OpenPanel: Story = seededStory(NOTIFICATIONS as AppNotification[], true)

/** All caught up — the badge hides at zero unread and "Mark all read" disables. */
export const AllRead: Story = seededStory(
  (NOTIFICATIONS as AppNotification[]).map((n) => ({ ...n, read: true })),
  true
)

/** Empty feed — the panel composes MpEmptyState. */
export const Empty: Story = seededStory([], true)

/** Another app's own feed, as the partner portal gives it: it keeps what was read, and there is no See all. */
export const OwnFeed: Story = {
  render: () => ({
    components: { MpNotificationsMenu },
    setup() {
      const feed = ref<AppNotification[]>([
        { id: 'a', title: 'Fitline Sizes needs changes', time: 'Dec 30, 2026', read: false },
        { id: 'b', title: 'Packline Labels is approved', time: 'Dec 29, 2026', read: false },
        { id: 'c', title: 'Lumos Home gave Slotwise Delivery 5 stars', time: 'Dec 14, 2026', read: true },
      ])
      const read = (id?: string) => { feed.value = feed.value.map((one) => (!id || one.id === id ? { ...one, read: true } : one)) }
      return { feed, read }
    },
    template: '<div class="d-flex justify-end"><MpNotificationsMenu :feed="feed" @read="read($event)" @read-all="read()" /></div>',
  }),
  parameters: overlayDocs('480px'),
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    canvasElement.querySelector<HTMLElement>('[aria-label^="Notifications"]')?.click()
  },
}
