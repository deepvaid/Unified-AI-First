import type { Meta, StoryObj } from '@storybook/vue3'
import DvCatalogDraftCard from './DvCatalogDraftCard.vue'
import { grid } from '@/stories/storyTemplate'
import { constrain } from '@/stories/decorators'
import {
  generateCreateDraft,
  generateEnrichDraft,
  type CatalogGenOutcome,
  type CatalogGenSuccess,
  type ProductSnapshot,
} from '@/composables/useCatalogGenerator'

// Fixtures come from the real generator, so the story always shows what the drawer shows.
const VOCAB = {
  categories: ['Electronics', 'Apparel', 'Home & Kitchen', 'Sports & Outdoors', 'Beauty & Health', 'Tools & Garden'],
  collections: ['Coffee Tables', 'Chairs'],
  brands: ['Local Artisan'],
}

function success(outcome: CatalogGenOutcome): CatalogGenSuccess {
  if (!outcome.ok) throw new Error(outcome.message)
  return outcome
}

const SEED: ProductSnapshot = {
  name: 'Allbirds Tree Runners - Wool White', subtitle: '', sku: 'SKU-10009', description: '', brand: 'Global Goods',
  tag: '', categories: [], collection: '', options: [],
}

const create = success(generateCreateDraft('Create a men’s trail running shoe, Trail Runner Pro, with sizes and SEO', VOCAB))
const mug = success(generateCreateDraft('Add a ceramic coffee mug called Morning Ritual in white and sage, priced at $24', VOCAB))
const enrich = success(generateEnrichDraft(SEED, 'all', 'Improve the description, SEO and tags', VOCAB))
const description = success(generateEnrichDraft(SEED, 'description', 'Write a product description', VOCAB))
const seo = success(generateEnrichDraft(SEED, 'seo', 'Write the SEO title and meta description', VOCAB))
const rewrite = success(generateEnrichDraft({ ...SEED, description: 'Light everyday shoes made from eucalyptus fiber.', categories: ['Apparel'] }, 'all', 'Improve the description, SEO and tags, and put it in Sports & Outdoors', VOCAB))
const categories = success(generateEnrichDraft({ ...SEED, categories: ['Apparel'] }, 'categories', 'Add it to Sports & Outdoors and a new Gifts category', VOCAB))

const createArgs = { mode: 'create', draft: create.draft, keys: create.keys, gaps: create.gaps, notes: create.notes } as const
const enrichArgs = { mode: 'enrich', draft: enrich.draft, current: enrich.current, keys: enrich.keys, commitLabel: 'Save' } as const

const meta = {
  title: 'Product/Da Vinci/DvCatalogDraftCard',
  component: DvCatalogDraftCard,
  tags: ['autodocs'],
  args: { ...createArgs, status: 'draft' },
  argTypes: {
    mode: { control: 'inline-radio', options: ['create', 'enrich', 'field'], description: '`create` reads as a shopper meets the product; `enrich` and `field` show what it says now above what it would say.' },
    field: { control: 'inline-radio', options: ['description', 'seo', 'categories'], description: 'Field mode only.' },
    draft: { control: 'object', description: '`CatalogDraft` — the drafted values.' },
    current: { control: 'object', description: 'Current values for the same keys: the Now side.' },
    keys: { control: 'object', description: 'Drafted keys, in form order.' },
    status: { control: 'select', options: ['draft', 'applied', 'discarded', 'superseded', 'inactive'], description: 'Lives in the thread, not the card, so it survives remounts. Anything but `draft` collapses to what became of it, with Show draft. Never dimmed.' },
    appliedKeys: { control: 'object', description: 'The subset the merchant applied (enrich).' },
    gaps: { control: 'object', description: 'Fields left blank on purpose (create): “No price yet”, “Brand None yet”.' },
    notes: { control: 'object', description: 'Assumptions to check, one short sentence each, such as a new category name.' },
    commitLabel: { control: 'text', description: '“Save as Draft or Publish” on the create stepper, “Save” on the edit page.' },
    busy: { control: 'boolean', description: 'Apply in flight: the drawer may be going to the form.' },
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
A Catalog Co-Pilot result in the Da Vinci thread (PRD: Da Vinci Catalog Management). Emits \`apply\` with the
selected field keys and \`discard\`. Apply only fills the form: the line beside and under the buttons says what it
costs (10 credits) and that nothing is saved until the merchant's own Save or Publish. Composes \`DvAnswerCard\`.

## Modes
- **create**: name, subtitle, price, sizes and colors, then the description. Category, collection, tag, brand and
  SKU are one quiet group. A price or brand the merchant did not give is said to be missing, never filled in. The
  search listing repeats the name and the description, so it waits behind a line that opens. A color gets a dot only
  when its name is one we know.
- **enrich / field**: **Now** above **New**, side by side where the card is wide enough. A field that is empty today
  shows only the suggestion, and one line on top says what the whole list would replace. A checkbox per row when
  there is more than one. SEO rows show their length. Categories are only ever added to, so that row reads **Adds**.

## Rules
- The buttons are sticky inside the drawer's scroll body, so Apply stays in reach. The host publishes its bottom
  padding as \`--dv-sticky-bottom\` so they meet the edge.
- A draft out of play (applied, replaced, discarded, inactive) collapses to what became of it and expands at full
  contrast. It is never dimmed.
`,
      },
    },
  },
} satisfies Meta<typeof DvCatalogDraftCard>

export default meta
type Story = StoryObj<typeof meta>

/** The footer sticks to its nearest scroll container: the drawer's body in the app, the story page here. On a
 *  gallery taller than the window that pins every footer below the fold over the top of its card, so the grids get
 *  a scroll container of their own height and each footer sits under its card. */
const ownScrollContainer = () => ({ template: '<div class="overflow-auto"><story /></div>' })

/** The PRD's flagship prompt: “Create a men’s trail running shoe, Trail Runner Pro, with sizes and SEO.” */
export const Default: Story = {
  decorators: [constrain('narrow')],
}

export const Variants: Story = {
  decorators: [ownScrollContainer, constrain('narrow')],
  render: grid({ DvCatalogDraftCard }, [
    { label: 'Create — no price stated', args: createArgs },
    { label: 'Create — price and colours stated', args: { mode: 'create', draft: mug.draft, keys: mug.keys } },
    { label: 'Enrich — pick a subset', args: enrichArgs },
    { label: 'Enrich: now and new', args: { mode: 'enrich', draft: rewrite.draft, current: rewrite.current, keys: rewrite.keys, commitLabel: 'Save' } },
    { label: 'Field — description', args: { mode: 'field', field: 'description', draft: description.draft, current: description.current, keys: description.keys, commitLabel: 'Save' } },
    { label: 'Field — SEO', args: { mode: 'field', field: 'seo', draft: seo.draft, current: seo.current, keys: seo.keys, commitLabel: 'Save' } },
    { label: 'Field — categories (adds, one new)', args: { mode: 'field', field: 'categories', draft: categories.draft, current: categories.current, keys: categories.keys, notes: categories.notes, commitLabel: 'Save' } },
  ], { columns: 'repeat(auto-fit, minmax(320px, 1fr))' }),
}

/** Wide enough (the wide drawer, the full page), what it says now and what it would say stand side by side. */
export const SideBySide: Story = {
  decorators: [constrain('wide')],
  args: { mode: 'enrich', draft: rewrite.draft, current: rewrite.current, keys: rewrite.keys, commitLabel: 'Save' },
}

export const States: Story = {
  decorators: [ownScrollContainer, constrain('narrow')],
  render: grid({ DvCatalogDraftCard }, [
    { label: 'Draft', args: { ...enrichArgs, status: 'draft' } },
    { label: 'Applying', args: { ...enrichArgs, status: 'draft', busy: true } },
    { label: 'Applied — subset (collapsed)', args: { ...enrichArgs, status: 'applied', appliedKeys: enrich.keys.slice(0, 2) } },
    { label: 'Applied — create (collapsed)', args: { ...createArgs, status: 'applied' } },
    { label: 'Discarded (collapsed)', args: { ...createArgs, status: 'discarded' } },
    { label: 'Replaced by a newer draft (collapsed)', args: { ...createArgs, status: 'superseded' } },
    { label: 'Inactive (collapsed)', args: { ...enrichArgs, status: 'inactive' } },
  ], { columns: 'repeat(auto-fit, minmax(320px, 1fr))' }),
}
