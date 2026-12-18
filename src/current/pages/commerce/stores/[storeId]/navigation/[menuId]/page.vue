<script setup lang="ts">
// Edit Navigation — live /commerce/:accountId/stores/:storeId/navigation/:menuId (docs/current-app/specs/store-admin.md).
import { useRoute } from 'vue-router'
import MenuEditor from '../../MenuEditor.vue'

const route = useRoute()
</script>

<template>
  <MenuEditor :id="String(route.params.menuId)" />
</template>
