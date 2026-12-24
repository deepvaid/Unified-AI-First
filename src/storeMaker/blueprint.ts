// A brief as a whole store: the theme in the brand's colours and lettering, the products, the
// pages, menus and checkout. The result has the shape every demo store's blueprint has, so the
// storefront, the admin, Apply and Restore need to know nothing about where it came from.
//
// It says nothing the merchant did not: no reviews, no delivery promise beyond what the checkout
// does, no claim about how things are made. Pure.

import type { Product, ProductVariant } from '../stores/useCommerce.ts'
import type { StorefrontChrome } from '../stores/useStorefront.ts'
import type { StoreMenu } from '../stores/useStoreNavigation.ts'
import type { ContentEntry } from '../stores/useStoreContent.ts'
import type { SalesChannel } from '../stores/useSalesChannels.ts'
import { brandInk, contrastRatio } from '../utils/brandContrast.ts'
import { checkoutProfile } from '../storefront/checkoutProfile.ts'
import { toHandle } from '../storefront/handles.ts'
import { createBlock, createSection } from '../storefront/themeSections.ts'
import type { TemplateType, ThemeSection, ThemeStyles } from '../storefront/themeSections.ts'
import type { DemoStoreBlueprint, InstallContext, StoreSnapshot } from '../storefront/demoStores/types.ts'
import type { Brand } from './brand.ts'
import { describePlainly, listed, singular, withArticle, type CatalogItem } from './catalog.ts'
import type { MadeStore } from './madeStores.ts'
import { pictureOf } from './pictures.ts'
import { heroArt, mix } from './productArt.ts'

/** The id block made stores share (src/storefront/demoStores/install.ts): each has a store slot of its own, so no two meet. */
const MADE_SLOT = 9
const LOCATION = 'Oxford Warehouse'

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const html = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// ── The look ─────────────────────────────────────────────────────────────────

const CORNERS = { sharp: { control: 2, card: 4 }, soft: { control: 10, card: 14 }, round: { control: 18, card: 24 } } as const

/** A brand as the theme styles the storefront and the builder read. Text and field edges are held to their ratios. */
export function brandStyles(brand: Brand): ThemeStyles {
  const { main, pop, soft, paper, ink } = brand.palette
  const quiet = mix(ink, paper, 0.68)
  const muted = [paper, soft].reduce((color, ground) => ((contrastRatio(color, ground) ?? 0) >= 4.5 ? color : brandInk(color, ground)), quiet)
  return {
    brandColor: main,
    // The accent is words and marks on the page: the brand's own colour, as deep as that needs.
    accentColor: brandInk(brandInk(main, paper), soft),
    background: paper,
    textColor: ink,
    headingFont: brand.headingFont,
    bodyFont: brand.bodyFont,
    cornerRadius: CORNERS[brand.corner].control,
    buttonStyle: brand.corner === 'round' ? 'pill' : 'solid',
    // A sale price is written in it, on a white card.
    saleBadgeColor: brandInk(brandInk(pop, '#ffffff'), paper),
    customBadgeColor: pop,
    soldOutBadgeColor: ink,
    drawing: 'sections',
    buttonColor: main,
    surfaceColor: soft,
    tintColor: soft,
    mutedColor: muted,
    dividerColor: mix(ink, paper, 0.14),
    controlBorderColor: brandInk(mix(ink, paper, 0.45), paper, 3),
    headingCase: 'As typed',
    cardColor: '#ffffff',
    cardRadius: CORNERS[brand.corner].card,
    tileRadius: CORNERS[brand.corner].card,
    heroTitleSize: 72,
    sectionTitleSize: 36,
  }
}

// ── Products ─────────────────────────────────────────────────────────────────

/** A product's pictures: all its photos, or the one it is shown by without any. */
function picturesOf(made: MadeStore, item: CatalogItem): string[] {
  const photos = item.photoIds.map((id) => made.photos.find((photo) => photo.id === id)?.url).filter((url): url is string => !!url)
  return photos.length ? photos : [pictureOf(item, made.catalog, made.photos, made.brand.palette).url]
}

/** One count shared over a product's choices, the first ones taking what is left over: 40 over three is 14, 13 and 13. */
export function shareStock(stock: number, choices: number): number[] {
  return Array.from({ length: choices }, (_, index) => Math.floor(stock / choices) + (index < stock % choices ? 1 : 0))
}

const skuOf = (name: string, n: number) => `${toHandle(name).split('-').map((word) => word.slice(0, 3)).join('').slice(0, 8).toUpperCase() || 'ITEM'}-${String(n).padStart(2, '0')}`

export function madeProducts(made: MadeStore, ctx: InstallContext): Omit<Product, 'status'>[] {
  const priced = made.catalog.filter((item) => item.price !== null)
  const numberOf = (id: string) => priced.findIndex((item) => item.id === id) + 1
  return priced.map((item) => {
    const n = numberOf(item.id)
    const id = ctx.ids.product(n)
    const price = item.price!.toFixed(2)
    const sku = skuOf(item.name, n)
    const parts = (item.parts ?? []).map((part) => priced.find((each) => each.id === part)).filter((part): part is CatalogItem => !!part)
    const apart = parts.reduce((sum, part) => sum + part.price!, 0)
    const compareAtPrice = parts.length && apart > item.price! ? apart.toFixed(2) : ''
    const values = item.option?.values ?? []
    const pictures = picturesOf(made, item)
    const counts = item.stock === null ? [] : shareStock(item.stock, Math.max(1, values.length))
    const variant = (index: number, title: string, optionValues?: string[]): ProductVariant => ({
      id: ctx.ids.variant(id, index + 1),
      title,
      ...(optionValues && { optionValues }),
      sku: values.length ? `${sku}-${index + 1}` : sku,
      manageInventory: item.stock !== null,
      allowBackorder: false,
      costPrice: '',
      price,
      ...(compareAtPrice && { compareAtPrice }),
      stock: item.stock === null ? {} : { [LOCATION]: counts[index]! },
    })
    // A set leaves the shelf as its parts, so it is counted by them. One with an uncounted part is not counted either.
    const counted = parts.length > 0 && parts.every((part) => part.stock !== null)
    const inventory = counted ? Math.min(...parts.map((part) => part.stock!)) : item.stock ?? 0
    const description = item.description || (item.parts ? '' : describePlainly(item, made.brand.name))
    const handle = toHandle(item.name)
    const variants = counted ? [] : values.length ? values.map((value, index) => variant(index, value, [value])) : [variant(0, 'Default')]
    return {
      id,
      name: item.name,
      sku,
      price,
      compareAtPrice,
      inventory,
      category: capital(made.product) || 'Products',
      vendor: made.brand.name,
      images: pictures.length,
      variants: Math.max(1, variants.length),
      type: counted ? 'kit' : 'product',
      publishStatus: 'Published',
      collections: parts.length ? ['Sets'] : [],
      salesChannelNames: [ctx.channelName],
      productType: parts.length ? 'Bundle' : 'Physical',
      channelIds: [ctx.channelId],
      imageUrls: pictures,
      ...(counted && {
        components: parts.map((part) => ({
          productId: ctx.ids.product(numberOf(part.id)),
          name: part.option ? `${part.name}, ${part.option.values[0]}` : part.name,
          sku: part.option ? `${skuOf(part.name, numberOf(part.id))}-1` : skuOf(part.name, numberOf(part.id)),
          qty: 1,
          price: part.price!.toFixed(2),
          inStock: part.stock!,
        })),
      }),
      detail: {
        subtitle: '',
        url: handle,
        description,
        hasVariants: values.length > 0 && !counted,
        options: item.option && !counted ? [{ name: item.option.name, values: [...values] }] : [],
        variantsList: variants,
        taxCategory: 'Standard General Merchandise',
        material: '',
        brand: made.brand.name,
        tag: '',
        collection: parts.length ? 'Sets' : '',
        categories: [],
        width: '', length: '', height: '', weight: '', midCode: '', hsCode: '', countryOfOrigin: '',
        discountable: true,
        salesChannels: [ctx.channelName],
        seo: { title: `${item.name} | ${made.brand.name}`, metaDescription: description, urlHandle: handle, ogTitle: item.name, ogDescription: description },
      },
    }
  })
}

// ── Words ────────────────────────────────────────────────────────────────────

/** "coffee drinkers", as it reads inside a sentence. */
const buyersOf = (made: MadeStore): string => small(made.brand.audience).replace(/[.]+$/, '')

/** "Handmade mugs, bowls and vases, for coffee drinkers." The line under the headline; without the goods when the headline has named them. */
export function shopLine(made: MadeStore): string {
  const { tagline } = made.brand
  const buyers = buyersOf(made)
  const said = made.product.toLowerCase().split(/\W+/).filter((word) => word.length > 3).some((word) => tagline.toLowerCase().includes(singular(word)))
  return said || !made.product ? `For ${buyers}.` : `${capital(made.product)}, for ${buyers}.`
}

function chromeOf(made: MadeStore): StorefrontChrome {
  const { name, tagline } = made.brand
  const links = {
    all: { label: 'Shop all', href: '/collections/all' },
    about: { label: 'About', href: '/page/about' },
    terms: { label: 'Terms', href: '/policies/terms-of-service' },
    privacy: { label: 'Privacy', href: '/policies/privacy-policy' },
    account: { label: 'Your account', href: '/account' },
  }
  const sets = made.catalog.some((item) => item.parts && item.price !== null) ? [{ label: 'Sets', href: '/collections/sets' }] : []
  return {
    wordmark: name,
    wordmarkIcon: null,
    announcementAboveHeader: true,
    headerTools: ['account'],
    accountHref: '/account',
    social: [],
    searchPlaceholder: `Search ${name}`,
    nav: [links.all, ...sets, links.about],
    mobileNav: [links.all, ...sets, links.about, links.account],
    footerColumns: [
      { heading: { label: 'Shop', href: '/collections/all' }, items: [links.all, ...sets] },
      { heading: { label: name, href: '/page/about' }, items: [links.about, links.account] },
    ],
    tagline,
    newsletter: {
      heading: `News from ${name}`,
      placeholder: 'Email address',
      consent: [`By signing up you agree to get emails from ${name}. See our `, { label: 'privacy page', href: '/policies/privacy-policy' }, '.'],
      button: 'Sign up',
      busy: 'Signing up...',
      success: `Thanks. You’ll hear from ${name}.`,
    },
    newsletterColumn: true,
    bottomLinks: [links.terms, links.privacy],
    copyright: `© ${made.madeAt.slice(0, 4)} ${name}`,
  }
}

const MENU_DATE = 'Just now'

function menusOf(chrome: StorefrontChrome, ctx: InstallContext): StoreMenu[] {
  const menu = (name: string, key: string, links: { label: string; href: string }[]): StoreMenu => ({
    id: `menu-${ctx.prefix}-${key}`, channelId: ctx.channelId, name, handle: `${key}-menu`, status: 'Active', updatedAt: MENU_DATE,
    items: links.map((link, i) => ({ id: `mi-${ctx.prefix}-${key}-${i + 1}`, title: link.label, linkType: 'url' as const, target: link.href })),
  })
  return [menu('Main menu', 'main', chrome.nav), menu('Footer menu', 'footer', chrome.footerColumns.flatMap((column) => column.items))]
}

/** The pages Da Vinci writes: an About page from what the merchant said, and two short policies for them to read before opening. */
export const MADE_PAGES = ['About', 'Terms', 'Privacy'] as const

function pagesOf(made: MadeStore, ctx: InstallContext): ContentEntry[] {
  const name = html(made.brand.name)
  const goods = html(made.product || 'our products')
  const wares = made.catalog.filter((item) => item.price !== null && !item.parts)
  const page = (kind: ContentEntry['kind'], handle: string, title: string, body: string, seoDescription: string): ContentEntry => ({
    id: `${ctx.prefix}-${kind}-${handle}`, channelId: ctx.channelId, kind, title, handle, body, status: 'Active', template: 'Default',
    seoTitle: `${title} | ${made.brand.name}`, seoDescription, imageName: '', publishedAt: '', updatedAt: MENU_DATE,
  })
  return [
    page('page', 'about', `About ${made.brand.name}`,
      `<p>${name} sells ${goods}, for ${html(buyersOf(made))}.</p><h3>What you’ll find here</h3><ul>${wares.map((item) => (item.description.toLowerCase().startsWith(item.name.toLowerCase()) ? `<li>${html(item.description)}</li>` : `<li><strong>${html(item.name)}.</strong> ${html(item.description)}</li>`)).join('')}</ul><p><a href="/collections/all">See everything we sell</a>.</p>`,
      `${made.brand.name} sells ${made.product || 'its products'}.`),
    page('policy', 'terms-of-service', 'Terms',
      `<p>These terms apply when you order from ${name} on this site.</p><h3>Orders and prices</h3><p>An order is confirmed when you get our confirmation email. You pay the price shown at checkout.</p><h3>Delivery</h3><p>The checkout shows what delivery costs and how long it takes before you pay.</p><h3>Something wrong with your order?</h3><p>Tell us, with your order number, and we will put it right. Your rights as a shopper where you live always apply.</p>`,
      `The terms for ordering from ${made.brand.name}.`),
    page('policy', 'privacy-policy', 'Privacy',
      `<p>${name} keeps what it needs to send your order and answer you: your name, address, email and what you bought.</p><h3>Payment</h3><p>Your card details go to the payment provider. We never see them.</p><h3>Email</h3><p>We send news only if you sign up for it, and every email has a link to stop.</p><h3>Your data</h3><p>You can ask to see, correct or delete what we keep about you.</p>`,
      `What ${made.brand.name} keeps about its shoppers.`),
  ]
}

// ── Pages of the theme ───────────────────────────────────────────────────────

function templatesOf(made: MadeStore, ctx: InstallContext): Record<TemplateType, ThemeSection[]> {
  const { brand } = made
  const id = (name: string): string => `${ctx.prefix}-${name}`
  const header = (template: TemplateType) => createSection('header', { menuStyle: 'Inline', sticky: true, colorScheme: 'Light' }, id(`${template}-header`))
  const footer = (template: TemplateType) => createSection('footer', { showSocial: false, columns: 3, colorScheme: 'Dark' }, id(`${template}-footer`))
  const row = (key: string, settings: Record<string, string | boolean>) => createBlock('collapsible-row', { text: '', open: false, ...settings }, id(`row-${key}`))
  const priced = made.catalog.filter((item) => item.price !== null)
  const set = priced.find((item) => item.parts)
  const phrases = [...priced.filter((item) => !item.parts).map((item) => item.name), brand.name]
  return {
    home: [
      createSection('announcement-bar', { text: brand.says, link: '' }, id('home-announcement')),
      header('home'),
      {
        ...createSection('image-banner', { headline: brand.tagline.replace(/[.]$/, ''), subheadline: shopLine(made), height: 'Large', contentPosition: 'Beside', image: made.hero ?? heroOf(made) }, id('home-hero')),
        blocks: [
          createBlock('button', { label: 'Shop all', link: '/collections/all' }, id('hero-shop')),
          createBlock('button', { label: `About ${brand.name}`, link: '/page/about' }, id('hero-about')),
        ],
      },
      // Names running across the page suit a loud brand; a quiet one does without.
      ...(phrases.length > 2 && /\b(bold|bright|playful|loud|bubbly|energetic|fun|warm|cheerful|lively)\b/i.test(brand.feel) ? [{
        ...createSection('marquee', { style: 'Solid' }, id('home-marquee')),
        blocks: phrases.map((phrase, index) => createBlock('marquee-item', { text: phrase }, id(`marquee-${index}`))),
      }] : []),
      createSection('featured-products', { title: `Shop ${brand.name}`, collection: 'all', productCount: Math.min(8, Math.max(2, priced.length)), layout: 'Grid' }, id('home-products')),
      ...(set ? [createSection('image-with-text', {
        heading: set.name, body: set.description || `${capital(listed((set.parts ?? []).map((part) => withArticle(made.catalog.find((item) => item.id === part)?.name.toLowerCase() ?? ''))))}, together.`,
        buttonLabel: 'See the set', buttonLink: `/products/${toHandle(set.name)}-${ctx.ids.product(priced.indexOf(set) + 1)}`, imageSide: 'Right', image: picturesOf(made, set)[0]!,
      }, id('home-set'))] : []),
      createSection('rich-text', { heading: `About ${brand.name}`, body: `${brand.name} sells ${made.product || 'things worth keeping'}, for ${buyersOf(made)}.`, alignment: 'Center' }, id('home-about')),
      footer('home'),
    ],
    product: [
      header('product'),
      {
        ...createSection('product-detail', { galleryLayout: 'Thumbnails', imageRatio: 'Square', sizeGuide: false, fitment: false, showReviews: false, quantity: true, stockLine: false }, id('product-detail')),
        blocks: [row('description', { title: 'Description', source: 'description', open: true })],
      },
      createSection('featured-products', { title: 'More to see' }, id('product-related')),
      footer('product'),
    ],
    collection: [
      header('collection'),
      createSection('collection-grid', { title: '', columns: priced.length === 4 || priced.length > 6 ? 4 : 3, filters: false, sort: priced.length > 3, quickAdd: true, cardStyle: 'Boxed' }, id('collection-grid')),
      footer('collection'),
    ],
    cart: [header('cart'), createSection('cart-summary', { showNotes: true, upsells: false }, id('cart-summary')), footer('cart')],
  }
}

/** The picture beside the headline: the first product's own photo, or the products drawn together. */
function heroOf(made: MadeStore): string {
  const items = made.catalog.filter((item) => item.price !== null && !item.parts)
  const photo = items.map((item) => made.photos.find((each) => each.id === item.photoIds[0])?.url).find((url) => !!url)
  return photo ?? heroArt({ palette: made.brand.palette, shapes: items.map((item) => item.art) })
}

// ── The blueprint ────────────────────────────────────────────────────────────

export function buildMade(made: MadeStore, ctx: InstallContext): StoreSnapshot {
  const chrome = chromeOf(made)
  const sets = made.catalog.filter((item) => item.parts && item.price !== null)
  return {
    theme: {
      id: `theme-${ctx.prefix}`, name: made.brand.name, version: '1.0', publishedAt: made.madeAt,
      styles: brandStyles(made.brand), templates: templatesOf(made, ctx),
    },
    market: { currency: made.currency },
    products: madeProducts(made, ctx),
    collections: sets.length ? [{ id: ctx.ids.collection(1), title: 'Sets', productCount: sets.length, updatedAt: made.madeAt }] : [],
    chrome,
    menus: menusOf(chrome, ctx),
    content: pagesOf(made, ctx),
    blogSeo: { title: `${made.brand.name} news`, metaDescription: `News from ${made.brand.name}.` },
    campaigns: [],
    merchandising: { synonyms: [], redirects: [], searchPins: [], engines: [] },
    // No assistant answers shoppers until the merchant sets one up: none of the ones there are knows this shop.
    chatbot: { config: { storeName: made.brand.name, brandName: made.brand.name, primaryColor: made.brand.palette.main }, assistantProfile: 'home', off: true },
    plans: [],
    sizeCharts: [],
    checkout: { ...checkoutProfile(made.currency), pickup: false, expressDelivery: false },
  }
}

/** Never a real channel: a made store has no showcase of its own, so nothing is ever "at home" there. */
const NO_HOME: SalesChannel = {
  id: '(made by Da Vinci)', accountId: '', name: '', type: 'web_store', provider: 'maropost_store_builder', status: 'draft', health: 'incomplete',
  connectedClouds: [], createdAt: '', updatedAt: '', lastActivityAt: '',
}

export function madeBlueprint(made: MadeStore): DemoStoreBlueprint {
  return {
    id: made.id,
    slot: MADE_SLOT,
    seedVersion: made.version,
    homeChannel: NO_HOME,
    admin: { revenue: '$0', themeName: made.brand.name, business: [], timezone: 'America/New_York' },
    photoDir: '',
    capabilities: { subscriptions: false, variantPicker: made.catalog.some((item) => item.option), sizeGuide: false, vehicleFitment: false },
    card: { name: made.brand.name, version: '1.0', kind: 'Made with Da Vinci', description: made.brand.tagline, thumbnail: '' },
    industry: 'home',
    build: (ctx) => buildMade(made, ctx),
  }
}
