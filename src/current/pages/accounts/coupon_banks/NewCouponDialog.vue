<script setup lang="ts">
// New Coupon, as live (docs/current-app/specs/coupon-banks.md): intro and six fields, Cancel and Save.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const name = ref('')
const description = ref('')
const tag = ref('')
const threshold = ref('')
const recipients = ref('')
const codes = ref('')
watch(open, (isOpen) => {
  if (!isOpen) {
    name.value = description.value = tag.value = threshold.value = recipients.value = codes.value = ''
  }
})
</script>

<template>
  <MpDialog v-model="open" title="New Coupon" size="md">
    <p class="text-body-2 ma-0">
      The Coupon Banks stores coupon codes that will be automatically inserted into email campaigns at runtime when
      the emails for the campaign are being created and sent. To learn more, see
      <a class="mp-link" href="#" @click.prevent>Coupon Bank</a>
    </p>
    <v-text-field v-model="name" label="Name*" />
    <v-textarea v-model="description" label="Description (Optional)" rows="3" />
    <v-text-field
      v-model="tag"
      label="Coupon Tag"
      append-icon="info"
      hint="Tag must only contain lowercase letters, numbers or underscores."
      persistent-hint
    />
    <v-text-field v-model="threshold" label="Alert Threshold" append-icon="info" />
    <v-text-field
      v-model="recipients"
      label="Alert Recipients"
      append-icon="info"
      hint="Commas can be used to separate multiple alert recipients"
      persistent-hint
    />
    <v-textarea v-model="codes" label="Default Coupon Codes*" append-icon="info" rows="3" />
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
