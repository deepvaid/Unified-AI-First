<script setup lang="ts">
// Edit Page Content — live /commerce/:accountId/stores/:storeId/pages/:pageId (docs/current-app/specs/store-admin.md).
import { useStorePage } from '../../../../../../kit/useStorePage'
import EntryEditor from '../../EntryEditor.vue'

const { route, admin, at } = useStorePage()
</script>

<template>
  <EntryEditor noun="Page" section="Pages" :list-path="at('pages')" :entries="admin.pages" :id="String(route.params.pageId)" />
</template>
