<script setup lang="ts">
// Blogs — live /commerce/:accountId/stores/:storeId/blogs (docs/current-app/specs/store-admin.md). Its
// Settings (the blog's own SEO) was not opened on live.
import CurPage from '../../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../../kit/useStorePage'
import EntryList from '../EntryList.vue'

const { admin, at } = useStorePage()
</script>

<template>
  <CurPage title="Blogs">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="settings">Settings</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="at('blogs/new')">New Blog</v-btn>
    </template>
    <EntryList v-model="admin.blogs" name-title="Blog Title" table-title="All blogs" noun="Blog" :to="(e) => at(`blogs/${e.id}`)" />
  </CurPage>
</template>
