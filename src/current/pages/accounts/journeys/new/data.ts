// Journey Selection's seven cards, the six templates' dialog text and the journey settings form's
// fixed words, in live's order and wording (docs/current-app/specs/journey-selection.md and the
// September record docs/rebuild/new-journey/AUDIT.md §1–3). The flows the dialogs draw are in flows.ts.
import { SAMPLE_TODAY, isoDate } from '../../../../kit/seed'

// ── Journey Selection ───────────────────────────────────────────────────────

export interface JourneyOption {
  /** The template's key in this folder's data; 'scratch' for the first card. */
  slug: string
  title: string
  icon: string
  isNew: boolean
  description: string
}

export const JOURNEY_OPTIONS: JourneyOption[] = [
  { slug: 'scratch', title: 'Create from scratch', icon: 'pencil', isNew: false, description: 'Build a journey from scratch in the Journey builder' },
  { slug: 'welcome', title: 'Welcome', icon: 'users', isNew: true, description: 'Greet new subscribers with an email series that provides an introduction to your business. Tell your subscribers the story of your business and help them see the value in remaining subscribed.' },
  { slug: 'abandoned-cart', title: 'Abandoned Cart', icon: 'shopping-cart', isNew: true, description: 'Send emails to customers who have left your products in their cart. Convince them to continue their transaction by reminding them of what they were trying to purchase.' },
  { slug: 'nurture', title: 'Nurture', icon: 'lightbulb', isNew: true, description: 'Provide your contacts that are already interested in your products with additional incentives and benefits from continued subscription.' },
  { slug: 'advocacy', title: 'Advocacy', icon: 'refresh-cw', isNew: true, description: 'Send our relevant updates, promotions and discount codes to customers that have purchased products multiple times.' },
  { slug: 're-engagement', title: 'Email Re-Engagement', icon: 'gauge', isNew: true, description: 'Re-engage with customers who have been inactive for over 90 days. Provide them with promotions and updates relevant to your brand to help them get interested again.' },
  { slug: 'lapsed-buyer', title: 'Lapsed Buyer', icon: 'user', isNew: true, description: 'Connect with contacts that have purchased in the past, but have not purchased recently. Encourage them by showing new products or special coupons.' },
]

/** What the "Create from scratch" card and Build with AI hand the scratch form (live's own values). */
export const FROM_SCRATCH = 'create_from_scratch'
export const BUILD_WITH_AI = 'build_with_ai'

/** A template picked on Journey Selection, by the title live keeps; undefined for anything else. */
export const templateNamed = (title: string | null) =>
  JOURNEY_OPTIONS.find((option) => option.slug !== 'scratch' && option.title === title)

// ── Template dialogs ────────────────────────────────────────────────────────

/** A paragraph of a template's dialog: its lines, and the underlined link at its end where live has one. */
export interface DetailParagraph {
  lines: string[]
  link?: { label: string; to: 'help' | 'recommendations' }
}

// Verbatim, live's slips included ("will sent", "helps built", "dependant", "emails Additionally").
export const TEMPLATE_DETAILS: Record<string, DetailParagraph[]> = {
  welcome: [
    { lines: ['This Journey will introduce new subscribers to your brand and will restate the benefits of being a subscriber.', 'You can use this opportunity to tell them what to expect and what to do next.'] },
  ],
  'abandoned-cart': [
    { lines: ['This Journey only works if you have connected your Marketing Cloud account with your website that sends Abandoned Cart triggers to Maropost. If a customer abandons their cart during a shopping session then this Journey will trigger.'] },
    {
      lines: ['After a delay of 30 minutes (or more, or less, this can easily be changed) the customer will receive an email. You can include the Abandoned Cart tag within the email to automatically send the customer their most recent items. To learn more about the Abandoned Cart tag'],
      link: { label: 'please click here', to: 'help' },
    },
    { lines: ['The second email will sent to the customer a day later. In this email you can include the Abandoned Cart tag once again, with a content as to why they should come back and purchase from your store. The multi-email approach can remind your customers about their purchase at a better time.'] },
  ],
  nurture: [
    { lines: ['This Journey targets users who just bought a particular product or service. This series of emails can provide the customer with information about the product they purchased. It helps built trust and allows them to feel comfortable with your brand.'] },
    { lines: ['The emails can have care instructions or complementary products or services.'] },
  ],
  advocacy: [
    { lines: ['This Journey targets repeat buyers with the goal of getting them to give a positive testimonial about products or services. This is especially good for service based industries, such as coaches. This Journey is built to move the relationship between your company and your loyal subscribers beyond transactional. Many choose to send advocacy emails to people who have just purchased or repeat buyers.'] },
    { lines: ['There are no pre-built segments for this Journey because the segment of your subscribers that you want to reach is highly dependant on your product or service. Some examples could be:'] },
    { lines: ['Transactional: Bought in the last 30 days', 'Repeat Buyers: Bought at least 2 products in the last 90 days'] },
    { lines: ['You can ask your customers for multiple advocacy actions such as:', 'Leave a product review', 'Provide a quote for the website', 'Refer someone else with a coupon and get a discount based on the referral'] },
  ],
  're-engagement': [
    { lines: ['This Journey helps to maintain your deliverability by only keeping subscribers that actually want to be there, on your lists. ISP’s keep track of open and click-through rates. If the click rate goes up then your reputation goes up. If people are repeatedly deleting your emails, it will impact your reputation score.'] },
    { lines: ['You want to remove people from your list that are not interested in your content. With this Journey you can get rid of contacts that don’t want to receive your emails Additionally you will also re-engage subscribers that are interested but have not sought out your content on their own.'] },
    { lines: ['This Journey should allow for re-triggering, as subscribers might lapse multiple times in the future. This Journey includes subscribers that have been inactive with your content for at least 90 days.'] },
    { lines: ['Each Yes/No segments checks to see if the subscribers have taken action with your content. If they continue to be inactive they will continue on the Journey and eventually be unsubscribed. If they take action then they will exit the Journey and continue to be subscribed.'] },
  ],
  'lapsed-buyer': [
    { lines: ['This Journey helps to connect with subscribers that have purchased something over 6 months ago but have not purchased in the last 90 days. It encourages lapsed buyers to purchase again. In this Journey, the Yes/No filters check if a subscriber has purchased something. If they do, then the Journey sends them a thank you email, with a coupon code or a similar benefit for their next purchase.'] },
    {
      lines: ['If a subscriber continues not to purchase anything they will experience the entire Journey, which will be a set of emails explaining why they should purchase something, show them the best available products and develop a relationship with the subscriber.'],
      link: { label: 'To create a set of product recommendations to use in an email, please click here.', to: 'recommendations' },
    },
    { lines: ['This Journey should not be re-triggered.'] },
  ],
}

// ── The journey settings form (wizard step 1, Create from scratch, Edit Journey Settings) ──

export interface JourneySettings {
  name: string
  endDate: string | null
  endTime: string | null
  active: boolean
  retrigger: boolean
}

export const blankSettings = (): JourneySettings => ({ name: '', endDate: null, endTime: null, active: false, retrigger: false })

export const NAME_HINT = 'You cannot use emojis in this field.'
export const END_DATE_HINT = 'Optionally set an end date for the Journey to be disabled. All contacts in the Journey will be paused.'
export const ENABLE_TEXT = 'Activate if you want to enable the journey at creation. You must include all the necessary content in the Journey to enable after editing. When you click Save, the Journey is live.'
export const RETRIGGER_TEXT = 'This will allow contacts who have already completed the Journey to re-enter and start the Journey again if they match the trigger criteria. If a contact is already in the Journey, they cannot re-enter until they are finished.'

const EMOJI = /\p{Extended_Pictographic}/u
export const NAME_RULES = [
  (value: string) => !!value.trim() || 'Journey Name is required',
  (value: string) => !EMOJI.test(value) || NAME_HINT,
]

/** "Today" for the date's minimum and the time slots already past: the replica's sample today. */
export const TODAY = isoDate(SAMPLE_TODAY)
const NOW_MINUTES = SAMPLE_TODAY.getHours() * 60 + SAMPLE_TODAY.getMinutes()

/** Live's 96 quarter-hour slots, "12:00 AM" to "11:45 PM". */
export const END_TIMES: string[] = Array.from({ length: 96 }, (_, slot) => {
  const hour = Math.floor(slot / 4)
  const minute = (slot % 4) * 15
  return `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`
})

/** A slot earlier than now is closed when the end date is today. */
export const isPastSlot = (date: string | null, slot: number) => date === TODAY && slot * 15 < NOW_MINUTES
