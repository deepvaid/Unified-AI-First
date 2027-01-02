import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { storePicture } from '@/partners/pictures'
import { seedRecord } from '@/partners/seeds'
import PartnerFirst from './PartnerFirst.vue'

const [fitline, chat] = [['quillmark', 'Fitline Sizes'], ['ternbridge', 'Askwell Chat']].map(([company, name]) => seedRecord(company!, new Date()).apps.find((app) => app.name === name)!) as [ReturnType<typeof seedRecord>['apps'][number], ReturnType<typeof seedRecord>['apps'][number]]

const meta = {
  title: 'Product/Partners/PartnerFirst',
  component: PartnerFirst,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  args: {
    why: 'Needs you now',
    title: 'Fitline Sizes needs changes',
    look: fitline.look,
    lines: fitline.requests.map((request) => request.text),
    button: 'Make the changes',
    to: { name: 'PartnerApp', params: { appId: fitline.id } },
    picture: storePicture(fitline),
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The one thing to do first on a page, by itself: why it is first, what it is, what was asked or said word for word, and one
button that opens where it is done. Home of the partner portal and Maropost's Overview start with it. It decides nothing itself.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerFirst>

export default meta
type Story = StoryObj<typeof meta>

/** On the partner's Home, with the app it is about. */
export const Default: Story = {}

/** `compact` on a page of work: lower, and late in colour. */
export const Late: Story = {
  args: { density: 'compact', late: true, why: 'Late, waiting 2 days. Odile Farrow asked', title: 'Should Askwell Chat stay frozen?', look: chat.look, lines: ['The chat showed a shopper somebody else’s orders. One store told us.', 'Stores that have it: 87 stores. It has stopped for them, and they do not pay until it is back.'], button: 'Read and decide', picture: storePicture(chat) },
}

/** Nothing to picture: the button stands at the end of the line. */
export const Words: Story = {
  args: { density: 'compact', why: 'Due today', title: 'Contact Plumtree Paper Co', look: { hue: 'slate', initials: 'P' }, lines: ['Sent by Larkfield Digital. Interested in Commerce Cloud.'], button: 'Open the customer', picture: undefined },
}
