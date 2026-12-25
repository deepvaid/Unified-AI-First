<script setup lang="ts">
// The accounts someone can switch to, with a search by name or number: the panel the account
// button in the bar opens (MpAccountDropdown), and what Switch opens in the menu under the
// name (MpUserDropdown). One list, so the two cannot differ.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { roleIn, useAccountsStore, type Account } from '@/stores/useAccounts'

const props = defineProps<{
  /** The accounts listed. Defaults to every account. */
  accounts?: Account[]
}>()
/** An account was chosen, or a trial started: whoever holds the list closes. */
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const store = useAccountsStore()

const search = ref('')
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  return [...(props.accounts ?? store.accounts)]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((account) => account.name.toLowerCase().includes(query) || account.id.includes(query))
})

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
  <div class="account-list">
    <div class="account-list__search">
      <v-icon size="16" class="account-list__search-icon">search</v-icon>
      <input v-model="search" type="text" placeholder="Search by name or number" aria-label="Search accounts by name or number">
    </div>
    <div class="account-list__rows">
      <button
        v-for="account in shown"
        :key="account.id"
        type="button"
        class="um-item"
        :class="{ 'um-item--active': account.id === store.activeId }"
        :aria-pressed="account.id === store.activeId"
        @click="switchTo(account.id)"
      >
        <v-icon class="um-item__icon" size="20">building-2</v-icon>
        <span class="um-item__body">
          <span class="um-item__title d-block">{{ account.name }}</span>
          <span class="um-item__sub d-block">{{ account.id }} · {{ roleIn(account) }}</span>
        </span>
        <v-icon v-if="account.id === store.activeId" size="16" color="primary">check</v-icon>
      </button>
      <div v-if="!shown.length" class="account-list__empty">No accounts match “{{ search.trim() }}”</div>
    </div>
    <div class="um-divider" />
    <div class="um-section">
      <button type="button" class="um-item" @click="startTrial">
        <v-icon class="um-item__icon" size="20">plus</v-icon>
        <span class="um-item__body">
          <span class="um-item__title d-block">Start free trial</span>
          <span class="um-item__sub d-block">Create a new workspace, 14 days free</span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

.account-list__search {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  height: var(--mp-component-control-height);
  margin: var(--mp-space-8);
  padding: 0 var(--mp-space-10);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
  transition: border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}

.account-list__search:focus-within {
  border-color: var(--focus-ring);
  box-shadow: 0 0 0 2px rgba(var(--v-theme-primary), 0.15);
}

.account-list__search-icon {
  flex-shrink: 0;
  color: var(--muted);
}

.account-list__search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-primary);
  font-family: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.3;
}

.account-list__search input::placeholder {
  color: var(--muted);
}

.account-list__rows {
  /* Scroll measure, not a spacing step. */
  max-height: 380px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--mp-space-8) var(--mp-space-8);
}

.account-list__empty {
  padding: var(--mp-space-16) var(--mp-component-listItem-paddingInline);
  color: var(--muted);
  font-size: var(--mp-fontSize-13);
  text-align: center;
}
</style>
