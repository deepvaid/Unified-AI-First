<script setup lang="ts">
// Settings, the target app's way (the product owner's ask, 17 Dec 2026): live's eight sections and
// their items as a rail beside the page (src/views/Settings/SettingsLayout.vue is the target's).
// Live's "Search by keyword" searches the rail. A page below an item keeps the item lit.
import { computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'
import { RAIL_ROOT } from '../kit/railShell'
import { SECTIONS, routePath, settingsItemOf } from '../nav/settingsRail'
import RailFrame from './RailFrame.vue'

const route = useRoute()
const router = useRouter()
const accountId = computed(() => String(route.params.accountId ?? CURRENT_ACCOUNT_ID))
const root = computed(() => cur(`/accounts/${accountId.value}/settings`))
provide(RAIL_ROOT, { title: computed(() => 'Settings'), path: root })

/** The names of the routes each item covers: its own page and the pages below it. */
const covered = new Map<string, string[]>()
for (const { name } of router.getRoutes()) {
  if (typeof name !== 'string' || !name.startsWith('cur:')) continue
  const item = settingsItemOf(name.slice(4))
  if (item) covered.set(item, [...(covered.get(item) ?? []), name])
}

const groups = computed(() => SECTIONS.map((section) => ({
  title: section.title,
  items: section.cards.map((card) => ({
    slug: card.label,
    label: card.label,
    to: cur(`/${card.scope}/${accountId.value}${card.path}`),
    match: covered.get(routePath(card)),
  })),
})))
</script>

<template>
  <RailFrame>
    <template #rail>
      <MpSectionRail ariaLabel="Settings navigation" title="Settings" searchable search-placeholder="Search by keyword" :groups="groups" />
    </template>
    <slot />
  </RailFrame>
</template>
