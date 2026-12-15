import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, defineComponent, h, provide } from 'vue'
import { isolateStorage } from '@/stories/decorators'
import { createSection } from '@/storefront/themeSections'
import type { ThemeSection } from '@/storefront/themeSections'
import { VITAHEAL_THEME_TEMPLATES } from '@/storefront/vitahealDemo'
import { useCommerceStore } from '@/stores/useCommerce'
import { STOREFRONT_PRODUCT } from '../storefrontContext'
import BenefitPillars from './BenefitPillars.vue'
import CampaignBanner from './CampaignBanner.vue'
import ComparisonTable from './ComparisonTable.vue'
import FaqSection from './FaqSection.vue'
import IngredientCards from './IngredientCards.vue'
import Marquee from './Marquee.vue'
import ProductStory from './ProductStory.vue'
import StatsStrip from './StatsStrip.vue'
import Testimonials from './Testimonials.vue'
import { sectionComponent } from '.'
import { withStorefront } from './storyContext'

// Vitaheal's product page under the buy box, section by section, as the sections drawing
// draws it for one product (2026-12-11, after Shopify's Flawless › Heal preset).
const product = VITAHEAL_THEME_TEMPLATES.product
const STORY_KINDS = ['marquee', 'product-story', 'benefit-pillars', 'ingredient-cards', 'comparison-table', 'stats-strip', 'testimonials', 'faq']
const storySections = product.filter((s) => STORY_KINDS.includes(s.kind))
const sectionOf = (kind: string): ThemeSection => storySections.find((s) => s.kind === kind)!

/** Shares a Vitaheal product with the sections inside, as the product page does. */
const ForProduct = defineComponent({
  props: { productId: { type: Number, default: 2001 } },
  setup(props, { slots }) {
    const commerce = useCommerceStore()
    provide(STOREFRONT_PRODUCT, computed(() => commerce.products.find((p) => p.id === props.productId)!))
    return () => h('div', { style: 'padding-bottom: 64px' }, slots.default?.())
  },
})

const meta = {
  title: 'Product/Storefront/Storytelling sections',
  component: ProductStory,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
### Overview
The sections a supplement brand's product page tells its story with, after the kinds of sections in
Shopify's **Flawless › Heal** preset, in Vitaheal's own look and words. A product template draws them
under the buy box (\`StorefrontProductPage\` sends every kind it does not draw itself through
\`SECTION_COMPONENTS\`); most go on the home page too.

| Kind | Component | What it draws | Reads |
|---|---|---|---|
| \`marquee\` | Marquee | Short promises scrolling across; still for less motion | \`marquee-item\` blocks |
| \`product-story\` | ProductStory | The product's story beside its second photo ("Unwind, explained") | the product's \`detail.story\` |
| \`benefit-pillars\` | BenefitPillars | Three numbered reasons | the product's \`detail.benefits\` (\`source: 'Product'\`) or \`feature\` blocks |
| \`ingredient-cards\` | IngredientCards | A card per ingredient: amount per serving, form, Daily Value | the product's facts panel |
| \`comparison-table\` | ComparisonTable | The store beside two generic columns, a row per point; a real table | \`comparison-row\` blocks |
| \`stats-strip\` | StatsStrip | Up to three big figures | \`stat\` blocks |
| \`testimonials\` | Testimonials | Three quote cards with stars | the product's reviews (\`source: 'Product'\`) or \`quote\` blocks |
| \`faq\` | FaqSection | Questions beside the head, each a native disclosure | \`faq-item\` blocks |
| \`campaign-banner\` | CampaignBanner | The running campaign, its code (Copy) and a countdown to its end; nothing while none runs | the store's campaigns |

\`{product}\` in a title reads as the product's name. A section that reads the product and finds
nothing for it draws nothing (Nasal Strips has no ingredient cards). The rules are pure, in
\`src/storefront/productSections.ts\`. Out of system on purpose (P4-8): the store's theme variables.
        `,
      },
    },
  },
  decorators: [withStorefront({ channelId: 'vitaheal-demo' }), isolateStorage],
} satisfies Meta<typeof ProductStory>

export default meta
type Story = StoryObj<typeof meta>

/** Every storytelling section of Vitaheal's product template, for Unwind, in order. */
export const Default: Story = {
  render: () => ({
    components: { ForProduct },
    setup: () => ({ sections: storySections, sectionComponent }),
    template: '<ForProduct><component :is="sectionComponent(s.kind)" v-for="s in sections" :key="s.id" :section="s" /></ForProduct>',
  }),
}

/** The store's promises, scrolling in the button colour. */
export const ScrollingText: Story = {
  render: () => ({
    components: { Marquee },
    setup: () => ({ section: sectionOf('marquee') }),
    template: '<Marquee :section="section" />',
  }),
}

/** Clear Focus explained, beside its second photo. */
export const ProductStoryClearFocus: Story = {
  render: () => ({
    components: { ForProduct, ProductStory },
    setup: () => ({ section: sectionOf('product-story') }),
    template: '<ForProduct :product-id="2002"><ProductStory :section="section" /></ForProduct>',
  }),
}

/** Unwind's three benefits. */
export const Benefits: Story = {
  render: () => ({
    components: { ForProduct, BenefitPillars },
    setup: () => ({ section: sectionOf('benefit-pillars') }),
    template: '<ForProduct><BenefitPillars :section="section" /></ForProduct>',
  }),
}

/** A new pillars section as the builder adds one: its starter features ("A first reason"), for the merchant to write over. */
export const BenefitsAsAdded: Story = {
  render: () => ({
    components: { ForProduct, BenefitPillars },
    setup: () => ({ section: createSection('benefit-pillars', {}, 'story-pillars') }),
    template: '<ForProduct><BenefitPillars :section="section" /></ForProduct>',
  }),
}

/** Daily Multi's six ingredients, three to a row, each with its Daily Value. */
export const Ingredients: Story = {
  render: () => ({
    components: { ForProduct, IngredientCards },
    setup: () => ({ section: sectionOf('ingredient-cards') }),
    template: '<ForProduct :product-id="2016"><IngredientCards :section="section" /></ForProduct>',
  }),
}

/** Vitaheal beside a typical store brand and a typical gummy, with Electrolytes' pack shot. */
export const Comparison: Story = {
  render: () => ({
    components: { ForProduct, ComparisonTable },
    setup: () => ({ section: sectionOf('comparison-table') }),
    template: '<ForProduct :product-id="2005"><ComparisonTable :section="section" /></ForProduct>',
  }),
}

/** The store's figures on its tint. */
export const Stats: Story = {
  render: () => ({
    components: { StatsStrip },
    setup: () => ({ section: sectionOf('stats-strip') }),
    template: '<StatsStrip :section="section" />',
  }),
}

/** Unwind's reviews, with its average beside the title. */
export const Reviews: Story = {
  render: () => ({
    components: { ForProduct, Testimonials },
    setup: () => ({ section: sectionOf('testimonials') }),
    template: '<ForProduct><Testimonials :section="section" /></ForProduct>',
  }),
}

/** The store's questions, the first one open. */
export const Faq: Story = {
  render: () => ({
    components: { ForProduct, FaqSection },
    setup: () => ({ section: sectionOf('faq') }),
    template: '<ForProduct><FaqSection :section="section" /></ForProduct>',
  }),
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLDetailsElement>('.sff__item')?.setAttribute('open', '')
  },
}

/** Nasal Strips has no facts panel: its story and benefits show, its ingredient cards do not. */
export const NoFactsPanel: Story = {
  render: () => ({
    components: { ForProduct },
    setup: () => ({ sections: ['product-story', 'benefit-pillars', 'ingredient-cards'].map(sectionOf), sectionComponent }),
    template: '<ForProduct :product-id="2004"><component :is="sectionComponent(s.kind)" v-for="s in sections" :key="s.id" :section="s" /></ForProduct>',
  }),
}

/** Vitaheal's home page band: Winter wellness week, its code and the time left. */
export const CampaignCountdown: Story = {
  render: () => ({
    components: { CampaignBanner },
    setup: () => ({ section: VITAHEAL_THEME_TEMPLATES.home.find((s) => s.kind === 'campaign-banner')! }),
    template: '<CampaignBanner :section="section" />',
  }),
}
