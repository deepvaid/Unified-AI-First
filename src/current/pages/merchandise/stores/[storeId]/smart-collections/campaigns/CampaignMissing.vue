<script setup lang="ts">
// A campaign address with an id the store does not have: live's "Campaign not found."
import { useRouter } from 'vue-router'
import MpErrorState from '@/components/MpErrorState.vue'
import { useMerchPage } from '../../../merch'

const { at } = useMerchPage()
const router = useRouter()
</script>

<template>
  <MpErrorState icon="calendar-x" title="Campaign not found." action-label="Collection Campaigns" action-icon="arrow-left" @action="router.push(at('smart-collections/campaigns'))" />
</template>
