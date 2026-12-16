<script setup lang="ts">
// Add New Mobile Keyword, as live (text only in the capture): keyword, action, message, status, Save.
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'

const open = defineModel<boolean>({ required: true })
const keyword = ref('')
const action = ref<string | null>(null)
const message = ref('')
const clickTracking = ref(true)
const enabled = ref(false)
const ACTIONS: string[] = ['Reply With Message', 'Subscribe To List', 'Unsubscribe']
const segments = computed(() => Math.max(1, Math.ceil(message.value.length / 160)))
watch(open, (isOpen) => {
  if (isOpen) return
  keyword.value = ''
  action.value = null
  message.value = ''
  clickTracking.value = true
  enabled.value = false
})
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Add New Mobile Keyword" size="sm">
    <MpAlert tone="info" live="off">
      Once you create a keyword you will not be able to change the name or actions associated with this keyword.
    </MpAlert>
    <v-text-field v-model="keyword" label="Keyword *" />
    <v-select v-model="action" :items="ACTIONS" label="Action *" />
    <v-textarea v-model="message" label="Message *" rows="3" />
    <div class="d-flex align-center ga-4">
      <v-switch v-model="clickTracking" label="Click Tracking" hide-details />
      <v-btn variant="text" prepend-icon="briefcase">Keywords</v-btn>
      <v-spacer />
      <span class="text-body-2">{{ segments }} SMS {{ message.length }}/160</span>
    </div>
    <v-switch
      v-model="enabled"
      label="Keyword Status"
      hide-details
    />
    <div class="text-body-2 text-medium-emphasis">
      This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process.
    </div>
    <template #footer>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
