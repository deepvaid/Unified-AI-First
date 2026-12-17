<script setup lang="ts">
// Edit Policy Content — live /commerce/:accountId/stores/:storeId/policies/:policyId (docs/current-app/specs/store-admin.md).
import { useStorePage } from '../../../../../../kit/useStorePage'
import EntryEditor from '../../EntryEditor.vue'

const { route, admin, at } = useStorePage()
</script>

<template>
  <EntryEditor noun="Policy" section="Policies" :list-path="at('policies')" :entries="admin.policies" :id="String(route.params.policyId)" />
</template>
