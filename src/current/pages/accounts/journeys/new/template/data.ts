// The Journey Templates wizard's second step, per template (September record,
// docs/rebuild/new-journey/AUDIT.md §2: "Layout and hierarchy", "Step 2 per template" and "Data, labels,
// validation copy"). Labels, rules and prerequisite lines are the record's, verbatim. The paragraphs
// (setup, trigger, filter, emails, Do Not Mail) are the record's place for them filled with the
// September rebuild's copy of live's text as it was crawled (see the spec's Deviations).
// The pickers offer the replica's own sample rows; Finish keeps the choices for this visit.
import { productRows } from '../../../../commerce/products/data'
import { contentRows } from '../../../contents/data'
import { listRows } from '../../../lists/data'
import { segmentRows } from '../../../segments/data'
import { journeyRows } from '../../data'

// ── Pickers ─────────────────────────────────────────────────────────────────

export const LISTS: string[] = listRows.map((list) => list.name)
export const SEGMENTS: string[] = segmentRows.map((segment) => segment.name)
export const CONTENTS: string[] = [...new Set(contentRows.map((content) => content.name))]
export const PRODUCTS: string[] = productRows.map((product) => product.name)
export const CATEGORIES: string[] = [...new Set(productRows.map((product) => product.category))]
/** The web stores: the shops the account's sample journeys were made for. */
export const STORES: string[] = journeyRows.flatMap((journey) => journey.name.split('shop: ')[1] ?? [])
/** Live's product sources, less one that only names a test source of the captured account. */
export const SOURCES: string[] = ['Default', 'Keap', 'Amazon', 'Woocommerce', 'Magento', 'Retail Express', 'Shopify', 'Unified', 'Google Analytics']
/** The account has no brands (Brand Management is empty). */
export const BRANDS: string[] = []
export const DNM_BRANDS: string[] = ['All Brands']

// ── Fixed copy ──────────────────────────────────────────────────────────────

export type Prerequisite = 'list' | 'content' | 'store' | 'segment' | 'product'

export const PREREQUISITES: Record<Prerequisite, { text: string; tip?: string }> = {
  list: { text: 'You have email contact lists to trigger the Journey.' },
  content: { text: 'You have email content to use within the Journey.' },
  store: { text: 'You have connected your store to trigger the Journey.', tip: 'If you have already connected your store, make sure it is Active' },
  segment: { text: 'You have a Segment to trigger this Journey.' },
  product: { text: 'You have connected Product & Revenue details.' },
}

export const FROM_NAME_HINT = 'This is the "From Name" that will appear by default in each of the emails of this Journey. You can change this information within each "Send Email" action widget of the Journey Builder.'
export const FROM_EMAIL_HINT = 'This is the "From Address" that will appear by default in each of the emails of this Journey. The domain of this email address is your account\'s default sending domain. You can change this information within each "Send Email" action widget of the Journey Builder.'
export const ORDER_STATUS_TIP = 'Selecting order status will add another filter to the products, that will filter contacts with respect to Status entered.You can enable disable the filter by using a checkbox.'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const required = (message: string) => (value: string | null) => !!value?.trim() || message
const chosen = (message: string) => (value: string[]) => value.length > 0 || message

// The record gives no message for Select Product, Store, Segment or Brand: those fields only turn invalid.
export const RULES = {
  fromName: [required('From Name is required.')],
  fromEmail: [required('From Email Address is required.'), (value: string) => EMAIL.test(value) || 'Invalid From Email Address.'],
  list: [chosen('Contact List is required.')],
  products: [(value: string[]) => value.length > 0],
  content: [required('Email Content is required.')],
  pick: [(value: string | null) => !!value],
  source: [required('Source is required.')],
  orderStatus: [required('Order status is required.')],
}
export const CONTENT_MESSAGE = 'Email Content is required.'

// ── Per template ────────────────────────────────────────────────────────────

export type TriggerKind = 'list' | 'store' | 'product' | 'segment'

export interface TemplateEmail {
  title: string
  description: string
  /** Lapsed Buyer's fourth email links to the product recommendation feeds. */
  feedLink?: boolean
}

export interface TemplateSetup {
  description: string
  prerequisites: Prerequisite[]
  trigger: { title: string; description: string; kind: TriggerKind }
  /** Lapsed Buyer: the segment every Yes/No gate checks. */
  filter?: string
  emails: TemplateEmail[]
  /** Email Re-Engagement: where inactive contacts go at the end. */
  doNotMail?: string
}

const COUNT = ['', 'one', 'two', 'three', 'four', 'five']
export const contentIntro = (emails: number) =>
  `There are ${COUNT[emails]} Emails that are being sent within this Journey. Choose the content for each email and it will be populated in your Journey.`

const SEGMENT_TRIGGER = 'Set Up the Trigger'

export const TEMPLATE_SETUP: Record<string, TemplateSetup> = {
  welcome: {
    description: 'Greet new customers with an email series that provides an introduction to your business. It is the best chance to introduce yourself to an excited new customer and show the benefits of being on your list. The whole purpose of a Welcome Journey is to lay the foundation of trust between your brand and your customers. It is not the time to sell your customers anything! It’s the time to tell your story.',
    prerequisites: ['list', 'content'],
    trigger: { title: 'Set Up Trigger', kind: 'list', description: 'A trigger is an element that starts the entire journey. In this case the trigger is one or more contact lists. As soon as someone is added to a list for the first time, they will be brought into the journey.' },
    emails: [
      { title: 'Email 1: Introduction', description: 'The first email of the Welcome series is where you introduce your contact to your brand, set expectations and what they need to do to continue receiving emails in their inbox. It is not a time to sell them anything.' },
      { title: 'Email 2: Expectations', description: 'The second email is where you want to show your subscribers what to expect by being on this list. Send them some of your best content and show them how you can improve their lives.' },
      { title: 'Email 3: Benefits', description: 'The third email is to show what is special about your company. Why should your subscribers continue to subscribe to you?' },
    ],
  },
  'abandoned-cart': {
    description: 'This Journey targets customers who have abandoned a product or a service from your website in their cart. This series of emails reminds your customer about what they have left behind in their cart and provides them information about why they should complete their purchase. To use this Journey, you need to create content that includes the Abandoned Cart tag associated with the appropriate webstore.',
    prerequisites: ['store', 'content'],
    trigger: { title: 'Set up the Trigger', kind: 'store', description: 'The Abandoned Cart trigger is initiated when a customer leaves items in their cart but does not purchase them. The dropdown lets you choose which web store will trigger this journey.' },
    emails: [
      { title: 'Email 1: Reminder', description: 'In this email, remind the customer of the products they left in their cart. Give them reasons why they should continue their purchase.' },
      { title: 'Email 2: Secondary Reminder', description: 'In this email, remind the customer again about the products they left in their cart. Tell them what they’ll be missing out on if they don’t continue their purchase.' },
    ],
  },
  nurture: {
    description: 'This Journey targets customers who just bought a particular product or service. This series of emails provides the customer information about the product they just purchased, helps build trust with them and allows them to feel more comfortable with your brand.',
    prerequisites: ['product', 'content'],
    trigger: { title: SEGMENT_TRIGGER, kind: 'product', description: 'A trigger is an element that starts the entire journey. In this case the trigger is one or more products that have been purchased by your contact.' },
    emails: [
      { title: 'Email 1: Introduction', description: 'In this email, introduce your customer to the product they just purchased. Thank them for the purchase and provide them more information about the product, such as how to wear or care instructions.' },
      { title: 'Email 2: Question', description: 'In this email ask your user how they are enjoying the product they purchased. Remind them they can always email you if there is a problem — the point is to make them more comfortable with your brand.' },
      { title: 'Email 3: Upsell', description: 'In this email, you can try to upsell your customers by showing them products related to the product that they purchased. Make sure to explain how these products are relevant to your customer.' },
    ],
  },
  advocacy: {
    description: 'Target your repeat customers and help them become advocates of your brand. This is best for service-based industries. Move your relationships with your customers beyond just transactional. These emails are normally sent to people who just bought a product or have bought from you repeatedly. In your emails to them, you can ask them to leave a product review, provide a quote for your website or refer someone else to your website with a coupon code.',
    prerequisites: ['segment', 'content'],
    trigger: { title: SEGMENT_TRIGGER, kind: 'segment', description: 'A trigger is an element that starts the entire journey. In this case the trigger is one segment. The segment you choose depends on your product or service — for example customers that bought in the past 30 days, or customers that bought at least 2 products in the last 90 days.' },
    emails: [
      { title: 'Email 1: Introduction', description: 'In this email, thank your buyers for their loyalty. You do not want to use the first email to ask for a testimonial — rather use this email to reaffirm the benefits of your products or services.' },
      { title: 'Email 2: Testimonial', description: 'In this email, you’ll be asking your customers for their testimonials. Tell your customer why you are asking for their testimonial, where it will be used and how they are to submit their testimonial.' },
      { title: 'Email 3: Incentivize', description: 'In this email you want to remind your customers that you are asking for a testimonial and incentivize them to refer their friends or family.' },
    ],
  },
  're-engagement': {
    description: 'Help maintain your deliverability by sending emails to subscribers that are interested in your company or service. This Journey will help to maintain your list by unsubscribing contacts who are not interacting with your material. This Journey can also be used to re-engage people that are interested but have not sought out your content lately.',
    prerequisites: ['segment', 'content'],
    trigger: { title: SEGMENT_TRIGGER, kind: 'segment', description: 'This trigger targets your contacts who are not responding to your email campaigns. The objective of this type of campaign is to get the non-responsive subscribers off your email list. Doing so helps your sending reputation, which increases your inbox rate. This segment has been pre-built.' },
    emails: [
      { title: 'Email 1: Introduction', description: 'In this email you should re-affirm the benefits of your email program. Explain why your subscribers should stay on your list. However, make sure to include a place where people can unsubscribe from your list. You don’t want to send emails to people who don’t want them — it can affect your deliverability.' },
      { title: 'Email 2: Benefits', description: 'In this email focus on the benefits again. Remind them why they signed up in the beginning. Focus on the experiences they are missing out on. However, make sure to include a place where people can unsubscribe from your list.' },
      { title: 'Email 3: Consequences', description: 'At this point your subscribers have not responded to your prior emails, so a strong emotion is required in your copy. The email should expand on the consequences of losing the benefits of receiving future emails.' },
      { title: 'Email 4: Last chance', description: 'This is the final email before you cleanse total non-responders from your email list. Similar to the third email, you can use strong emotions. It is also your chance to remind the user that after this, they will not be receiving any more emails from you, which means they also lose access to the benefits that you are providing.' },
    ],
    doNotMail: 'This will be the Do Not Mail list where your inactive contacts will be moved at the end of the journey, preventing them from receiving future communications. Doing so helps your sending reputation because now you’re sending your emails to those who want them.',
  },
  'lapsed-buyer': {
    description: 'This Journey connects with subscribers that have purchased something 6 months ago, but have not purchased in 90 days. Use this Journey to encourage lapsed buyers to buy again by providing more details about your products. If a subscriber does purchase something, then thank them and provide them with something special, like a coupon code for their next purchase.',
    prerequisites: ['segment', 'content'],
    trigger: { title: SEGMENT_TRIGGER, kind: 'segment', description: 'A trigger is an element that starts the entire journey. You want to target people who have bought from you in the past but not recently — this segment is pre-made to include people who have bought at least one product more than 6 months ago and have not purchased in the last 90 days.' },
    filter: 'Use this filter to make sure that you’re only sending the emails of this journey to people who have not responded to your earlier emails. It has been pre-built to include contacts who have purchased in the last 7 days.',
    emails: [
      { title: 'Email 1: Introduction', description: 'This email should promote brand awareness rather than be transactional. By re-building this trust with your customers, it will help urge them to purchase again.' },
      { title: 'Email 2: Brand Introduction', description: 'In this email, you want to re-introduce your lapsed buyers to your brand. Humanize your brand with unique stories or shared passions between your brand and your subscribers.' },
      { title: 'Email 3: Story Telling', description: 'In this email, use it as an opportunity to tell another story, similar to the second email of the journey. Stay focused on telling your story, about the integrity of your company and why the lapsed buyer can confidently trust you enough to buy from you again.' },
      { title: 'Email 4: Product Focused', feedLink: true, description: 'In this email, you are going to shift to being more product-focused. If you have targeted this journey to lapsed buyers of a particular product, use this email to show similar or complementary products. If you are using Marketing Cloud’s Product Recommendations feature, then you can have the option to show Best Selling, Trending or New Arrival products.' },
      { title: 'Email 5: Thank You', description: 'In this email, thank your subscriber for purchasing from you and add a coupon code or a different type of discount for future purchases as another reason to purchase again.' },
    ],
  },
}
