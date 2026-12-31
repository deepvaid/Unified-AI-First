<script setup lang="ts">
// The accounts someone can switch to, with a search by name or number: the panel the account
// button in the bar opens (MpAccountDropdown), and what Switch opens in the menu under the
// name (MpUserDropdown). One list, so the two cannot differ.
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { roleIn, useAccountsStore, type Account } from '@/stores/useAccounts'
import SwitchList from './SwitchList.vue'

const props = defineProps<{
  /** The accounts listed. Defaults to every account. */
  accounts?: Account[]
}>()
/** An account was chosen, or a trial started: whoever holds the list closes. */
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const store = useAccountsStore()

const items = computed(() => [...(props.accounts ?? store.accounts)]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((account) => ({ id: account.id, name: account.name, sub: `${account.id} · ${roleIn(account)}` })))

async function switchTo(id: string) {
  emit('close')
  // Reflect the chosen account in the URL so it stays the source of truth for
  // gating; keep the current page, swapping only the accountId.
  const current = router.currentRoute.value
  if (current.name && current.params.accountId && current.params.accountId !== id) {
    // A conversation is one account's own.
    const { conversationId: _theirs, ...params } = current.params
    const stayed = await router
      .push({ name: current.name, params: { ...params, accountId: id }, query: current.query })
      .catch(() => router.push({ name: 'DaVinciAI', params: { accountId: id } }))
    // The page has unsaved changes and is asking about them: the account is as it was.
    if (stayed) return
  }
  store.switchTo(id)
}

function startTrial() {
  emit('close')
  void router.push('/signup')
}
</script>

<template>
  <SwitchList :items="items" :active-id="store.activeId" placeholder="Search by name or number" ariaLabel="Search accounts by name or number" many="accounts" @choose="switchTo">
    <template #mark><v-icon class="um-item__icon" size="20">building-2</v-icon></template>
    <template #footer>
      <button type="button" class="um-item" @click="startTrial">
        <v-icon class="um-item__icon" size="20">plus</v-icon>
        <span class="um-item__body">
          <span class="um-item__title d-block">Start free trial</span>
          <span class="um-item__sub d-block">Create a new workspace, 14 days free</span>
        </span>
      </button>
    </template>
  </SwitchList>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';
</style>
