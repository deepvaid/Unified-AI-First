<script setup lang="ts">
// Ask DaVinci — live /davinci/chat (docs/current-app/specs/ask-davinci.md): one card, the history
// panel at the left and the open conversation at the right. Nothing is sent, renamed, deleted or kept.
import { computed, ref } from 'vue'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpListRow from '@/components/MpListRow.vue'
import { SAMPLE_TODAY } from '../../../kit/seed'

const time = `${String(SAMPLE_TODAY.getHours()).padStart(2, '0')}:${String(SAMPLE_TODAY.getMinutes()).padStart(2, '0')}`

const conversations = [{ id: 1, title: 'Spring Clearance Planning', time }]
const messages = [
  { id: 1, mine: true, text: 'Hi! We are clearing out last season stock this weekend, 30% off storewide.' },
  {
    id: 2,
    mine: false,
    text: 'That sounds like a strong offer. Shall I draft an email, write a text message, or build a segment of recent buyers to send it to?',
  },
]

const search = ref('')
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q ? conversations.filter((c) => c.title.toLowerCase().includes(q)) : conversations
})
const openId = 1
const draft = ref('')

function copy(text: string) {
  void navigator.clipboard?.writeText(text)
}
</script>

<template>
  <div class="mp-frame-fill ad-frame">
    <h1 class="d-sr-only">Ask DaVinci</h1>

    <div class="ad-card">
      <aside class="ad-list" aria-label="Conversation history">
        <div class="ad-list__head">
          <h2 class="mp-section-title">Conversation history</h2>
          <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
          <v-text-field
            v-model="search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            hide-details
          />
          <div class="text-overline text-medium-emphasis">Today</div>
        </div>
        <nav class="ad-list__rows" aria-label="Conversations">
          <MpListRow
            v-for="row in rows"
            :key="row.id"
            :title="row.title"
            :subtitle="row.time"
            emphasis="prominent"
            class="ad-row"
            :class="{ 'ad-row--selected': row.id === openId }"
          >
            <template #trailing>
              <span class="ad-row__tools">
                <v-btn icon="pencil" size="small" variant="text" aria-label="Rename" />
                <v-btn icon="trash-2" size="small" variant="text" aria-label="Delete" />
              </span>
            </template>
          </MpListRow>
        </nav>
      </aside>

      <section class="ad-pane" aria-label="Conversation">
        <div class="ad-pane__top">
          <v-btn variant="outlined">New Conversation</v-btn>
        </div>

        <div class="ad-pane__body">
          <div class="ad-thread">
            <div class="ad-day text-caption text-medium-emphasis font-weight-medium">
              <span>Today</span>
            </div>
            <div v-for="m in messages" :key="m.id" class="ad-msg">
              <MpChatBubble
                :side="m.mine ? 'end' : 'start'"
                :tone="m.mine ? 'accent' : 'neutral'"
                :author="m.mine ? undefined : 'DaVinci'"
                :time="time"
              >
                <template v-if="!m.mine" #avatar>
                  <v-avatar color="primary" variant="flat" rounded="lg" size="24"><v-icon size="16">message-square</v-icon></v-avatar>
                </template>
                {{ m.text }}
                <template #actions>
                  <v-btn icon="copy" size="small" variant="text" aria-label="Copy message" class="ad-msg__copy" @click="copy(m.text)" />
                </template>
              </MpChatBubble>
            </div>
          </div>
        </div>

        <div class="ad-composer">
          <div class="d-flex align-center ga-2">
            <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
            <v-text-field v-model="draft" placeholder="Write a message..." aria-label="Message" hide-details />
            <v-btn icon="mic" variant="text" aria-label="Dictate" />
            <v-btn icon="send" variant="flat" color="primary" aria-label="Send" />
          </div>
          <div class="text-caption text-medium-emphasis text-center">Powered by Maropost</div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Live's chat fills the content area edge to edge: the history panel, a hairline, the conversation. */
.ad-frame {
  display: flex;
  flex-direction: column;
}

.ad-card {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.ad-list {
  flex: 0 0 var(--mp-layout-inboxRailPanelWidth);
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--border-subtle);
}

.ad-list__head {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-8);
}

.ad-list__rows {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding-inline: var(--mp-component-listItem-paddingInline);
}

.ad-row--selected {
  background: var(--accent-soft);
  color: var(--text-primary);
}

/* Rename and delete show on a row's hover or focus. */
.ad-row__tools {
  display: flex;
  opacity: 0;
}

.ad-row:hover .ad-row__tools,
.ad-row:focus-within .ad-row__tools {
  opacity: 1;
}

.ad-pane {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.ad-pane__top {
  display: flex;
  justify-content: flex-end;
  padding: var(--mp-space-12) var(--mp-component-card-padding);
}

.ad-pane__body {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-component-card-padding);
}

.ad-thread,
.ad-composer {
  width: 100%;
  /* about as wide as live's thread column */
  max-width: calc(var(--mp-space-80) * 9);
  margin-inline: auto;
}

.ad-thread {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.ad-day {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.ad-day::before,
.ad-day::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--border-subtle);
}

.ad-msg__copy {
  opacity: 0;
}

.ad-msg:hover .ad-msg__copy,
.ad-msg:focus-within .ad-msg__copy {
  opacity: 1;
}

.ad-composer {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) 0 var(--mp-space-16);
}
</style>
