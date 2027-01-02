<script setup lang="ts">
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { computed } from 'vue'

// Asks before something typed is lost to another address: a link, the menu, Back, or a reload. For a form that is open
// over a page, or a page that is one. What closes the form itself is the form's own to ask about.

const props = defineProps<{
  /** Something is in the form that would be lost. */
  typed: boolean
}>()

const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(computed(() => props.typed), { beforeUnload: true, anyChange: true })
</script>

<template>
  <MpConfirmDialog v-model="confirmLeave" :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" danger @confirm="discardAndLeave" />
</template>
