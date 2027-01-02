<script setup lang="ts">
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { settingsRailGroups } from '@/components/settings/settingsMenu'
import { TABLE_FITS_CONTAINER } from '@/composables/useResponsiveTableHeaders'
import { pageKey } from '@/router/pageKey'
import { useAccountAccess } from '@/stores/useAccountAccess'
import { useAccountsStore } from '@/stores/useAccounts'

const route = useRoute()

// The rail and the page's reading width leave a Settings table about 800px even on a wide
// window, so its tables choose columns by their own width rather than the window's.
provide(TABLE_FITS_CONTAINER, true)

const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? '2000290'
})

const accounts = useAccountsStore()
const access = useAccountAccess()
/** Only for who can answer them. */
const groups = computed(() => settingsRailGroups(accountId.value, { 'partner-access': accounts.canManage ? access.waitingAt(accountId.value) : 0 }))
</script>

<template>
  <div class="settings-shell mp-frame-fill d-flex">
    <!-- P4-7: was a bespoke SettingsSidebar — a near-verbatim copy of MpSectionRail
         at its own item height. The rail's `title` + `searchable` props were built
         for this flavor; Retail and Merchandising already used them. -->
    <MpSectionRail
      ariaLabel="Settings navigation"
      title="Settings"
      searchable
      search-placeholder="Search Settings"
      :groups="groups"
    />
    <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
    <div class="settings-shell__content" data-page-scroll>
      <router-view :key="pageKey" />
    </div>
  </div>
</template>

<style scoped lang="scss">
/* .mp-frame-fill owns the bleed-to-edge margins and the frame height; the
   scoped rules only add the flex geometry and the stacked breakpoint. */
.settings-shell {
  align-items: stretch;
}

.settings-shell__content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-space-24) var(--mp-layout-shellInsetInline) var(--mp-layout-shellInsetBlock) var(--mp-layout-shellInsetBlock);
}

@media (max-width: 1024px) {
  .settings-shell__content {
    padding: var(--mp-space-20) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium) var(--mp-layout-shellInsetMedium);
  }
}

@media (max-width: 900px) {
  .settings-shell {
    flex-direction: column;
    height: auto;
    overflow: visible;
  }

  .settings-shell__content {
    overflow: visible;
  }
}

@media (max-width: 640px) {
  .settings-shell__content {
    padding: var(--mp-space-16) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact) var(--mp-layout-shellInsetCompact);
  }
}
</style>

