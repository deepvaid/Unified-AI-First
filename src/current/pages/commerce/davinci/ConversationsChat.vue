<script setup lang="ts">
// DaVinci AI › Conversations — live /commerce/:accountId/davinci and, with a conversation open,
// /commerce/:accountId/davinci/conversations/:id (docs/current-app/specs/davinci-conversations.md).
// A full-bleed chat with no page header: the list column (identity, New Conversation, search, Recent)
// and the chat pane (the start screen with its preset queries, or the open conversation) over the
// composer. Live's one opened conversation had an empty reply, so the reply here is empty too.
// Sending, the preset cards and New Conversation were not captured: they keep their look and do nothing.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { cur } from '../../../paths'
import { PRESET_GROUPS, conversations, listDate, messageTime } from './data'

const props = defineProps<{ conversationId?: string }>()

const route = useRoute()
const accountId = String(route.params.accountId)

const open = computed(() => conversations.find((c) => String(c.id) === props.conversationId) ?? null)

const search = ref('')
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q ? conversations.filter((c) => c.title.toLowerCase().includes(q)) : conversations
})

const draft = ref('')
</script>

<template>
  <div class="mp-frame-fill dv-frame">
    <!-- Live has no page title; the screen still needs one. -->
    <h1 class="d-sr-only">Conversations</h1>

    <v-card flat border rounded="lg" class="dv-card">
      <aside class="dv-list" aria-label="Conversations">
        <div class="dv-list__head">
          <div class="d-flex align-center ga-3">
            <v-avatar color="primary" variant="tonal" size="36" class="font-weight-bold">D</v-avatar>
            <div>
              <h2 class="mp-section-title">Da Vinci</h2>
              <div class="text-caption text-medium-emphasis">AI Assistant</div>
            </div>
          </div>
          <v-btn color="primary" variant="flat" block prepend-icon="plus">New Conversation</v-btn>
          <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
          <v-text-field
            v-model="search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            prepend-inner-icon="search"
            hide-details
          />
          <h3 class="mp-section-title">Recent</h3>
        </div>

        <nav class="dv-list__rows" aria-label="Recent conversations">
          <MpListRow
            v-for="row in rows"
            :key="row.id"
            variant="divided"
            :to="cur(`/commerce/${accountId}/davinci/conversations/${row.id}`)"
            :title="row.title"
            :subtitle="listDate(row.at)"
            class="dv-row"
            :class="{ 'dv-row--selected': row.id === open?.id }"
            :aria-current="row.id === open?.id ? 'page' : undefined"
          />
        </nav>
      </aside>

      <section class="dv-pane" :aria-label="open ? open.title : 'Da Vinci'">
        <div class="dv-pane__body">
          <div v-if="open" class="dv-thread">
            <MpChatBubble side="end" tone="solid" :time="messageTime(open.at)">{{ open.title }}</MpChatBubble>
            <MpChatBubble side="start" :time="messageTime(open.at)" />
          </div>

          <div v-else class="dv-start">
            <div class="dv-start__identity">
              <v-badge content="AI" color="primary" offset-x="4" offset-y="8">
                <v-avatar color="primary" variant="tonal" size="96" class="mp-display-sm font-weight-bold">D</v-avatar>
              </v-badge>
              <h2 class="mp-page-title">Da Vinci</h2>
              <div class="text-body-2 text-medium-emphasis">AI Assistant</div>
            </div>

            <div class="dv-start__intro">
              <h2 class="mp-section-title">What would you like to explore?</h2>
              <p class="text-body-2 text-medium-emphasis">Ask about products, sales, customers, or try one of these preset queries</p>
            </div>

            <v-row class="dv-start__groups">
              <v-col v-for="group in PRESET_GROUPS" :key="group.label" cols="12" md="4">
                <div class="dv-group">
                  <v-chip :color="group.color" variant="tonal" size="small" :prepend-icon="group.icon" class="align-self-center">
                    {{ group.label }}
                  </v-chip>
                  <MpOptionCard
                    v-for="preset in group.presets"
                    :key="preset.title"
                    :title="preset.title"
                    :description="preset.description"
                  />
                </div>
              </v-col>
            </v-row>
          </div>
        </div>

        <div class="dv-composer">
          <div class="d-flex align-end ga-2">
            <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
            <v-textarea
              v-model="draft"
              placeholder="Ask about your store data... (e.g., 'Show me top products by revenue')"
              aria-label="Ask about your store data"
              rows="1"
              max-rows="4"
              auto-grow
              hide-details
              @keydown.enter.exact.prevent
            />
            <v-btn icon="send" variant="flat" color="primary" :disabled="!draft.trim()" aria-label="Send" />
          </div>
          <div class="text-caption text-medium-emphasis text-center">Press Enter to send, Shift+Enter for new line</div>
        </div>
      </section>
    </v-card>
  </div>
</template>

<style scoped>
/* The chat fills the content frame's height, as live: the list and the pane scroll on their own
   and the composer stays at the pane's foot. .mp-frame-fill takes the shell's inset away; it is
   put back here. */
.dv-frame {
  display: flex;
  flex-direction: column;
  padding: var(--mp-layout-shellInsetBlock) var(--mp-layout-shellInsetInline);
}

.dv-card {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.dv-list {
  flex: 0 0 var(--mp-layout-inboxRailPanelWidth);
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--border-subtle);
}

.dv-list__head {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-8);
}

/* The rows bleed their hover and selection to the column's edges (MpListRow's own bleed). */
.dv-list__rows {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding-inline: var(--mp-component-listItem-paddingInline);
}

.dv-row {
  border-radius: 0;
}

.dv-row--selected {
  background: var(--accent-soft);
  color: var(--text-primary);
}

.dv-pane {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.dv-pane__body {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-component-card-padding);
}

.dv-thread {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.dv-start {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-32);
  max-width: var(--mp-layout-specPanelYieldWidth);
  margin-inline: auto;
  padding-block: var(--mp-space-16);
  text-align: center;
}

.dv-start__identity,
.dv-start__intro {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
}

.dv-start__intro p {
  margin: 0;
}

.dv-start__groups {
  align-self: stretch;
  text-align: start;
}

.dv-group {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.dv-composer {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border-top: 1px solid var(--border-subtle);
}
</style>
