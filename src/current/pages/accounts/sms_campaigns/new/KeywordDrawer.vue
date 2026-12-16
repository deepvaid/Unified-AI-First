<script setup lang="ts">
// Add New Mobile Keyword, opened from the Keywords popover's "Add New Keyword", as live
// (docs/current-app/specs/sms-compose.md): the note, Keyword and Action side by side, the SMS contact
// lists, the message with its toolbar and count, Keyword Status, Save. The message toolbar's emoji and
// Keywords buttons were not opened live, so they keep their look and do nothing. Save closes; nothing
// is stored.
import { computed, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { KEYWORD_ACTIONS, SMS_LISTS } from './data'

const open = defineModel<boolean>({ required: true })
const keyword = ref('')
const action = ref<string | null>(null)
const lists = ref<string[]>([])
const message = ref('')
const clickTracking = ref(false)
const status = ref(false)
// Live counts "0 SMS" while the message is empty.
const segments = computed(() => Math.ceil(message.value.length / 160))

watch(open, (isOpen) => {
  if (isOpen) return
  keyword.value = ''
  action.value = null
  lists.value = []
  message.value = ''
  clickTracking.value = false
  status.value = false
})
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Add New Mobile Keyword" size="lg">
    <p>Once you create a keyword you will not be able to change the name or actions associated with this keyword.</p>
    <MpFormGrid :cols="2">
      <v-text-field v-model="keyword" label="Keyword *" />
      <v-select v-model="action" :items="KEYWORD_ACTIONS" label="Action *" />
      <v-select
        v-model="lists"
        :items="SMS_LISTS"
        :label="`Select SMS Contact Lists (${lists.length})`"
        multiple
        class="mp-form-grid__full"
      />
    </MpFormGrid>
    <div class="cur-keyword__message">
      <v-textarea v-model="message" label="Message *" rows="5" />
      <div class="d-flex align-center ga-2">
        <v-icon icon="crosshair" size="small" aria-hidden="true" />
        <v-switch v-model="clickTracking" label="Click Tracking" hide-details class="flex-grow-0" />
        <v-spacer />
        <v-btn icon="smile" variant="text" aria-label="Emoji" />
        <v-btn variant="text" prepend-icon="briefcase">Keywords</v-btn>
      </div>
      <div class="d-flex align-center justify-end ga-1 text-body-2">
        <span>{{ segments }} SMS</span>
        <v-icon icon="info" size="small" aria-hidden="true" />
        <span>{{ message.length }}/160</span>
      </div>
    </div>
    <div>
      <v-switch v-model="status" label="Keyword Status" hide-details />
      <p class="text-body-2 text-medium-emphasis">
        This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process.
      </p>
    </div>
    <template #footerStart>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.cur-keyword__message {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}
</style>
