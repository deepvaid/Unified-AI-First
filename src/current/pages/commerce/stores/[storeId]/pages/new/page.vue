<script setup lang="ts">
// Create Page — live /commerce/:accountId/stores/:storeId/pages/new (docs/current-app/specs/store-admin.md).
import { useStorePage } from '../../../../../../kit/useStorePage'
import EntryEditor from '../../EntryEditor.vue'

const { admin, at } = useStorePage()
</script>

<template>
  <EntryEditor noun="Page" section="Pages" :list-path="at('pages')" :entries="admin.pages" />
</template>
