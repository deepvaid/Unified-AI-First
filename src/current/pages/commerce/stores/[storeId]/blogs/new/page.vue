<script setup lang="ts">
// Create Blog — live /commerce/:accountId/stores/:storeId/blogs/new (docs/current-app/specs/store-admin.md).
import { useStorePage } from '../../../../../../kit/useStorePage'
import EntryEditor from '../../EntryEditor.vue'

const { admin, at } = useStorePage()
</script>

<template>
  <EntryEditor noun="Blog" section="Blogs" :list-path="at('blogs')" :entries="admin.blogs" />
</template>
