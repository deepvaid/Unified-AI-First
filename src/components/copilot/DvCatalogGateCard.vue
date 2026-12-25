<script setup lang="ts">
// DvCatalogGateCard — why Catalog Co-Pilot can't draft right now, and what to do about it.
//
// One card per gate reason (PRD gate_reason): trial allowance used, no or empty Co-Pilot pack, no Commerce
// Cloud, kill switch, role. A gate blocks drafting only, so the line under the title says the product form
// still works. What is left in the allowance stands in the bar above the conversation. The host owns navigation.
import { computed } from 'vue'
import DvAnswerCard from './DvAnswerCard.vue'
import {
  CREDITS_PER_ACTION,
  type CatalogGateAction,
  type CatalogGateReason,
  type CatalogWallet,
} from '@/composables/catalogCopilotConfig'

const props = defineProps<{
  reason: CatalogGateReason
  wallet: CatalogWallet
}>()

const emit = defineEmits<{ action: [action: CatalogGateAction] }>()

interface GateCopy {
  title: string
  message: string
  action?: { label: string; does: CatalogGateAction }
  /** Something has to be bought: a person can help with that. */
  sales?: boolean
}

const copy = computed<GateCopy>(() => {
  switch (props.reason) {
    case 'trial_exhausted':
      return {
        title: props.wallet.expired ? 'Your free trial has ended' : 'You’ve used all 5 trial actions',
        message: 'Upgrade to keep drafting. The product form still works.',
        action: { label: 'Upgrade', does: 'upgrade' },
        sales: true,
      }
    case 'no_credits':
      return {
        title: props.wallet.kind === 'pack' ? 'You’re out of Co-Pilot credits' : 'Add Co-Pilot credits to draft products',
        message: `Each draft you apply uses ${CREDITS_PER_ACTION}. The product form still works.`,
        action: { label: 'Buy credits', does: 'buy-credits' },
        sales: true,
      }
    case 'no_commerce':
      return {
        title: 'Catalog Co-Pilot needs Commerce Cloud',
        message: 'This account’s plan doesn’t include it.',
        action: { label: 'View plans', does: 'upgrade' },
        sales: true,
      }
    case 'kill_switch':
      return {
        title: 'Catalog Co-Pilot is unavailable right now',
        message: 'The product form still works.',
        action: { label: 'Add product manually', does: 'add-manually' },
      }
    case 'role':
    default:
      return {
        title: 'You don’t have access to Catalog Co-Pilot',
        message: 'It needs a role that can create or edit products. Ask an account admin.',
      }
  }
})
</script>

<template>
  <DvAnswerCard :title="copy.title" :meta="copy.message">
    <template v-if="copy.action" #actions>
      <v-btn color="primary" variant="flat" size="small" @click="emit('action', copy.action.does)">{{ copy.action.label }}</v-btn>
      <v-btn v-if="copy.sales" variant="text" size="small" @click="emit('action', 'talk-to-sales')">Talk to sales</v-btn>
    </template>
  </DvAnswerCard>
</template>
