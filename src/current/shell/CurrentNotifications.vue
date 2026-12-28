<script setup lang="ts">
// The live app's notification centre (docs/current-app/specs/shell.md › Top bar › Bell): the bell
// with its count, and a panel with search, a kind filter, See all and Mark all read, rows grouped
// by day. Sample rows; the row itself is this app's NotificationRow, as in MpNotificationsMenu.
import { computed, mergeProps, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import NotificationRow from '@/components/notifications/NotificationRow.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import type { AppNotification } from '@/stores/useNotifications'
import { cur } from '../paths'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ accountId: string }>()
const router = useRouter()

type Kind = 'Imports' | 'Exports' | 'Reports' | 'Cleansing' | 'Spam alerts' | 'Errors' | 'Other'
interface Row extends AppNotification { day: string; kind: Kind }

const KINDS: { title: string; value: Kind | 'all'; icon: string; danger?: boolean }[] = [
  { title: 'All kinds', value: 'all', icon: 'layout-grid' },
  { title: 'Imports', value: 'Imports', icon: 'download' },
  { title: 'Exports', value: 'Exports', icon: 'upload' },
  { title: 'Reports', value: 'Reports', icon: 'file-text' },
  { title: 'Cleansing', value: 'Cleansing', icon: 'sparkles' },
  { title: 'Spam alerts', value: 'Spam alerts', icon: 'shield-alert' },
  { title: 'Errors', value: 'Errors', icon: 'circle-alert', danger: true },
  { title: 'Other', value: 'Other', icon: 'ellipsis' },
]

// The live count on the account the screens were captured from.
const UNREAD_TOTAL = 36
const rows = ref<Row[]>([
  { id: 'n1', day: 'Today', kind: 'Exports', title: 'Inventory Export 1042 Completed', time: 'Dec 15, 2026 at 09:12 AM', read: false, downloadable: true },
  { id: 'n2', day: 'Today', kind: 'Exports', title: 'Sales Orders Export 1041 Completed', time: 'Dec 15, 2026 at 08:47 AM', read: false, downloadable: true },
  { id: 'n3', day: 'Today', kind: 'Imports', title: 'Contacts Import 318 Completed', time: 'Dec 15, 2026 at 07:30 AM', read: false },
  { id: 'n4', day: 'Yesterday', kind: 'Reports', title: 'Custom Report 212 Completed', time: 'Dec 14, 2026 at 05:02 PM', read: false, downloadable: true },
  { id: 'n5', day: 'Yesterday', kind: 'Exports', title: 'Products Export 1039 Completed', time: 'Dec 14, 2026 at 11:18 AM', read: false, downloadable: true },
  { id: 'n6', day: 'Yesterday', kind: 'Cleansing', title: 'Cleansing Rule 14 Completed', time: 'Dec 14, 2026 at 06:00 AM', read: true },
  { id: 'n7', day: 'Dec 13', kind: 'Imports', title: 'Products Import 77 Completed', time: 'Dec 13, 2026 at 03:41 PM', read: true },
  { id: 'n8', day: 'Dec 13', kind: 'Exports', title: 'Inventory Export 1036 Completed', time: 'Dec 13, 2026 at 10:05 AM', read: true, downloadable: true },
])

const open = ref(false)
const searching = ref(false)
const query = ref('')
const kind = ref<Kind | 'all'>('all')
const searchField = ref<{ focus: () => void } | null>(null)

// The panel holds the newest rows; the count is the account's. Reading a row here takes one off it.
const unreadInPanel = rows.value.filter((row) => !row.read).length
const allRead = ref(false)
const unread = computed(() =>
  allRead.value ? 0 : UNREAD_TOTAL - (unreadInPanel - rows.value.filter((row) => !row.read).length),
)
const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return rows.value
    .filter((row) => kind.value === 'all' || row.kind === kind.value)
    .filter((row) => !q || row.title.toLowerCase().includes(q))
    .map((row) => ({ ...row, time: `${row.time} · ${row.kind}` }))
})
const days = computed(() => [...new Set(visible.value.map((row) => row.day))])

async function startSearch() {
  searching.value = true
  await nextTick()
  searchField.value?.focus()
}
function cancelSearch() {
  searching.value = false
  query.value = ''
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === '/' && !searching.value) {
    event.preventDefault()
    void startSearch()
  } else if (event.key === 'Escape' && searching.value) {
    event.stopPropagation()
    cancelSearch()
  }
}
function seeAll() {
  open.value = false
  void router.push(cur(`/accounts/${props.accountId}/notifications`))
}
function markAllRead() {
  allRead.value = true
  rows.value = rows.value.map((row) => ({ ...row, read: true }))
}
function markRead(id: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, read: true } : row))
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <!-- Off while the menu is open: a tooltip open inside the menu's button stops Tab from entering the menu. -->
      <v-tooltip text="Notifications" location="bottom" :disabled="open">
        <template #activator="{ props: tipProps }">
          <v-badge
            :model-value="unread > 0"
            :content="unread"
            max="99"
            color="error"
            location="top end"
            offset-x="8"
            offset-y="6"
            class="cur-bell__badge"
          >
            <v-btn
              v-bind="mergeProps(menuProps, tipProps, $attrs)"
              icon
              variant="text"
              aria-haspopup="dialog"
              :aria-label="unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'"
            >
              <v-icon>bell</v-icon>
            </v-btn>
          </v-badge>
        </template>
      </v-tooltip>
    </template>

    <v-card role="dialog" aria-label="Notifications" width="460" class="cur-bell__panel" @keydown="onKeydown">
      <header class="cur-bell__header">
        <template v-if="!searching">
          <span class="cur-bell__heading" role="heading" aria-level="2">Notifications</span>
          <div class="d-flex align-center ga-1">
            <v-btn icon="search" variant="text" size="small" aria-label="Search notifications" @click="startSearch" />
            <v-menu location="bottom end">
              <template #activator="{ props: filterProps }">
                <v-btn v-bind="filterProps" icon="list-filter" variant="text" size="small" aria-label="Filter by kind" />
              </template>
              <v-list density="compact" aria-label="Kinds">
                <v-list-item
                  v-for="option in KINDS"
                  :key="option.value"
                  :prepend-icon="option.icon"
                  :title="option.title"
                  :class="{ 'text-error': option.danger }"
                  :active="kind === option.value"
                  @click="kind = option.value"
                >
                  <template #append>
                    <v-icon v-if="kind === option.value" size="16">check</v-icon>
                  </template>
                </v-list-item>
              </v-list>
            </v-menu>
            <v-btn variant="text" size="small" class="text-none" @click="seeAll">See all</v-btn>
            <v-btn variant="text" size="small" class="text-none" :disabled="unread === 0" @click="markAllRead">Mark all read</v-btn>
          </div>
        </template>
        <template v-else>
          <v-text-field
            ref="searchField"
            v-model="query"
            prepend-inner-icon="search"
            placeholder="Search notifications"
            aria-label="Search notifications"
            density="compact"
            hide-details
            class="flex-grow-1"
          />
          <v-btn icon="list-filter" variant="text" size="small" aria-label="Filter by kind" />
          <v-btn variant="text" size="small" class="text-none" @click="cancelSearch">Cancel</v-btn>
        </template>
      </header>

      <div v-if="visible.length" class="cur-bell__list">
        <section v-for="day in days" :key="day">
          <h3 class="cur-bell__day mp-meta-label">{{ day }}</h3>
          <NotificationRow
            v-for="row in visible.filter((r) => r.day === day)"
            :key="row.id"
            :notification="row"
            @select="markRead(row.id)"
          />
        </section>
      </div>
      <MpEmptyState v-else icon="bell-off" title="No notifications" :heading-level="3" />

      <footer class="cur-bell__footer">
        <span><kbd>/</kbd> to search</span>
        <span><kbd>Esc</kbd> to close search or the menu</span>
      </footer>
    </v-card>
  </v-menu>
</template>

<style scoped>
.cur-bell__badge :deep(.v-badge__badge) {
  height: var(--mp-space-16);
  min-width: var(--mp-space-16);
  padding-inline: var(--mp-space-4);
  font-size: var(--mp-fontSize-10);
  line-height: var(--mp-space-16);
  background: var(--neg) !important;
  color: var(--on-neg) !important;
  box-shadow: 0 0 0 2px var(--surface-primary);
}

.cur-bell__panel {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - var(--mp-space-80));
}

.cur-bell__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.cur-bell__heading {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}

/* A row reaches 12 past the list's inset on each side (MpListRow), so 16 puts its icon and its dot on
   the header's 16 and leaves its hover fill 4 in from the panel's edge, as in MpNotificationsMenu. */
.cur-bell__list {
  overflow-y: auto;
  padding: var(--mp-space-4) var(--mp-space-16);
}

.cur-bell__day {
  padding-block: var(--mp-space-12) var(--mp-space-4);
}

.cur-bell__footer {
  display: flex;
  gap: var(--mp-space-16);
  padding: var(--mp-space-8) var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
}

.cur-bell__footer kbd {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-11);
}
</style>
