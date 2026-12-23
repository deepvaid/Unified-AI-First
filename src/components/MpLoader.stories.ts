import type { Meta, StoryObj } from '@storybook/vue3'
import MpLoader from './MpLoader.vue'
import { grid } from '@/stories/storyTemplate'

const meta = {
  title: 'Atoms/MpLoader',
  component: MpLoader,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A wait, drawn as Da Vinci's mark, dot for dot: the mist gathers, breathes and turns slowly while a
lit arc with a soft glow travels round it (\`sm\` has fewer, larger dots). Give it a \`value\` and the dots fill round the ring instead. It runs on the
same single animation loop as Da Vinci's mark, and is one still picture when the visitor asks for
reduced motion: the whole ring evenly half lit, or filled to the \`value\`.

### Usage
\`\`\`html
<MpLoader size="lg" label="Loading orders" />
<MpLoader size="lg" label="Importing contacts" :value="42" />
<v-btn :loading="saving">Save<template #loader><MpLoader size="sm" silent /></template></v-btn>
\`\`\`

The label is shown under the ring and announced (\`role="status"\`; without one, a hidden "Loading"
is). It goes with the wait, so the page announces the end: keep one \`role="status"\` there from the start,
change its text ("Loading orders", then "Orders loaded") and set \`silent\` on the loader. A button's loader
is \`silent\` too, since \`v-btn\` says it is busy. With a value the ring is also a \`progressbar\`, named by that label. The ring stops being drawn
while it is out of sight. The dust takes the text colour around it and the arc the accent. In a button both take
the button's own ink; on another filled surface set \`--mp-loader-arc: currentColor\`.

Where the shape of the content is known, keep a skeleton (\`MpTableSkeleton\`). The page template
**Templates › Loader** (\`/templates/loader\`) shows it on a page, in a card, in a button and with
progress, and how it hands over to the content.
        `,
      },
    },
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description: 'Ring size on `component.loader.size`: sm 32 / md 80 / lg 160.',
    },
    label: { control: 'text', description: 'What is being waited for. Shown under the ring and announced.' },
    silent: { control: 'boolean', description: 'The label is not announced: the page or the button says it.' },
    value: { control: { type: 'range', min: 0, max: 100 }, description: '0–100 when progress is known.' },
  },
} satisfies Meta<typeof MpLoader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { size: 'lg', label: 'Loading orders' },
}

/** Working with no telling how long, and with progress. */
export const Variants: Story = {
  args: { size: 'lg' },
  render: grid({ MpLoader }, [
    { label: 'no value', args: { label: 'Loading orders' } },
    { label: ':value="35"', args: { label: 'Importing contacts', value: 35 } },
    { label: ':value="100"', args: { label: 'Importing contacts', value: 100 } },
  ]),
}

/** The size ramp. */
export const Sizes: Story = {
  args: {},
  render: grid({ MpLoader }, [
    { label: 'size="sm"', args: { size: 'sm' } },
    { label: 'size="md"', args: { size: 'md', label: 'Loading' } },
    { label: 'size="lg"', args: { size: 'lg', label: 'Loading orders' } },
  ]),
}

/** In a button it takes the button's own ink, filled or outlined. */
export const InAButton: Story = {
  render: () => ({
    components: { MpLoader },
    template: `
      <div class="d-flex flex-wrap ga-3">
        <v-btn color="primary" variant="flat" class="text-none" loading>Save changes<template #loader><MpLoader size="sm" silent /></template></v-btn>
        <v-btn variant="outlined" class="text-none" loading>Save as draft<template #loader><MpLoader size="sm" silent /></template></v-btn>
      </div>
    `,
  }),
}
