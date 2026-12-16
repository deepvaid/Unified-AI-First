// Get Started with Maropost's steps, in live order and wording (docs/current-app/specs/onboarding.md):
// each group is an eyebrow over one or more sections, each section a card of steps. 7 of the 16
// are done, the count the sidebar's "Get Started 7/16" pill shows (src/current/nav/currentMenu.ts).

export interface OnboardingStep {
  id: string
  title: string
  done: boolean
  /** The line in the open step; absent where live's was not captured. */
  text?: string
  /** Live shows a "Setup guide" link above the button. */
  guide?: boolean
  /** The step's button. */
  action?: string
}

export interface OnboardingSection {
  id: string
  title: string
  steps: OnboardingStep[]
}

export interface OnboardingGroup {
  id: string
  eyebrow: string
  sections: OnboardingSection[]
}

export const ONBOARDING: OnboardingGroup[] = [
  {
    id: 'email',
    eyebrow: 'Get your email ready',
    sections: [
      {
        id: 'email-domain',
        title: 'Email Domain Setup',
        steps: [
          { id: 'sending-domain', title: 'Set up your sending domain', done: false, text: 'Authenticate a sending domain to enable reliable email delivery.', guide: true, action: 'Set Up Domain' },
          { id: 'link-tracking', title: 'Configure link tracking', done: false, text: 'Enable link tracking so you can measure campaign engagement.', guide: true, action: 'Configure Tracking' },
        ],
      },
    ],
  },
  {
    id: 'store',
    eyebrow: 'Launch your store',
    sections: [
      {
        id: 'product-inventory',
        title: 'Product & Inventory Setup',
        steps: [
          { id: 'location', title: 'Set your location', done: true },
          { id: 'first-product', title: 'Add your first product', done: true },
        ],
      },
      {
        id: 'store-customization',
        title: 'Store Customization',
        steps: [
          { id: 'store-name-logo', title: 'Set your store name and logo', done: false, text: 'Customize your store branding.', action: 'Upload Logo' },
          { id: 'theme', title: 'Choose a theme', done: true },
        ],
      },
      {
        id: 'shipping-tax',
        title: 'Shipping & Tax',
        steps: [
          { id: 'shipping', title: 'Set up shipping options', done: false, text: 'Define shipping zones, rates, and delivery times.', action: 'Configure shipping' },
          { id: 'tax', title: 'Configure tax settings', done: true },
        ],
      },
      {
        id: 'launch-preparation',
        title: 'Launch Preparation',
        steps: [
          { id: 'payment-gateway', title: 'Configure payment gateway', done: true },
          { id: 'store-domain', title: 'Connect your domain', done: false, text: 'Add a custom domain to your store.', action: 'Connect domain' },
        ],
      },
    ],
  },
  {
    id: 'customers',
    eyebrow: 'Connect with your customers',
    sections: [
      {
        id: 'audience',
        title: 'Audience Setup & Management',
        steps: [
          { id: 'list', title: 'Create a list', done: true },
          { id: 'contacts', title: 'Create contacts', done: true },
        ],
      },
      {
        id: 'campaigns',
        title: 'Campaign Creation & Launch',
        steps: [
          { id: 'create-email', title: 'Create an email', done: false, text: 'Design an email using the editor or available templates.', action: 'Create Email' },
          { id: 'first-campaign', title: 'Send your first campaign', done: false, text: 'Send a campaign to start engaging your audience.', action: 'SEND CAMPAIGN' },
        ],
      },
    ],
  },
  {
    id: 'support',
    eyebrow: 'Support your customers',
    sections: [
      {
        id: 'inbox',
        title: 'Set up your Inbox',
        steps: [
          { id: 'set-up-inbox', title: 'Set up your Inbox', done: false, text: 'Set up your Inbox and verify support emails to receive customer enquiries.', guide: true, action: 'Set up inbox' },
          { id: 'ticket', title: 'Create a ticket', done: false, text: 'Create a ticket and assign it to an agent.', action: 'Create ticket' },
        ],
      },
    ],
  },
]
