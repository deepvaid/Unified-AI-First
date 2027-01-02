<script setup lang="ts">
// The help chat of the partner's side: questions answered from the partner's own records (src/partners/helper.ts),
// with links to the page that has more, and a person when it does not know.
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpChatBubble from '@/components/MpChatBubble.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import type { PortalPlace } from '@/partners/activity'
import type { HelpAnswer } from '@/partners/helper'
import { helpAnswer, helpQuestions } from '@/partners/helper'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const open = defineModel<boolean>({ required: true })
const router = useRouter()
const network = usePartnerNetwork()
const portal = usePartnerPortal()

const context = computed(() => ({
  company: portal.company, record: network.recordOf(portal.company.id), own: portal.ownTerms, statements: portal.statements, tasks: portal.tasks, now: network.now, day: calendarDay, money: formatCurrency,
}))
type Message = { id: number; from: 'you' } & { text: string } | { id: number; from: 'help'; text: string; links: HelpAnswer['links']; person?: boolean }
const messages = ref<Message[]>([])
const offers = computed(() => (messages.value.length ? [] : helpQuestions(context.value)))

const draft = ref('')
const log = ref<HTMLElement | null>(null)
let number = 0
async function say(message: Omit<Extract<Message, { from: 'you' }>, 'id'> | Omit<Extract<Message, { from: 'help' }>, 'id'>) {
  messages.value.push({ id: ++number, ...message } as Message)
  await nextTick()
  log.value?.lastElementChild?.scrollIntoView({ block: 'nearest' })
}
async function ask(question: string) {
  const text = question.trim()
  if (!text) return
  draft.value = ''
  await say({ from: 'you', text })
  await say({ from: 'help', ...helpAnswer(text, context.value) })
}
async function askPerson(message: Message) {
  if (message.from === 'help') message.person = false
  await say({ from: 'help', text: `Sent to the partner team. Somebody writes to ${context.value.record.details.email}.`, links: [] })
}
function go(to: PortalPlace) {
  open.value = false
  void router.push(to)
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Help" subtitle="Answers from your own apps, referrals and payouts">
    <div ref="log" class="help-log" role="log" aria-label="Conversation">
      <MpChatBubble v-if="!messages.length">Hello. Ask me anything about your portal.</MpChatBubble>
      <template v-for="message in messages" :key="message.id">
        <MpChatBubble v-if="message.from === 'you'" side="end" tone="accent">{{ message.text }}</MpChatBubble>
        <MpChatBubble v-else>
          {{ message.text }}
          <template v-if="message.links.length || message.person" #footer>
            <div class="help-links">
              <v-btn v-for="link in message.links" :key="link.label" variant="outlined" size="small" class="text-none" @click="go(link.to)">{{ link.label }}</v-btn>
              <v-btn v-if="message.person" variant="outlined" size="small" prepend-icon="user" class="text-none" @click="askPerson(message)">Ask a person</v-btn>
            </div>
          </template>
        </MpChatBubble>
      </template>
    </div>
    <div v-if="offers.length" class="help-links">
      <v-btn v-for="offer in offers" :key="offer" variant="outlined" size="small" class="text-none" @click="ask(offer)">{{ offer }}</v-btn>
    </div>
    <template #footer>
      <form class="help-ask" @submit.prevent="ask(draft)">
        <v-text-field v-model="draft" placeholder="Ask a question" aria-label="Your question" hide-details autofocus />
        <v-btn type="submit" icon="arrow-up" color="primary" variant="flat" aria-label="Send" :disabled="!draft.trim()" />
      </form>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.help-log {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.help-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

.help-ask {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--mp-space-8);
}
</style>
