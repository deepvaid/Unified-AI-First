<script setup lang="ts">
// DaVinci AI › Conversations — live /commerce/:accountId/davinci and, with a conversation open,
// /commerce/:accountId/davinci/conversations/:id (docs/current-app/specs/davinci-conversations.md).
// A full-bleed chat with no page header: the list column (identity, New Conversation, search, Recent)
// and the chat pane (the start screen with its preset queries, or the open conversation) over the
// composer. All exchanges are local samples, including replies to the six presets.
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { mp_component_control_height, mp_space_64 } from '@/design-tokens/generated/tokens'
import { cur } from '../../../paths'
import { PRESET_GROUPS, listDate, messageTime } from './data'
import { commerceVisit } from './visit'

const props = defineProps<{ conversationId?: string }>()

const route = useRoute()
const router = useRouter()
const accountId = computed(() => String(route.params.accountId))
const base = computed(() => cur(`/commerce/${accountId.value}/davinci`))
const visit = computed(() => commerceVisit(accountId.value))
const state = computed(() => visit.value.state)
const open = computed(() => state.value.rows.find(c => String(c.id) === props.conversationId))
const composer = computed(() => open.value ?? state.value)
const rows = computed(() => {
  const q = state.value.search.trim().toLowerCase()
  return state.value.rows.filter(c => c.title.toLowerCase().includes(q))
})

const field = ref<{ focus: () => void } | null>(null)
const body = ref<HTMLElement | null>(null)
const thread = ref<HTMLElement | null>(null)

// Start at the last question, not the bottom of a long ranking that would hide its first results.
function showLatest() {
  const latest = thread.value?.lastElementChild
  if (body.value) body.value.scrollTop = latest instanceof HTMLElement ? latest.offsetTop : 0
  if (open.value || state.value.focusDraft) field.value?.focus()
  state.value.focusDraft = false
}
onMounted(showLatest)
watch([open, () => open.value?.exchanges.length], showLatest, { flush: 'post' })

function newConversation() {
  state.value.search = ''
  state.value.draft = ''
  // Returning from a detail route mounts a new composer.
  state.value.focusDraft = true
  if (props.conversationId) void router.push(base.value)
  else showLatest()
}

function send(prompt = composer.value.draft) {
  const question = prompt.trim()
  if (!question) return
  composer.value.draft = ''
  const id = visit.value.send(open.value, question)
  if (String(id) !== props.conversationId) void router.push(`${base.value}/conversations/${id}`)
}

function enter(event: KeyboardEvent) {
  if (event.isComposing) return
  event.preventDefault()
  if (!event.repeat) send()
}
</script>

<template>
  <div class="mp-frame-fill dv-frame">
    <!-- Live has no page title; the screen still needs one. -->
    <h1 class="d-sr-only">Conversations</h1>

    <v-card flat border rounded="lg" class="dv-card">
      <aside class="dv-list" aria-label="Conversations">
        <div class="dv-list__head">
          <div class="d-flex align-center ga-3">
            <v-avatar color="primary" variant="tonal" :size="mp_component_control_height" class="font-weight-bold">D</v-avatar>
            <div>
              <h2 class="mp-section-title">Da Vinci</h2>
              <div class="text-caption text-medium-emphasis">AI Assistant</div>
            </div>
          </div>
          <v-btn color="primary" variant="flat" block prepend-icon="plus" @click="newConversation">New Conversation</v-btn>
          <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
          <v-text-field
            v-model="state.search"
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
            :to="`${base}/conversations/${row.id}`"
            :title="row.title"
            :subtitle="listDate(row.at)"
            class="dv-row"
            :class="{ 'dv-row--selected': row.id === open?.id }"
            :aria-current="row.id === open?.id ? 'page' : undefined"
          />
        </nav>
      </aside>

      <section class="dv-pane" :aria-label="open ? open.title : 'Da Vinci'">
        <div ref="body" class="dv-pane__body">
          <div v-if="open" ref="thread" class="dv-thread" role="log" aria-label="Conversation">
            <div v-for="(exchange, index) in open.exchanges" :key="index" class="d-flex flex-column ga-3">
              <MpChatBubble side="end" tone="solid" aria-label="You" :time="messageTime(exchange.at)">{{ exchange.question }}</MpChatBubble>
              <MpChatBubble side="start" aria-label="Da Vinci" :time="messageTime(exchange.at)">{{ exchange.reply }}</MpChatBubble>
            </div>
          </div>

          <div v-else class="dv-start">
            <div class="dv-start__identity">
              <v-badge content="AI" color="primary" offset-x="4" offset-y="8">
                <v-avatar color="primary" variant="tonal" :size="mp_space_64" class="mp-display-sm font-weight-bold">D</v-avatar>
              </v-badge>
              <h2 class="mp-page-title">Da Vinci</h2>
              <div class="text-body-2 text-medium-emphasis">AI Assistant</div>
            </div>

            <div class="dv-start__intro">
              <h2 class="mp-section-title">What would you like to explore?</h2>
              <p class="text-body-2 text-medium-emphasis">Ask about products, sales, customers, or try one of these preset queries</p>
            </div>

            <div class="dv-start__groups">
              <div v-for="group in PRESET_GROUPS" :key="group.label" class="dv-group">
                <v-chip :color="group.color" variant="tonal" size="small" :prepend-icon="group.icon" class="mx-auto">
                  {{ group.label }}
                </v-chip>
                <MpOptionCard
                  v-for="preset in group.presets"
                  :key="preset.title"
                  :title="preset.title"
                  :description="preset.description"
                  @click="send(preset.title)"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="dv-composer">
          <div class="d-flex align-end ga-2">
            <!-- Chrome, not a form field: placeholder + aria-label, no message line. -->
            <v-textarea
              ref="field"
              v-model="composer.draft"
              placeholder="Ask about your store data... (e.g., 'Show me top products by revenue')"
              aria-label="Ask about your store data"
              rows="1"
              max-rows="4"
              auto-grow
              hide-details
              @keydown.enter.exact="enter"
            />
            <v-btn icon="send" variant="flat" color="primary" :disabled="!composer.draft.trim()" aria-label="Send" @click="send()" />
          </div>
          <div class="text-caption text-medium-emphasis text-center">Press Enter to send, Shift+Enter for new line</div>
        </div>
      </section>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
/* The chat fills the content frame's height, as live: the list and the pane scroll on their own
   and the composer stays at the pane's foot. .mp-frame-fill takes the shell's inset away; it is
   put back here. */
.dv-frame {
  display: flex;
  flex-direction: column;
  padding: var(--mp-component-card-padding) var(--mp-layout-shellInsetInline);
}

.dv-card {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.dv-list {
  flex: 0 0 clamp(var(--mp-layout-inboxRailPanelMinWidth), 27%, var(--mp-layout-inboxRailPanelWidth));
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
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
  flex: 1 0 var(--mp-space-80);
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
  container-type: inline-size;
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
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.dv-start {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-16);
  max-width: var(--mp-layout-specPanelYieldWidth);
  margin-inline: auto;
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
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-16);
  align-self: stretch;
  text-align: start;
}

.dv-group {
  display: grid;
  grid-template-rows: auto 1fr 1fr;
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

/* Let the outlined field follow Vuetify's measured rows; leave its hidden sizer alone. */
.dv-composer :deep(textarea:not(.v-textarea__sizer)) {
  --mp-field-height: var(--v-textarea-control-height, var(--mp-component-field-height-md));
}

.dv-composer :deep(textarea::placeholder) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@container (max-width: #{$mp-layout-breakpointCompact}) {
  .dv-start__groups {
    grid-template-columns: minmax(0, 1fr);
  }

  .dv-group {
    grid-template-rows: auto;
  }
}

@media (max-width: $mp-layout-breakpointSplit) {
  .dv-frame {
    padding: var(--mp-space-12);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .dv-frame {
    min-height: calc(var(--mp-component-state-minHeight) * 2);
  }

  .dv-card {
    flex-direction: column;
  }

  .dv-list {
    flex-basis: 40%;
    border-right: 0;
    border-bottom: 1px solid var(--border-subtle);
  }

  .dv-list__rows {
    flex: none;
    overflow: visible;
  }

  .dv-list__head,
  .dv-pane__body,
  .dv-composer {
    gap: var(--mp-space-8);
    padding: var(--mp-component-card-paddingCompact);
  }
}
</style>
