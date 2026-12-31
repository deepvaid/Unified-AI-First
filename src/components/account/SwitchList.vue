<script setup lang="ts" generic="Item extends { id: string; name: string; sub: string }">
// The list you switch in, with a search by name or number: the accounts of the app (AccountSwitchList) and the partners
// of the partner portal. It shows what it is given and says which one was chosen; the host does the switching.
import { computed, ref } from 'vue'

const props = defineProps<{
  items: Item[]
  /** The one you are in. */
  activeId: string
  placeholder: string
  /** Names the search field: it has no visible label. */
  ariaLabel: string
  /** What the things are, for "No accounts match". */
  many: string
}>()
const emit = defineEmits<{ choose: [id: string] }>()
defineSlots<{
  /** In front of a name. */
  mark(props: { item: Item }): unknown
  /** Below the list: a way to get another one. */
  footer?(): unknown
}>()

const search = ref('')
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  return props.items.filter((item) => item.name.toLowerCase().includes(query) || item.id.includes(query))
})
</script>

<template>
  <div class="account-list">
    <div class="account-list__search">
      <v-icon size="16" class="account-list__search-icon">search</v-icon>
      <input v-model="search" type="text" :placeholder="placeholder" :aria-label="ariaLabel">
    </div>
    <div class="account-list__rows">
      <button
        v-for="item in shown"
        :key="item.id"
        type="button"
        class="um-item"
        :class="{ 'um-item--active': item.id === activeId }"
        :aria-pressed="item.id === activeId"
        @click="emit('choose', item.id)"
      >
        <slot name="mark" :item="item" />
        <span class="um-item__body">
          <span class="um-item__title d-block">{{ item.name }}</span>
          <span class="um-item__sub d-block">{{ item.sub }}</span>
        </span>
        <v-icon v-if="item.id === activeId" size="16" color="primary">check</v-icon>
      </button>
      <div v-if="!shown.length" class="account-list__empty">No {{ many }} match “{{ search.trim() }}”</div>
    </div>
    <template v-if="$slots.footer">
      <div class="um-divider" />
      <div class="um-section"><slot name="footer" /></div>
    </template>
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
