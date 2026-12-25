<script setup lang="ts">
import { computed } from 'vue'
import { formBackground, type AcquisitionForm } from '@/stores/useForms'

// A sign-up form as a visitor sees it, drawn from its own blocks on its own background: small beside
// its name in the list, full size in its preview. A picture of the form, not one to fill in.

const props = withDefaults(defineProps<{
  form: Pick<AcquisitionForm, 'mainFormBlocks' | 'design'>
  /** `sm` stands beside a name in a table, `md` is the form at the size it opens. */
  size?: 'sm' | 'md'
}>(), {
  size: 'md',
})

const words = computed(() => props.form.mainFormBlocks.filter((block) => block.type !== 'email_submit'))
const button = computed(() => props.form.mainFormBlocks.find((block) => block.type === 'email_submit')?.text || 'Subscribe')
const ground = computed(() => formBackground(props.form.design))
const look = computed(() => ({ background: ground.value.background, borderRadius: `${props.form.design.borderRadius}px` }))
</script>

<template>
  <div class="form-thumb mp-force-light v-theme--maropostLight" :class="`form-thumb--${size}`" :aria-hidden="size === 'sm' || undefined" :inert="size === 'sm'">
    <div class="form-thumb__form" :class="{ 'form-thumb__form--dark': ground.dark }" :style="look">
      <template v-for="block in words" :key="block.id">
        <p v-if="block.type === 'title'" class="form-thumb__title" :style="{ textAlign: block.align }">{{ block.text }}</p>
        <p v-else-if="block.type === 'paragraph' || block.type === 'text'" class="form-thumb__text" :style="{ textAlign: block.align }">{{ block.text }}</p>
        <ul v-else-if="block.type === 'list'" class="form-thumb__list"><li v-for="(line, i) in block.items" :key="i">{{ line }}</li></ul>
        <hr v-else-if="block.type === 'divider'" class="form-thumb__rule">
        <div v-else-if="block.type === 'spacer'" :style="{ height: `${block.height}px` }" />
      </template>
      <span class="form-thumb__field">Email address</span>
      <span class="form-thumb__button">{{ button }}</span>
    </div>
  </div>
</template>

<style scoped>
.form-thumb {
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--surface-secondary);
}

.form-thumb--md {
  padding: var(--mp-component-card-paddingSpacious);
  border-radius: var(--mp-component-card-radius);
}

.form-thumb--sm {
  flex-shrink: 0;
  width: var(--mp-space-64);
  height: var(--mp-space-48);
  border-radius: var(--mp-radius-4);
}

/* The form, in the merchant's own colours: the same in either theme. */
.form-thumb__form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  width: 100%;
  max-width: var(--mp-component-state-measure);
  padding: var(--mp-space-32);
  font-size: var(--mp-fontSize-14);
  color: var(--on-surface);
}

.form-thumb__form--dark {
  color: var(--mp-color-neutral-0);
}

.form-thumb--sm .form-thumb__form {
  width: 76%;
  max-width: none;
  zoom: 0.14;
}

.form-thumb__title,
.form-thumb__text {
  margin: 0;
}

.form-thumb__title {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.25;
}

.form-thumb__list {
  padding-inline-start: var(--mp-space-20);
}

.form-thumb__rule {
  width: 100%;
  border: 0;
  border-top: 1px solid currentColor;
  opacity: 0.25;
}

.form-thumb__field,
.form-thumb__button {
  padding: var(--mp-space-10) var(--mp-space-16);
  border-radius: var(--mp-component-input-radius);
}

.form-thumb__field {
  background: color-mix(in srgb, currentColor 14%, transparent);
}

.form-thumb__button {
  font-weight: var(--mp-fontWeight-semibold);
  text-align: center;
  background: var(--accent-default);
  color: var(--accent-on);
}
</style>
