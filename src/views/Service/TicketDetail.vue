<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useServiceLinks } from '@/composables/useServiceLinks'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import TicketWorkspace from '@/components/service/TicketWorkspace.vue'
import { useTicketsStore } from '@/stores/useTickets'
import { useServiceSettingsStore } from '@/stores/useServiceSettings'

const store = useTicketsStore()
const settings = useServiceSettingsStore()
const route = useRoute()
const accountId = computed(() => route.params.accountId as string)
const links = useServiceLinks()
const ticketId = computed(() => Number(route.params.id))
const ticket = computed(() => store.find(ticketId.value))

// Expand carries the list's query here (see Tickets.vue), so Back lands on the
// same inbox, view, filters and search with this ticket still selected.
const backTo = computed(() => links.tickets(accountId.value, { ...route.query, selected: String(ticketId.value) }))

// Same wording as the list's views trigger: where the agent came from.
const listLabel = computed(() => {
  const { inbox, view } = route.query
  if (inbox === 'trash') return 'Trash'
  const inboxName = typeof inbox === 'string' && inbox ? settings.inboxName(inbox) : 'All Inboxes'
  const viewName = typeof view === 'string' && view ? view : 'All Tickets'
  return `${inboxName} · ${viewName}`
})
</script>

<template>
  <div class="mp-frame-fill ticket-shell d-flex flex-column">
    <div class="ticket-head flex-shrink-0">
      <MpPageHeader
        :backTo="backTo"
        :eyebrow="ticket ? `${listLabel} · ${ticket.number}` : listLabel"
        :title="ticket?.subject ?? 'Ticket'"
        density="compact"
      >
        <!-- The ticket's tags, beside its subject as in the list and the pane. -->
        <template v-if="ticket?.tags.length" #title-append>
          <ul class="ticket-tags d-flex align-center flex-wrap" aria-label="Tags">
            <li v-for="tag in ticket.tags" :key="tag" class="d-flex">
              <MpTagChip :name="tag" :color="settings.tagColor(tag)" size="md" />
            </li>
          </ul>
        </template>
      </MpPageHeader>
    </div>

    <v-card v-if="ticket" flat border rounded="lg" class="ticket-page">
      <TicketWorkspace :ticket-id="ticket.id" variant="page" defaultRail="contact" />
    </v-card>

    <MpEmptyState
      v-else
      class="ticket-page"
      emphasis="prominent"
      illustration="not-found"
      title="Ticket not found"
      description="This ticket doesn't exist or was deleted."
    />
  </div>
</template>

<style scoped lang="scss">
.ticket-tags {
  gap: var(--mp-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Same shell idiom as Tickets.vue: the frame owns the height, the head band and
   the card restate the shell's inset as gutters. */
.ticket-head {
  padding: var(--mp-space-24) var(--mp-space-32) var(--mp-space-16);
}

.ticket-page {
  flex: 1 1 0;
  min-height: 0;
  margin: 0 var(--mp-space-32) var(--mp-space-32);
  display: flex;
  flex-direction: column;
}

/* The state's own full width would add to the gutters and push it off centre. */
.mp-empty-state.ticket-page {
  width: auto;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .ticket-head { padding: var(--mp-space-16) var(--mp-space-16) var(--mp-space-12); }
  .ticket-page { margin: 0 var(--mp-space-16) var(--mp-space-16); }
}
</style>
