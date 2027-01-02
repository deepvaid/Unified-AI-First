import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import { appPictures, workPicture } from '@/partners/pictures'
import { constrain } from '@/stories/decorators'
import PartnerPictures from './PartnerPictures.vue'

const app = seedRecord('quillmark', new Date()).apps[0]!
const built = (companyId: string) => seedRecord(companyId, new Date()).profile!.fields.work.map((one) => ({ src: workPicture(one), alt: `Work for ${one.store}`, title: one.store, line: one.what }))

const meta = {
  title: 'Product/Partners/PartnerPictures',
  component: PartnerPictures,
  tags: ['autodocs'],
  args: { pictures: appPictures(app).map((one) => ({ ...one, alt: one.alt ?? app.name })) },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The pictures at the top of an app's page, or the stores an agency built, side by side with what each shows. Every picture
is in view: there is nothing to press and nothing that plays. Up to four share the row; on a phone they stand under each
other. One by itself stands over the words, beside the page's card. How the sample pictures are made: \`docs/design/partner-pages.md\`, Pictures.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerPictures>

export default meta
type Story = StoryObj<typeof meta>

/** An app: at work in a store, and what the merchant sees. */
export const Default: Story = {}

/** The stores an agency built, each with its name. */
export const StoresBuilt: Story = { args: { pictures: built('larkfield') } }

/** One store: on its page it takes the width of the words. */
export const One: Story = { args: { pictures: built('paper-lantern') }, decorators: [constrain('wide')] }
