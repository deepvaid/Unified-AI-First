<script setup lang="ts">
import { computed, ref } from 'vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'

// A form of the partner portal in a drawer, or a record with something to answer. The menu and the top bar stay in reach beside it, so what is typed is never
// lost without a question: not by Escape, the X or a click beside it, and not by going to another page or partner.

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  title: string
  subtitle?: string
  size?: 'sm' | 'md' | 'lg'
  /** Something is in the form that was not there when it opened. */
  typed: boolean
}>()
defineSlots<{
  default?(): unknown
  footerStart?(): unknown
  /** `cancel` closes the drawer, and asks first when something is typed. */
  footer?(slot: { cancel: () => void }): unknown
}>()

const dirty = computed(() => open.value && props.typed)
const asking = ref(false)
function cancel() {
  if (dirty.value) asking.value = true
  else open.value = false
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(dirty, { beforeUnload: true, anyChange: true })
</script>

<template>
  <MpDrawerWrapper v-model="open" :title="title" :subtitle="subtitle" :size="size" :guarded="dirty" @close="cancel">
    <slot />
    <template v-if="$slots.footerStart" #footerStart><slot name="footerStart" /></template>
    <template v-if="$slots.footer" #footer><slot name="footer" :cancel="cancel" /></template>
  </MpDrawerWrapper>
  <MpConfirmDialog v-model="asking" title="Discard what you typed?" message="The form closes, and nothing is saved." confirm-label="Discard" cancel-label="Keep editing" danger @confirm="open = false" />
  <MpConfirmDialog v-model="confirmLeave" :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" danger @confirm="discardAndLeave" />
</template>
