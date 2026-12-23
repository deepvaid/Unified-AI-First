<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import type { TradeBuyer } from '@/b2b/accounts'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpAlert from '@/components/MpAlert.vue'

const selected = defineModel<TradeBuyer | undefined>()
const emit = defineEmits<{ removed: [] }>()
const trade = useTradeAccountsStore()
const replacement = ref('')
const confirm = ref(false)
const failed = ref(false)
const user = computed(() => trade.buyers.find(b => b.id === selected.value?.id && b.company.channelId === selected.value?.company.channelId))
const candidates = computed(() => {
  const c = user.value?.company
  const root = c && trade.companyById(c.parentId ?? c.id)
  return root ? trade.members(root, true).filter(b => b.id !== user.value?.id) : []
})
watch(selected, () => {
  replacement.value = ''
  failed.value = false
  confirm.value = !!user.value && !user.value.isCompanyAdmin
}, { immediate: true })
function remove() {
  if (!user.value || !trade.removeUser(user.value, replacement.value || null)) {
    failed.value = true
    return
  }
  selected.value = undefined
  emit('removed')
}
</script>

<template>
  <MpDrawerWrapper :model-value="!!user?.isCompanyAdmin" title="Revoke admin access" :subtitle="user?.name"
    @update:model-value="!$event && (selected = undefined)">
    <MpFormGrid>
      <MpAlert tone="warning">This removes trade access. The replacement will manage users and orders across all locations.</MpAlert>
      <v-select v-model="replacement" label="Company admin" :items="[
        { title: 'Appoint later', value: '' },
        ...candidates.map(b => ({ title: b.name + ' · ' + b.company.name, value: b.id }))]" />
      <p v-if="!replacement" class="text-body-2">You can appoint a new admin later. Other buyers can continue to order.</p>
      <MpAlert v-if="failed" tone="error">Check the replacement and try again.</MpAlert>
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="selected = undefined">Cancel</v-btn>
      <v-btn color="error" variant="flat" @click="confirm = true">Revoke access</v-btn>
    </template>
  </MpDrawerWrapper>
  <MpConfirmDialog :model-value="confirm && !!user" title="Revoke trade access?" danger confirm-label="Revoke access"
    :message="(user?.name ?? '') + ' will lose trade access. Their past orders will stay.'"
    @update:model-value="confirm = $event; if (!$event && !user?.isCompanyAdmin) selected = undefined" @confirm="remove" />
</template>
