<script setup lang="ts">
// The inbox row at the top of the ticket list, as live: the inbox icon, "<inbox> · <view>", a
// chevron, and the refresh button; the row opens a panel under it with the All Inboxes group
// (All Tickets, My Tickets, High Priority Tickets), then Spam and Trash.
import { computed, ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { VIEWS, type Inbox, type View } from './data'

const props = defineProps<{ inbox: Inbox; view: View }>()
const emit = defineEmits<{ select: [inbox: Inbox, view: View] }>()

const FOLDERS = [
  { inbox: 'spam', title: 'Spam' },
  { inbox: 'trash', title: 'Trash' },
] as const

const label = computed(() => FOLDERS.find((folder) => folder.inbox === props.inbox)?.title ?? `All Inboxes · ${props.view}`)

const row = ref<HTMLElement>()
const open = ref(false)
const opened = ref(['all'])

function select(inbox: Inbox, view: View = 'All Tickets') {
  emit('select', inbox, view)
  open.value = false
}
</script>

<template>
  <div ref="row" class="d-flex align-center ga-1">
    <!-- The panel is as wide as the whole row (refresh button included), as live; it stays open
         while the All Inboxes group folds, and closes on a pick. -->
    <v-menu v-model="open" :target="row" location="bottom start" :close-on-content-click="false">
      <template #activator="{ props: menuProps }">
        <v-btn
          v-bind="menuProps"
          variant="text"
          class="inbox-trigger flex-grow-1"
          prepend-icon="inbox"
          :append-icon="open ? 'chevron-up' : 'chevron-down'"
        >
          <span class="text-truncate">{{ label }}</span>
        </v-btn>
      </template>
      <v-card flat border class="inbox-panel">
        <v-list v-model:opened="opened" role="menu" aria-label="Inboxes and views">
          <v-list-group value="all" expand-icon="" collapse-icon="">
            <template #activator="{ props: groupProps, isOpen }">
              <v-list-item
                v-bind="groupProps"
                :prepend-icon="isOpen ? 'chevron-down' : 'chevron-right'"
                title="All Inboxes"
                class="inbox-panel__group text-medium-emphasis"
              />
            </template>
            <MpMenuItem
              v-for="name in VIEWS"
              :key="name"
              :title="name"
              :active="inbox === 'all' && view === name"
              color="primary"
              @click="select('all', name)"
            />
          </v-list-group>
          <v-divider class="my-1" />
          <MpMenuItem
            v-for="folder in FOLDERS"
            :key="folder.inbox"
            :title="folder.title"
            :active="inbox === folder.inbox"
            color="primary"
            @click="select(folder.inbox)"
          />
          <v-divider class="my-1" />
        </v-list>
      </v-card>
    </v-menu>
    <v-btn icon="refresh-cw" variant="text" size="small" aria-label="Refresh" />
  </div>
</template>

<style scoped>
/* The row reads as a line of text, not a centred button: icon and label at the start, the
   chevron at the end. */
.inbox-trigger {
  justify-content: stretch;
  min-width: 0;
  font-weight: var(--mp-fontWeight-medium);
}

.inbox-trigger :deep(.v-btn__content) {
  justify-content: flex-start;
  min-width: 0;
}

.inbox-panel {
  border-radius: var(--mp-component-menu-radius);
}

.inbox-panel__group :deep(.v-list-item-title) {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
}
</style>
