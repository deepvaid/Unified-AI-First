<script setup lang="ts">
// The accounts someone can switch to, with a search by name or number: what the account button in the bar
// opens (CurrentAccountMenu), and what Switch opens in the menu under the name (CurrentUserMenu).
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCurrentAccounts } from './accounts'
import { cur } from '../paths'

const props = defineProps<{ accountId: string }>()
/** An account was chosen: whoever holds the list closes. */
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const { accounts } = useCurrentAccounts(() => props.accountId)

const search = ref('')
const shown = computed(() => {
  const query = (search.value ?? '').trim().toLowerCase()
  return accounts.value.filter((entry) => entry.name.toLowerCase().includes(query) || entry.id.includes(query))
})

function switchTo(id: string) {
  emit('close')
  if (id !== props.accountId) void router.push(cur(`/accounts/${id}/dashboard`))
}
</script>

<template>
  <div>
    <div class="cur-account-search">
      <!-- Enter would otherwise reach the menu around the list, which closes on it. -->
      <v-text-field
        v-model="search"
        prepend-inner-icon="search"
        placeholder="Search by name or number"
        aria-label="Search accounts by name or number"
        density="compact"
        hide-details
        @keydown.enter.stop
      />
    </div>
    <div class="um-section um-section--last">
      <button
        v-for="entry in shown"
        :key="entry.id"
        type="button"
        class="um-item"
        :class="{ 'um-item--active': entry.id === accountId }"
        :aria-pressed="entry.id === accountId"
        @click="switchTo(entry.id)"
      >
        <v-icon class="um-item__icon" size="20">building-2</v-icon>
        <span class="um-item__body">
          <span class="um-item__title d-block">{{ entry.name }}</span>
          <span class="um-item__sub d-block">{{ entry.id }} · {{ entry.role }}</span>
        </span>
        <v-icon v-if="entry.id === accountId" size="16" color="primary">check</v-icon>
      </button>
      <div v-if="!shown.length" class="cur-account-none" role="status">No accounts match “{{ search.trim() }}”</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

.cur-account-search {
  padding: var(--mp-space-12) var(--mp-space-12) var(--mp-space-4);
}

.cur-account-none {
  padding: var(--mp-space-16) var(--mp-component-listItem-paddingInline);
  color: var(--muted);
  font-size: var(--mp-fontSize-13);
  text-align: center;
}
</style>
