import type { Meta, StoryObj } from '@storybook/vue3'
import AppMark from './AppMark.vue'
import { APPS } from '@/navigation/apps'
import { grid } from '@/stories/storyTemplate'

const meta = {
  title: 'Product/Apps/AppMark',
  component: AppMark,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'A partner app’s tile in the App Directory: a colour of its own (`color.appMark.<id>`) with a glyph or initials standing in for the brand’s artwork, which the prototype doesn’t carry. Decorative: write the app’s name beside it.' } },
  },
  args: { app: APPS[0]!, size: 'md' },
} satisfies Meta<typeof AppMark>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const EveryApp: Story = { render: grid({ AppMark }, APPS.map((app) => ({ label: app.name, args: { app } })), { columns: 'repeat(auto-fit, minmax(120px, 1fr))' }) }
export const Sizes: Story = { render: grid({ AppMark }, (['sm', 'md', 'lg'] as const).map((size) => ({ label: size, args: { size } })), { columns: 'repeat(3, 120px)' }) }
