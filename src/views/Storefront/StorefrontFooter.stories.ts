import type { Meta, StoryObj } from '@storybook/vue3'
import { isolateStorage } from '@/stories/decorators'
import StorefrontFooter from './StorefrontFooter.vue'
import { withStorefront } from './sections/storyContext'

const meta = {
  title: 'Product/Storefront/StorefrontFooter',
  component: StorefrontFooter,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
### Overview
The storefront's footer, shown here in Northfold's theme. Hidden on the checkout. Two drawings:

- **Classic** — every theme but the sections drawing's (Daybloom, Atlas, Neelam's Aurora): the markup
  the storefront has always drawn.
- **Sections** (\`styles.drawing: 'sections'\`: Vitaheal, Northfold, Torqline, Lumos, Aurora) — the theme's **footer
  section** caps the link \`columns\`, shows the social links or not (\`showSocial\`), and paints
  **Light** or **Dark** (\`colorScheme\`). The wordmark leads with the store's newsletter sign-up under
  it; the ways to pay and the copyright close it. On the home page the newsletter stays out of the
  footer when the page has a newsletter section of its own, so a page never asks twice.

The store's chrome can add (Lumos): a \`tagline\` under the wordmark; \`newsletterColumn\`, the
newsletter as the footer's last column ("Newsletter", with the store's own line under it); and
\`bottomLinks\`, the legal links beside the copyright (a "Legal" navigation).

### Menus and newsletter (Aurora)
The footer section's \`layout: 'Menus and newsletter'\` is UAT Aurora's footer, shown on Aurora Outdoor
(demo). Under a hairline the width of the content: the link columns on the left half, each under a
small head in capitals (13px bold, spaced 2px) with 16px links; the newsletter on the right half, its
title in the heading face, the email field and the button side by side across the half and the
consent box under them. The copyright alone in a bar under a second hairline. No wordmark, social
links or ways to pay.

A tablet stacks the newsletter under the columns. On a phone (600px and narrower) each column folds
behind its head: the head is a button the width of the footer, with a "+" (a "−" while open), that
says whether it is open (\`aria-expanded\`) and which list it opens; the copyright is centred.

### Trade links
A store that takes business accounts (Vitaheal: the **Classic** story) adds **Business accounts**, the
application page, beside the copyright in every drawing, and **Quick order** for an approved trade
buyer who is signed in. They come from the store's trade settings, not its chrome, so every other
store's footer is as it was.

### Newsletter
The button is never disabled: an empty or mistyped email, or the consent box left unticked, is said
under the field it belongs to, and focus goes there. Once signed up, the form gives way to the
store's thank-you line, which takes focus so a screen reader reads it. Nothing is sent anywhere.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [withStorefront(), isolateStorage],
} satisfies Meta<typeof StorefrontFooter>

export default meta
type Story = StoryObj<typeof meta>

/** Northfold's footer: the wordmark and newsletter, three link columns, the ways to pay. */
export const Default: Story = {}

/** The brand colour, with its own ink; two link columns. */
export const DarkTwoColumns: Story = {
  decorators: [withStorefront({ footer: { colorScheme: 'Dark', columns: 2 } })],
}

/** Lumos's chrome on Northfold's theme: a tagline, the newsletter as its own column, legal links beside the copyright. */
export const TaglineNewsletterColumnLegalLinks: Story = {
  decorators: [withStorefront({
    chrome: {
      tagline: 'Clothes made to be worn for years',
      newsletterColumn: true,
      bottomLinks: [
        { label: 'Privacy policy', href: '/policies/privacy-policy' },
        { label: 'Terms of service', href: '/policies/terms-of-service' },
        { label: 'Accessibility', href: '/page/accessibility' },
      ],
    },
  })],
}

/** Aurora Outdoor (demo): its theme's footer is Menus and newsletter. */
const aurora = withStorefront({ channelId: 'aurora-demo' })

/** Aurora's footer: three link columns beside "Stay in touch", the copyright under both. */
export const MenusAndNewsletter: Story = {
  decorators: [aurora],
}

/** Aurora's footer on a phone: each column folds behind its head; the first one is open here. */
export const MenusAndNewsletterOnAPhone: Story = {
  decorators: [aurora],
  globals: { viewport: { value: 'mobile375', isRotated: false } },
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLButtonElement>('.sff__menu-toggle')?.click()
  },
}

/** Sign up with nothing filled in: each missing answer is said under its field, and focus goes to the first. */
export const NewsletterErrors: Story = {
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    canvasElement.querySelector<HTMLButtonElement>('.sfn button[type="submit"]')?.click()
  },
}

/** Vitaheal's footer on the sections drawing: its tagline, three link columns, the newsletter as its own column, legal links beside the copyright. */
export const Vitaheal: Story = {
  decorators: [withStorefront({ channelId: 'vitaheal-demo' })],
}

/** Daybloom's footer: the classic drawing. */
export const Classic: Story = {
  decorators: [withStorefront({ channelId: 'daybloom-demo' })],
}
