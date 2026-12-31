<script setup lang="ts">
import { computed, mergeProps, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import NotificationRow from '@/components/notifications/NotificationRow.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useNotifications, type AppNotification } from '@/stores/useNotifications'
import { useToast } from '@/composables/useToast'

// The trigger lives inside a v-menu activator, so attrs (e.g. the app bar's
// `appbar-action-btn` class) are forwarded to the bell button explicitly.
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  /** Another app's own feed (the partner portal's). It keeps what was read itself, and has no page of its own. Absent: this app's. */
  feed?: AppNotification[]
}>()
const emit = defineEmits<{
  /** A row of `feed` was opened: its id. */
  read: [id: string]
  /** Mark all read was pressed on `feed`. */
  readAll: []
}>()

const store = useNotifications()
const items = computed(() => props.feed ?? store.items)
const unreadCount = computed(() => items.value.filter((n) => !n.read).length)
const accounts = useAccountsStore()
const router = useRouter()
const toast = useToast()

const open = ref(false)

const allNotificationsRoute = computed(() => ({
  name: 'Notifications' as const,
  params: { accountId: accounts.activeId },
}))

function seeAll() {
  open.value = false
  router.push(allNotificationsRoute.value)
}

// A row that links somewhere navigates by itself — the panel gets out of the way.
function select(n: AppNotification) {
  if (props.feed) emit('read', n.id)
  else store.markRead(n.id)
  if (n.to) open.value = false
}

function readAll() {
  if (props.feed) emit('readAll')
  else store.markAllRead()
}

// Prototype stub — the mock feed has no real files behind its report rows.
function download(n: AppNotification) {
  toast.success('Download started.', { title: n.title })
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <!-- Off while the menu is open: a tooltip open inside the menu's button stops Tab from entering the menu. -->
      <v-tooltip text="Notifications" location="bottom" :disabled="open">
        <template #activator="{ props: tipProps }">
          <!-- Badge wraps the button (the app's v-badge convention) so it needs
               no z-index against sibling controls. -->
          <v-badge
            :model-value="unreadCount > 0"
            :content="unreadCount"
            max="99"
            color="error"
            location="top end"
            offset-x="8"
            offset-y="6"
            class="mp-notifications__badge"
          >
            <v-btn
              v-bind="mergeProps(menuProps, tipProps, $attrs)"
              icon
              variant="text"
              aria-haspopup="dialog"
              :aria-label="unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'"
            >
              <v-icon>bell</v-icon>
            </v-btn>
          </v-badge>
        </template>
      </v-tooltip>
    </template>

    <v-card role="dialog" aria-label="Notifications" class="mp-notifications__panel">
      <header class="mp-notifications__header">
        <span class="mp-notifications__heading" role="heading" aria-level="2">Notifications</span>
        <div class="mp-notifications__header-actions">
          <v-btn v-if="!feed" variant="text" size="small" class="text-none" @click="seeAll">
            See all
          </v-btn>
          <v-btn
            variant="text"
            size="small"
            class="text-none"
            :disabled="unreadCount === 0"
            @click="readAll"
          >
            Mark all read
          </v-btn>
        </div>
      </header>

      <div v-if="items.length" class="mp-notifications__list">
        <NotificationRow
          v-for="n in items"
          :key="n.id"
          :notification="n"
          @select="select(n)"
          @download="download(n)"
        />
      </div>

      <MpEmptyState
        v-else
        icon="bell-off"
        title="You're all caught up"
        description="New activity across your account will land here."
        :heading-level="3"
      />
    </v-card>
  </v-menu>
</template>

<style scoped>
.mp-notifications__badge :deep(.v-badge__badge) {
  height: var(--mp-space-16);
  min-width: var(--mp-space-16);
  padding-inline: var(--mp-space-4);
  font-size: var(--mp-fontSize-10);
  line-height: var(--mp-space-16);
  /* A solid semantic fill states its ink (P5.5). */
  background: var(--neg) !important;
  color: var(--on-neg) !important;
  box-shadow: 0 0 0 2px var(--surface-primary);
}

/* Panel chrome (surface, border, radius, shadow) comes from the global
   popover rule — this block only owns the internal layout. */
.mp-notifications__panel {
  display: flex;
  flex-direction: column;
  width: min(360px, calc(100vw - var(--mp-space-24)));
}

.mp-notifications__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-space-8) var(--mp-space-8) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.mp-notifications__heading {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.mp-notifications__header-actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-2);
  flex-shrink: 0;
}

/* Rows bleed 12px into this inset (MpListRow), so 16 puts their text on the header
   title's 16 and leaves the hover fill 4px in from the panel edge, as in a menu. At 4
   the rows ran 8px past the list and it scrolled sideways. */
.mp-notifications__list {
  padding: var(--mp-space-4) var(--mp-space-16);
  max-height: 420px;
  overflow-y: auto;
}
</style>
