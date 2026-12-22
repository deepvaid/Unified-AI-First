<script setup lang="ts">
import { useTheme } from 'vuetify'
import tokens from '@/design-tokens/tokens.json'

interface ColorEntry {
  name: string
  /** As written in tokens.json — an alias such as `{color.neutral.400}` stays visible as the label. */
  value: string
  /** The literal CSS colour the alias resolves to; what the swatch paints. */
  paint: string
  token: string
}

interface ColorGroup {
  label: string
  colors: ColorEntry[]
}

const colorData = tokens.color as Record<string, Record<string, { $value: string }> | { $description?: string }>

// CSS cannot read the braces of an alias, so follow it through tokens.json to its literal.
function resolve(value: string, depth = 0): string {
  const ref = /^\{(.+)\}$/.exec(value)
  if (!ref || depth > 5) return value
  let node: unknown = tokens
  for (const part of (ref[1] ?? '').split('.')) node = (node as Record<string, unknown> | undefined)?.[part]
  const next = (node as { $value?: string } | undefined)?.$value
  return next ? resolve(next, depth + 1) : value
}

function buildGroups(): ColorGroup[] {
  const groups: ColorGroup[] = []

  for (const [groupKey, groupVal] of Object.entries(colorData)) {
    if (typeof groupVal !== 'object' || '$value' in groupVal) continue
    const colors: ColorEntry[] = []

    for (const [colorKey, colorVal] of Object.entries(groupVal)) {
      if (colorKey === '$description') continue
      if (typeof colorVal === 'object' && '$value' in colorVal) {
        const value = (colorVal as { $value: string }).$value
        colors.push({
          name: colorKey,
          value,
          paint: resolve(value),
          token: `color.${groupKey}.${colorKey}`,
        })
      }
    }

    if (colors.length > 0) {
      groups.push({
        label: groupKey.charAt(0).toUpperCase() + groupKey.slice(1),
        colors,
      })
    }
  }

  return groups
}

const groups = buildGroups()

const theme = useTheme()

function channels(css: string): { rgb: number[]; alpha: number } | null {
  const fn = /^rgba?\(([^)]+)\)$/.exec(css.trim())
  if (fn) {
    const [r = 0, g = 0, b = 0, alpha = 1] = (fn[1] ?? '').split(',').map(Number)
    return { rgb: [r, g, b], alpha }
  }
  const hex = css.replace('#', '')
  if (hex.length < 6) return null
  return { rgb: [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), alpha: 1 }
}

// True black: with the off-black this used to be, a mid-grey swatch tops out at 4.3-4.5:1 on either ink.
const DARK_INK = '#000000'

function relativeLuminance([r = 0, g = 0, b = 0]: number[]): number {
  const linear = (channel: number) => {
    const v = channel / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

function textColor(css: string): string {
  // Return whichever of the two inks reads better on the swatch
  const swatch = channels(css)
  if (!swatch) return DARK_INK
  // A translucent swatch shows the card behind it, so judge the label against the composite.
  const surface = channels(theme.current.value.colors.surface)?.rgb ?? [255, 255, 255]
  const shown = swatch.rgb.map((c, i) => c * swatch.alpha + (surface[i] ?? 255) * (1 - swatch.alpha))
  const bg = relativeLuminance(shown) + 0.05
  const onDark = bg / (relativeLuminance(channels(DARK_INK)?.rgb ?? []) + 0.05)
  const onWhite = 1.05 / bg
  return onDark >= onWhite ? DARK_INK : '#FFFFFF'
}
</script>

<template>
  <div>
    <div class="mb-6">
      <div class="d-flex align-center gap-2 mb-2">
        <v-chip size="x-small" variant="tonal" color="primary" label>Token source</v-chip>
        <span class="text-caption text-medium-emphasis">Structured palette exploration</span>
      </div>
      <div class="design-kit-section-title">Colors</div>
      <div class="text-medium-emphasis mt-1">
        Semantic color palette from <code>tokens.json</code> with light, dark, and sidebar sets.
      </div>
    </div>

    <div v-for="group in groups" :key="group.label" class="mb-8">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="design-kit-group-title">{{ group.label }}</div>
        <v-chip size="x-small" variant="tonal" color="secondary">{{ group.colors.length }} tokens</v-chip>
      </div>

      <div class="design-kit-color-grid">
        <div
          v-for="color in group.colors"
          :key="color.token"
          class="design-kit-color-card"
        >
          <!-- Color swatch -->
          <div
            class="design-kit-swatch"
            :style="{ background: color.paint }"
          >
            <span
              class="design-kit-mono design-kit-swatch-text"
              :style="{ color: textColor(color.paint) }"
            >
              {{ color.value }}
            </span>
          </div>

          <!-- Meta -->
          <div class="design-kit-card-meta">
            <div class="design-kit-token-name">
              {{ color.name }}
            </div>
            <div class="design-kit-mono design-kit-token-path">
              {{ color.token }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.design-kit-section-title {
  font-size: var(--mp-fontSize-28);
  font-weight: 700;
  letter-spacing: -0.03em;
  color: rgb(var(--v-theme-on-surface));
}

.design-kit-group-title {
  font-size: 16px;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.design-kit-color-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}

.design-kit-color-card {
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: rgb(var(--v-theme-surface));
}

.design-kit-swatch {
  height: 76px;
  display: flex;
  align-items: flex-end;
  padding: 10px;
}

.design-kit-swatch-text {
  font-size: 11px;
  font-weight: 500;
}

.design-kit-card-meta {
  background: rgba(var(--v-theme-surface-variant), 0.45);
  padding: 10px 12px;
}

.design-kit-token-name {
  font-size: 12px;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.design-kit-token-path {
  font-size: 11px;
  color: rgb(var(--v-theme-on-surface-variant));
  margin-top: 2px;
}

.design-kit-mono {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
}
</style>
