<script setup lang="ts">
import type { EmailBlock } from '@/marketing/emailBlocks'

/** One block of an email content as the reader sees it: in the editor, its preview and the preview page. */
defineProps<{ block: EmailBlock }>()
</script>

<template>
  <h2 v-if="block.type === 'title'" class="ece-title" :style="{ textAlign: block.align }">{{ block.text }}</h2>
  <p v-else-if="block.type === 'paragraph'" class="ece-paragraph" :style="{ textAlign: block.align }">{{ block.text }}</p>
  <ul v-else-if="block.type === 'list'" class="ece-list">
    <li v-for="(li, i) in block.items" :key="i">{{ li }}</li>
  </ul>
  <div v-else-if="block.type === 'image'" class="ece-image">
    <v-icon size="32">image</v-icon>
    <span class="text-caption text-medium-emphasis">{{ block.alt || 'Image' }}</span>
  </div>
  <div v-else-if="block.type === 'button'" :style="{ textAlign: block.align }">
    <span class="ece-button">{{ block.label }}</span>
  </div>
  <hr v-else-if="block.type === 'divider'" class="ece-divider" />
  <div v-else-if="block.type === 'spacer'" :style="{ height: `${block.height}px` }" />
  <div v-else-if="block.type === 'social'" class="ece-social" :style="{ textAlign: block.align }">
    <v-icon>facebook</v-icon><v-icon>instagram</v-icon><v-icon>twitter</v-icon><v-icon>linkedin</v-icon>
  </div>
  <pre v-else-if="block.type === 'html'" class="ece-html">{{ block.text }}</pre>
</template>

<style scoped>
/* A simulation of the merchant's email: it keeps its own literal type scale. */
.ece-title {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.3;
  color: rgb(var(--v-theme-on-surface));
}
.ece-paragraph {
  font-size: 0.95rem;
  line-height: 1.6;
  color: rgb(var(--v-theme-on-surface-variant));
}
.ece-list {
  padding-left: 20px;
  color: rgb(var(--v-theme-on-surface-variant));
  font-size: 0.95rem;
  line-height: 1.7;
}
.ece-image {
  height: 160px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-radius: 8px;
  color: rgb(var(--v-theme-on-surface-variant));
}
.ece-button {
  display: inline-block;
  padding: 10px 24px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
}
.ece-divider {
  border: none;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.16);
  margin: 4px 0;
}
.ece-social {
  display: flex;
  gap: 12px;
  color: rgb(var(--v-theme-on-surface-variant));
}
.ece-social[style*="center"] { justify-content: center; }
.ece-social[style*="right"] { justify-content: flex-end; }
.ece-html {
  font-family: monospace;
  font-size: 0.8rem;
  background: rgba(var(--v-theme-on-surface), 0.05);
  padding: 10px;
  border-radius: 6px;
  color: rgb(var(--v-theme-on-surface-variant));
  white-space: pre-wrap;
}
</style>
