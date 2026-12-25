<script setup lang="ts">
// One thing that needs a look on a collection: what is wrong, the products it is about, and the press
// that puts it right (rules in src/merchandising/collectionHealth.ts).
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import { isItsOwn, type CollectionIssue } from '@/merchandising/collectionHealth'

const props = defineProps<{
  issue: CollectionIssue
  text: { title: string; text: string; action: string }
  /** A product's name by its id. */
  nameOf: (productId: string) => string
  /** The page has the same press already. */
  noAction?: boolean
}>()
defineEmits<{ settle: [] }>()

const lists = computed(() => {
  if (props.issue.kind === 'differs') {
    return [
      { title: 'To add', products: props.issue.add },
      { title: 'To remove', products: props.issue.remove },
    ].filter(({ products }) => products.length)
  }
  return props.issue.kind === 'not_in_search' ? [{ title: '', products: props.issue.products }] : []
})
</script>

<template>
  <MpAlert :tone="isItsOwn(issue) ? 'warning' : 'info'" live="off" :title="text.title">
    {{ text.text }}
    <div v-if="lists.length" class="merch-issue__lists">
      <div v-for="list in lists" :key="list.title">
        <div v-if="list.title" class="font-weight-medium">{{ list.title }}</div>
        <ul class="merch-issue__list">
          <li v-for="id in list.products" :key="id">{{ nameOf(id) }}</li>
        </ul>
      </div>
    </div>
    <template v-if="!noAction" #actions>
      <v-btn variant="outlined" size="small" class="text-none" @click="$emit('settle')">{{ text.action }}</v-btn>
    </template>
  </MpAlert>
</template>

<style scoped>
.merch-issue__lists {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8) var(--mp-space-32);
  margin-top: var(--mp-space-8);
}

.merch-issue__list {
  padding-inline-start: var(--mp-space-16);
}
</style>
