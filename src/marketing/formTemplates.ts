// The ready-made acquisition forms: what Form selection shows is what the builder starts with.
// Pure, so node:test runs it (tests/marketing/).

import type { DisplayOn, FormType, PopupPosition } from '../stores/useForms'

export interface FormTemplate {
  id: string
  name: string
  description: string
  type: FormType
  position: PopupPosition | null
  headline: string
  text: string
  button: string
  /** When a popup shows; as visitors arrive unless it says otherwise. */
  displayOn?: DisplayOn
  /** The form's own background, as Design sets it. */
  background: string
}

export const FORM_TEMPLATES: readonly FormTemplate[] = [
  { id: 'first-order-discount', name: 'First order discount', description: 'Offer a percentage off in exchange for an email address.', type: 'Popup', position: 'classic-center', headline: '10% off your first order', text: 'Join the list and we’ll send your code right away.', button: 'Send my code', background: '#12324A' },
  { id: 'neutral-modern', name: 'Neutral modern', description: 'A plain popup that suits any storefront.', type: 'Popup', position: 'classic-center', headline: 'Stay in the loop', text: 'New arrivals and the occasional offer. Never more than one email a week.', button: 'Sign up', background: '#2B2A28' },
  { id: 'looking-for-something', name: 'Looking for something?', description: 'Catch visitors who are about to leave without buying.', type: 'Popup', position: 'classic-center', headline: 'Before you go', text: 'Leave your email and we’ll hold your cart, with free delivery until tomorrow.', button: 'Hold my cart', displayOn: 'exit', background: '#3B2453' },
  { id: 'be-the-first-to-know', name: 'Be the first to know', description: 'For restocks and launches.', type: 'Embedded', position: null, headline: 'Be the first to know', text: 'One email the moment it’s back.', button: 'Notify me', background: '#174534' },
  { id: 'join-the-club', name: 'Join the club', description: 'A membership pitch for loyalty and rewards programs.', type: 'Embedded', position: null, headline: 'Join the club', text: 'Members get early access, free returns and a birthday treat.', button: 'Count me in', background: '#5A2A1B' },
  { id: 'welcome-coupon', name: 'Welcome coupon', description: 'Hand new subscribers a code as soon as they sign up.', type: 'Embedded', position: null, headline: 'Here’s $15 to start', text: 'Your coupon appears as soon as you sign up.', button: 'Get my coupon', background: '#16406B' },
]

export const formTemplate = (id: unknown): FormTemplate | undefined => FORM_TEMPLATES.find((template) => template.id === id)
