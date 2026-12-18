<script setup lang="ts">
// "Send Gift Card", as live (docs/current-app/specs/gift-card-detail.md): two locked fields, the email
// preview, Cancel and Send. Nothing is sent: Send closes it.
import MpDialog from '@/components/MpDialog.vue'

defineProps<{ to: string; from: string; code: string; store: string }>()
const open = defineModel<boolean>({ required: true })
</script>

<template>
  <MpDialog v-model="open" title="Send Gift Card" size="md">
    <div class="cur-send__fields">
      <v-text-field :model-value="to" label="To" append-inner-icon="lock" readonly class="mp-field-readonly" />
      <v-text-field :model-value="from" label="From" append-inner-icon="lock" readonly class="mp-field-readonly" />
    </div>
    <div class="mp-section-title" role="heading" aria-level="3">Email preview</div>
    <div class="cur-send__preview">
      <p class="cur-send__subject"><strong>Subject:</strong> Your gift_voucher email</p>
      <div class="cur-send__banner">
        <div class="text-h5">A Gift Card For You!</div>
        <div class="text-body-2">Use the gift card code online</div>
        <div class="text-h6">●●●● {{ code }}</div>
      </div>
      <p class="cur-send__lead">You've received a gift voucher from {{ store }}</p>
    </div>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Send</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.cur-send__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

.cur-send__preview {
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  overflow: hidden;
}

.cur-send__subject {
  margin: 0;
  padding: var(--mp-space-16);
}

.cur-send__banner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-32);
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.cur-send__lead {
  margin: 0;
  padding: var(--mp-space-16);
  font-weight: var(--mp-fontWeight-bold);
}
</style>
