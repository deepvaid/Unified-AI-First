<script setup lang="ts">
// The notice and the three buttons at the foot of a draft order, as live. The payment buttons stay
// off until the draft is complete, which nothing here can make it.
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
</script>

<template>
  <MpAlert tone="info" live="off">
    To convert this draft order into a sales order, please ensure a customer, shipping method, sales channel, and at least one item are selected.
  </MpAlert>
  <div class="d-flex ga-2">
    <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/orders/draft`)">Back</v-btn>
    <v-btn variant="flat" disabled>Mark as Paid</v-btn>
    <v-btn variant="flat" prepend-icon="link" disabled>Generate Payment Link</v-btn>
  </div>
</template>
