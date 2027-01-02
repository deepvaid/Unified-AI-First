import type { Meta, StoryObj } from '@storybook/vue3'
import { grid } from '@/stories/storyTemplate'
import { pictureSrc } from '@/partners/appArt'
import PartnerMark from './PartnerMark.vue'

const meta = {
  title: 'Product/Partners/PartnerMark',
  component: PartnerMark,
  tags: ['autodocs'],
  args: { look: { hue: 'blue', icon: 'calendar-clock' } },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The square tile of a partner company or one of its apps: a colour with a glyph or initials, or the logo it
uploaded. Decorative: the name is always written beside it. The colours are the tag pairs
(\`--tag-<hue>-container\` / \`-on-container\`), so it keeps its contrast in both themes; the sizes are
\`component.appMark.*\`.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerMark>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A company and an app have a logo. Without one an app is its glyph and a company its initials; an uploaded one goes before all. */
export const Variants: Story = {
  render: grid({ PartnerMark }, [
    { label: 'Logo', args: { look: { hue: 'violet', initials: 'QL', logo: '/partners/companies/quillmark.svg' } } },
    { label: 'Glyph', args: { look: { hue: 'violet', icon: 'gift' } } },
    { label: 'Initials', args: { look: { hue: 'orange', initials: 'FS' } } },
    { label: 'Uploaded', args: { look: { hue: 'green', initials: 'QL' }, src: pictureSrc('art:chart', 'green') } },
  ]),
}

export const Sizes: Story = {
  render: grid({ PartnerMark }, [
    { label: 'sm', args: { size: 'sm' } },
    { label: 'md', args: { size: 'md' } },
    { label: 'lg', args: { size: 'lg' } },
  ]),
}
