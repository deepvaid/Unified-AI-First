import type { Meta, StoryObj } from '@storybook/vue3'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { constrain } from '@/stories/decorators'
import { liquidskyDocs, transitionalDocs } from '@/stories/storyTemplate'

/**
 * A recipe, not a component: how the current app keeps a page title in view. `MpPageHeader` has no
 * `sticky` prop, because future Maropost does not pin its titles; the page wraps the header.
 */
const meta = {
  title: 'Transitional/Recipes/Sticky Page Title',
  tags: ['autodocs', 'liquidsky', 'transitional'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: transitionalDocs('In future Maropost the page title scrolls away with the page, and a long page keeps its actions in reach another way (a floating bulk bar, a footer).')
          + liquidskyDocs('transitional-recipes-sticky-page-title') + `
### Overview
Some pages of the current app keep their title and actions at the top while the page scrolls
(LiquidSky's \`MpPageTitle\` with \`isStickyHeader\`). The title is still \`MpPageHeader\`. What makes it
stick is a wrapper the page adds:

- \`position: sticky\` at the top of the scrolling area (under the app bar: \`layout.appbarHeight\`
  when the window itself scrolls);
- the page background behind it (\`--mp-canvas-bed\`), so content does not show through;
- \`zIndex.stickyHeader\`, which is above the page and below menus and dialogs;
- a hairline under it (\`--border-subtle\`) that tells the pinned title from the content.

### Usage
\`\`\`html
<div class="page-title-sticky">
  <MpPageHeader title="Products" subtitle="Manage your product catalog">
    <template #actions>…</template>
  </MpPageHeader>
</div>
\`\`\`
\`\`\`css
.page-title-sticky {
  position: sticky;
  top: var(--mp-layout-appbarHeight);
  z-index: var(--mp-zIndex-stickyHeader);
  padding-block: var(--mp-space-12);
  background: var(--mp-canvas-bed);
  border-bottom: 1px solid var(--border-subtle);
}
\`\`\`

### 🔴 Don'ts
- **Don't** add a \`sticky\` prop to \`MpPageHeader\` for this. It is a need of the current app only.
- **Don't** pin a header that has tabs or an eyebrow: only the title, the subtitle and the actions.
        `,
      },
      story: { inline: false, height: '460px' },
    },
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Scroll the frame: the title and its actions stay at the top, with a hairline under them. */
export const Default: Story = {
  render: () => ({
    components: { MpPageHeader },
    template: `
      <div style="height: 400px; overflow: auto;">
        <div style="position: sticky; top: 0; z-index: var(--mp-zIndex-stickyHeader); padding-block: var(--mp-space-12); background: var(--mp-canvas-bed); border-bottom: 1px solid var(--border-subtle);">
          <MpPageHeader title="Products" subtitle="Manage your product catalog">
            <template #actions>
              <v-btn variant="outlined">Export</v-btn>
              <v-btn color="primary" variant="flat" prepend-icon="plus">Add product</v-btn>
            </template>
          </MpPageHeader>
        </div>
        <div class="d-flex flex-column ga-4 pt-4">
          <v-card v-for="n in 8" :key="n" variant="flat" border rounded="lg" class="mp-card-inset">
            <div class="text-subtitle-2 mb-1">Section {{ n }}</div>
            <p class="text-body-2 text-medium-emphasis mb-0">Page content scrolls under the pinned title.</p>
          </v-card>
        </div>
      </div>
    `,
  }),
}
