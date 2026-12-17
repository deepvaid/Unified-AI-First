<script setup lang="ts">
// Page Templates — live /commerce/:accountId/stores/:storeId/campaigns/templates (docs/current-app/specs/store-admin.md).
// Live's store had no published theme, so only its notice was seen; these stores have one, so the page
// lists that theme's page templates, each opening in the theme builder.
import MpAlert from '@/components/MpAlert.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import { useStoreThemes } from '../../../../../../kit/storeThemes'
import { useStorePage } from '../../../../../../kit/useStorePage'

const { store, at } = useStorePage()
const theme = useStoreThemes(store).current
const rows = ['Home', 'Product', 'Collection', 'Cart'].map((page) => ({ id: page, page, template: 'Default' }))
const headers = [
  { title: 'Page', key: 'page', sortable: false },
  { title: 'Template', key: 'template', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Page Templates">
    <MpAlert v-if="!theme" tone="info" live="off">This store has no published theme. Publish a theme to manage page templates.</MpAlert>
    <CurTable v-else :headers="headers" :items="rows" :title="theme.name">
      <template #item.actions="{ item }">
        <div class="d-flex justify-end"><v-btn icon="pencil" variant="text" :to="at(`themes/${theme.id}/builder`)" :aria-label="`Edit the ${item.page} template`" /></div>
      </template>
    </CurTable>
  </CurPage>
</template>
