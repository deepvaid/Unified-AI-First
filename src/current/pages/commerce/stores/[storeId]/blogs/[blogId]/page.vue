<script setup lang="ts">
// Edit Blog Content — live /commerce/:accountId/stores/:storeId/blogs/:blogId (docs/current-app/specs/store-admin.md).
import { useStorePage } from '../../../../../../kit/useStorePage'
import EntryEditor from '../../EntryEditor.vue'

const { route, admin, at } = useStorePage()
</script>

<template>
  <EntryEditor noun="Blog" section="Blogs" :list-path="at('blogs')" :entries="admin.blogs" :id="String(route.params.blogId)" />
</template>
