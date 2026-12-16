<script setup lang="ts">
// Tickets — live /service/:accountId/tickets (docs/current-app/specs/tickets.md).
// The Service inbox: Filters and New over one card split into the ticket list (the inbox row,
// search, status tabs, the rows) and the ticket pane. The live account has no tickets; the sample
// rows follow the row layout recorded in docs/rebuild/service-tickets/AUDIT.md, and Spam and Trash
// show the live empty list.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSplitButton, { type SplitButtonItem } from '@/components/MpSplitButton.vue'
import MpSplitPane from '@/components/MpSplitPane.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { mp_layout_inboxListMinWidth, mp_layout_inboxListWidth } from '@/design-tokens/generated/tokens'
import CurPage from '../../../kit/CurPage.vue'
import { cur } from '../../../paths'
import InboxMenu from './InboxMenu.vue'
import TicketFiltersDrawer from './TicketFiltersDrawer.vue'
import {
  STATUS_TABS, appliedCount, emptyFilters, inView, listDate, matchesFilters, matchesSearch, ticketRows,
  type Inbox, type TicketFilters, type View,
} from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const newItems: SplitButtonItem[] = [
  { key: 'ticket', title: 'New ticket', icon: 'ticket', to: cur(`/service/${accountId}/tickets/create-new`) },
  { key: 'contact', title: 'New contact', icon: 'user-plus', to: cur(`/accounts/${accountId}/contact/new?ticket=true`) },
]

const LIST_DEFAULT = parseFloat(mp_layout_inboxListWidth)
const LIST_MIN = parseFloat(mp_layout_inboxListMinWidth)
const listWidth = ref(LIST_DEFAULT)

const inbox = ref<Inbox>('all')
const view = ref<View>('All Tickets')
const where = computed(() => (inbox.value === 'spam' ? 'Spam' : inbox.value === 'trash' ? 'Trash' : `All Inboxes · ${view.value}`))
function chooseView(nextInbox: Inbox, nextView: View) {
  inbox.value = nextInbox
  view.value = nextView
  selectedId.value = null
}

const search = ref('')
const tab = ref('all')
const filters = ref<TicketFilters>(emptyFilters())
const filtersOpen = ref(false)
const selectedId = ref<number | null>(null)

// Spam and Trash hold no tickets, as in the live account.
const rows = computed(() =>
  (inbox.value === 'all' ? ticketRows : []).filter(
    (row) =>
      inView(row, view.value) &&
      (tab.value === 'all' || row.status === tab.value) &&
      matchesSearch(row, search.value) &&
      matchesFilters(row, filters.value),
  ),
)
</script>

<template>
  <div class="mp-frame-fill tickets-frame">
    <CurPage title="Tickets" class="tickets-page">
      <template #actions>
        <MpFilterButton label="Filters" :count="appliedCount(filters)" @click="filtersOpen = true" />
        <MpSplitButton label="New" icon="plus" emphasis="prominent" :items="newItems" />
      </template>

      <v-card flat border rounded="lg" class="tickets-card">
        <MpSplitPane
          v-model:size="listWidth"
          :default-size="LIST_DEFAULT"
          :min="LIST_MIN"
          ariaLabel="Resize the list and detail panes"
          controls="tickets-list-pane"
          class="tickets-split"
        >
          <template #start>
            <div id="tickets-list-pane" class="tickets-list">
              <div class="tickets-list__head">
                <InboxMenu :inbox="inbox" :view="view" @select="chooseView" />
                <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
                <v-text-field
                  v-model="search"
                  placeholder="Search tickets"
                  aria-label="Search tickets"
                  prepend-inner-icon="search"
                  hide-details
                />
                <MpFilterTabs v-model="tab" :tabs="STATUS_TABS" ariaLabel="Ticket status" controlsId="tickets-list" />
              </div>

              <div id="tickets-list" class="tickets-list__rows">
                <MpListRow
                  v-for="row in rows"
                  :key="row.id"
                  clickable
                  variant="divided"
                  class="tickets-row"
                  :class="{ 'tickets-row--selected': row.id === selectedId }"
                  :aria-current="row.id === selectedId ? 'true' : undefined"
                  @click="selectedId = row.id"
                >
                  <span class="d-flex align-center ga-2">
                    <v-badge v-if="row.unread" dot inline tag="span" color="primary" label="Unread" class="flex-shrink-0" />
                    <span class="tickets-row__subject text-body-2 text-truncate">{{ row.subject }}</span>
                    <span class="text-caption text-medium-emphasis ms-auto flex-shrink-0">{{ listDate(row.updated) }}</span>
                  </span>
                  <span class="text-caption text-truncate">{{ row.contact }}</span>
                  <span class="d-flex align-center ga-2">
                    <span class="text-caption text-medium-emphasis text-truncate">{{ row.snippet }}</span>
                    <MpStatusChip :status="row.status" type="ticket" size="sm" class="ms-auto flex-shrink-0" />
                  </span>
                </MpListRow>
                <MpEmptyState v-if="!rows.length" icon="ticket" title="No tickets found" />
              </div>
            </div>
          </template>

          <template #end>
            <!-- The ticket itself is not rebuilt this round: the pane keeps its empty state. -->
            <div class="tickets-detail">
              <MpEmptyState class="ma-auto" icon="ticket" title="Select a ticket to view its details" />
            </div>
          </template>
        </MpSplitPane>
      </v-card>

      <TicketFiltersDrawer v-model="filtersOpen" :applied="filters" :where="where" @apply="(next) => (filters = next)" />
    </CurPage>
  </div>
</template>

<style scoped>
/* The inbox fills the content frame's height, as live: the card reaches the bottom and only the
   ticket list scrolls. .mp-frame-fill takes the shell's inset away; it is put back here. */
.tickets-frame {
  display: flex;
  flex-direction: column;
  padding: var(--mp-layout-shellInsetBlock) var(--mp-layout-shellInsetInline);
}

.tickets-page {
  flex: 1 1 0;
  min-height: 0;
}

.tickets-card {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tickets-split {
  flex: 1 1 0;
}

.tickets-list,
.tickets-detail {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.tickets-list__head {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-component-card-paddingCompact) 0;
  border-bottom: 1px solid var(--border-subtle);
}

/* The rows bleed their hover and selection to the pane's edges (MpListRow's own bleed). */
.tickets-list__rows {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding-inline: var(--mp-component-listItem-paddingInline);
}

.tickets-row {
  border-radius: 0;
}

.tickets-row--selected {
  background: var(--accent-soft);
  color: var(--text-primary);
  box-shadow: inset 2px 0 0 var(--accent-default);
}

.tickets-row__subject {
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
