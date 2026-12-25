<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import AppMark from '@/components/apps/AppMark.vue'
import { appsFor } from '@/navigation/apps'
import { useAccountsStore } from '@/stores/useAccounts'

const route = useRoute()
const accounts = useAccountsStore()
const apps = computed(() => appsFor(accounts.signedUp))
const connected = computed(() => apps.value.filter((a) => a.connected))
// Clearing the field leaves it null.
const search = ref<string | null>('')
const query = computed(() => (search.value ?? '').trim().toLowerCase())

const found = computed(() => apps.value.filter((a) => [a.name, a.category, a.desc].some((text) => text.toLowerCase().includes(query.value))))
const sections = computed(() => (query.value
  ? [{ title: `${found.value.length} ${found.value.length === 1 ? 'result' : 'results'} for “${search.value!.trim()}”`, apps: found.value }]
  : [
      { title: 'Connected', apps: connected.value },
      { title: 'Ready to add', apps: apps.value.filter((a) => !a.connected) },
    ]))

// The side menu opens this page at one app (`?app=`): bring its card into view and mark it.
const opened = computed(() => String(route.query.app ?? ''))
watch(opened, async (id) => {
  if (!id) return
  await nextTick()
  document.getElementById(`app-${id}`)?.scrollIntoView({ block: 'center' })
}, { immediate: true })
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader
      title="App Directory"
      :subtitle="connected.length ? `${connected.length} connected · ${apps.length} available` : `${apps.length} apps available`"
    >
      <template #actions>
        <!-- hide-details: a toolbar search with no message of its own, kept flush at control height. -->
        <v-text-field
          v-model="search"
          placeholder="Search apps"
          aria-label="Search apps"
          prepend-inner-icon="search"
          clearable
          hide-details
          class="app-search"
        />
      </template>
    </MpPageHeader>

    <template v-for="section in sections" :key="section.title">
      <section v-if="section.apps.length" :aria-label="section.title">
        <h2 class="mp-section-title mb-3" :role="query ? 'status' : undefined">{{ section.title }}</h2>
        <div class="app-grid">
          <v-card
            v-for="app in section.apps"
            :id="`app-${app.id}`"
            :key="app.id"
            variant="flat"
            border
            rounded="lg"
            class="app-card mp-card-inset"
            :class="{ 'app-card--opened': app.id === opened }"
          >
            <AppMark :app="app" />
            <div class="app-card__body">
              <div class="app-card__name">
                <h3 class="mp-section-title">{{ app.name }}</h3>
                <MpStatusChip v-if="app.connected" status="Connected" type="connection" size="sm" />
              </div>
              <span class="app-card__category">{{ app.category }}</span>
              <p>{{ app.desc }}</p>
            </div>
          </v-card>
        </div>
      </section>
    </template>

    <v-card v-if="query && !found.length" variant="flat" border rounded="lg">
      <MpEmptyState
        icon="search-x"
        title="No apps match your search"
        :description="`Nothing in the directory matches “${search}”.`"
        action-label="Clear search"
        action-icon="x"
        @action="search = ''"
      />
    </v-card>
  </div>
</template>

<style scoped>
.app-search {
  width: var(--mp-component-toolbar-searchWidth);
  max-width: 100%;
}

.app-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: var(--mp-space-16);
}

.app-card {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-16);
}

.app-card--opened {
  box-shadow: 0 0 0 2px var(--accent-default) !important; /* a flat v-card sets none with !important */
}

.app-card__body {
  flex: 1;
  min-width: 0;
}

.app-card__name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.app-card__category {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.app-card__body p {
  margin: var(--mp-space-8) 0 0;
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-normal);
}
</style>
