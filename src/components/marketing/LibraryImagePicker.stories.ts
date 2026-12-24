import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import LibraryImagePicker from './LibraryImagePicker.vue'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Marketing/LibraryImagePicker',
  component: LibraryImagePicker,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'Chooses a picture from the account’s image library, for an image block in the email and landing page builders. A picture that is on the block but not in the library leads the list.' } },
  },
  decorators: [constrain('narrow')],
  render: (args) => ({
    components: { LibraryImagePicker },
    setup: () => ({ src: ref(args.modelValue) }),
    template: '<LibraryImagePicker v-model="src" />',
  }),
} satisfies Meta<typeof LibraryImagePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const PictureFromAStore: Story = { args: { modelValue: '/storefront/lumos/hero-living.jpg' } }
