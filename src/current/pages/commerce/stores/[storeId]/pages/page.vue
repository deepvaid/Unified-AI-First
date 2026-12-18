<script setup lang="ts">
// Pages — live /commerce/:accountId/stores/:storeId/pages (docs/current-app/specs/store-admin.md).
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'
import EntryList from '../EntryList.vue'

const { admin, at } = useStorePage()
</script>

<template>
  <CurPage title="Pages">
    <template #actions><v-btn color="primary" variant="flat" prepend-icon="plus" :to="at('pages/new')">New Page</v-btn></template>
    <EntryList v-model="admin.pages" name-title="Page Name" table-title="All pages" noun="Page" :to="(e) => at(`pages/${e.id}`)" />
  </CurPage>
</template>
