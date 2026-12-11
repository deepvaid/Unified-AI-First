import type { Component } from 'vue'
import AnnouncementBar from './AnnouncementBar.vue'
import BenefitPillars from './BenefitPillars.vue'
import CampaignBanner from './CampaignBanner.vue'
import CollectionGrid from './CollectionGrid.vue'
import ComparisonTable from './ComparisonTable.vue'
import FaqSection from './FaqSection.vue'
import FeaturedProducts from './FeaturedProducts.vue'
import IconRow from './IconRow.vue'
import ImageBanner from './ImageBanner.vue'
import ImageWithText from './ImageWithText.vue'
import IngredientCards from './IngredientCards.vue'
import LogoStrip from './LogoStrip.vue'
import Marquee from './Marquee.vue'
import Newsletter from './Newsletter.vue'
import ProductStory from './ProductStory.vue'
import RichText from './RichText.vue'
import StatsStrip from './StatsStrip.vue'
import Testimonials from './Testimonials.vue'
import VehicleFinder from './VehicleFinder.vue'

// The sections of the sections drawing (Northfold, Torqline, Vitaheal…): one
// component per section kind, each taking the section as its `section` prop.
// StorefrontHome draws the home template through it, and StorefrontProductPage every
// product-template section that is not the buy box or the row of other products (a
// section there reads the page's product with useSectionProduct). A kind with no
// component here draws nothing. The header and footer are StorefrontHeader's
// and StorefrontFooter's. Adding a kind: write its component, list it here, and add
// it to the catalogue in src/storefront/themeSections.ts so the builder offers it.

export const SECTION_COMPONENTS: Readonly<Record<string, Component>> = {
  'announcement-bar': AnnouncementBar,
  // An `image-banner` with button blocks, and the older `hero` with one button: one banner.
  'image-banner': ImageBanner,
  hero: ImageBanner,
  'collection-grid': CollectionGrid,
  'image-with-text': ImageWithText,
  'featured-products': FeaturedProducts,
  'rich-text': RichText,
  'icon-row': IconRow,
  // Brand logos on cards, each a link to the brand's products (Lumos).
  'logo-strip': LogoStrip,
  newsletter: Newsletter,
  // An auto-parts store's hero: a photo with the Year → Make → Model selects.
  'vehicle-finder': VehicleFinder,
  // Storytelling (Vitaheal, after the Flawless › Heal preset).
  marquee: Marquee,
  'product-story': ProductStory,
  'benefit-pillars': BenefitPillars,
  'ingredient-cards': IngredientCards,
  'comparison-table': ComparisonTable,
  'stats-strip': StatsStrip,
  faq: FaqSection,
  testimonials: Testimonials,
  // The store's running campaign, counting down to its end.
  'campaign-banner': CampaignBanner,
}

/** Kinds that open a page with a photograph and its headline: the first one names the page (its h1). */
export const BANNER_KINDS: readonly string[] = ['image-banner', 'hero', 'vehicle-finder']

export function sectionComponent(kind: string): Component | undefined {
  return SECTION_COMPONENTS[kind]
}
