<script setup lang="ts">
// Policies — live /commerce/:accountId/stores/:storeId/policies (docs/current-app/specs/store-admin.md):
// live's six, each on or off; none is added or deleted.
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'
import EntryList from '../EntryList.vue'

const { admin, at } = useStorePage()
</script>

<template>
  <CurPage title="Policies">
    <EntryList v-model="admin.policies" name-title="Policy Name" table-title="All policies" noun="Policy" policy :to="(e) => at(`policies/${e.id}`)" />
  </CurPage>
</template>
