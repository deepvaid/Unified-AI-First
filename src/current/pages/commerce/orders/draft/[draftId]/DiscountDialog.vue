<script setup lang="ts">
// Apply Discount, as live (docs/current-app/specs/draft-order-detail.md): the account's discount
// codes as radio rows, a name and its code. Only Cancel in the footer; picking a code applies it.
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpListRow from '@/components/MpListRow.vue'

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ apply: [code: string] }>()
const picked = ref<string | null>(null)
const CODES = [{ name: '10% Off', code: '10OFF' }]

function pick(code: string) {
  picked.value = code
  emit('apply', code)
  open.value = false
  picked.value = null
}
</script>

<template>
  <MpDialog v-model="open" title="Apply Discount" subtitle="Select Discount Code" size="sm">
    <v-radio-group :model-value="picked" hide-details aria-label="Select Discount Code" @update:model-value="pick($event as string)">
      <v-radio v-for="item in CODES" :key="item.code" :value="item.code">
        <template #label>
          <MpListRow :title="item.name" :subtitle="item.code" />
        </template>
      </v-radio>
    </v-radio-group>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
    </template>
  </MpDialog>
</template>
