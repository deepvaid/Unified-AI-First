import type { Meta, StoryObj } from '@storybook/vue3'
import type { DashboardBarListData, DashboardSeriesData } from '@/stores/dashboards/types'
import { constrain } from '@/stories/decorators'
import { liquidskyDocs } from '@/stories/storyTemplate'
import DashboardBarListWidget from './dashboards/widgets/DashboardBarListWidget.vue'
import DashboardChartWidget from './dashboards/widgets/DashboardChartWidget.vue'
import MpMenuItem from './MpMenuItem.vue'
import MpSourceCloudChip from './MpSourceCloudChip.vue'
import MpWidgetCard from './MpWidgetCard.vue'

const EMAIL_VOLUME: DashboardSeriesData = {
  kind: 'series',
  unit: 'count',
  labels: ['Dec 9', 'Dec 10', 'Dec 11', 'Dec 12', 'Dec 13', 'Dec 14', 'Dec 15'],
  series: [
    { name: 'Sent', data: [41200, 38900, 45100, 43800, 30200, 28700, 44600] },
    { name: 'Delivered', data: [40100, 37800, 44000, 42900, 29500, 28100, 43700] },
  ],
}

const TOP_LISTS: DashboardBarListData = {
  kind: 'bar_list',
  rows: [
    { label: 'Newsletter', value: '18,420', pct: 100 },
    { label: 'VIP customers', value: '9,310', pct: 51 },
    { label: 'Store sign-ups', value: '6,180', pct: 34 },
  ],
}

const VOLUME_STATS = [
  { label: 'Sent', value: '272,500' },
  { label: 'Delivered', value: '266,100' },
  { label: 'Bounced', value: '6,400', tone: 'warning' as const },
]

/** Stands in for a widget where the card, not what is in it, is the subject. */
const PLACEHOLDER = `
  <div style="
    display: flex; flex: 1 1 auto; align-items: center; justify-content: center;
    min-height: var(--mp-space-80);
    border: 1px dashed var(--border-default); border-radius: var(--mp-radius-12);
    color: var(--on-surface-muted); font-size: var(--mp-fontSize-13);
  ">The widget</div>`

/** The pill a classic widget picks its dates with (the current app's date-range control). */
const RANGE_PILL = `<v-btn variant="tonal" size="small" prepend-icon="calendar" append-icon="chevron-down">Last 7 Days</v-btn>`

/** What the classic dashboard's kebab holds. */
const CLASSIC_MENU = `
  <MpMenuItem title="Move earlier" icon="arrow-up" />
  <MpMenuItem title="Move later" icon="arrow-down" />
  <v-divider class="my-1" />
  <MpMenuItem title="Remove Widget" icon="trash-2" danger />`

/** What the target dashboard's kebab holds, without its size row. */
const TARGET_MENU = `
  <MpMenuItem title="Expand" icon="maximize-2" />
  <MpMenuItem title="Edit" icon="pencil" />
  <MpMenuItem title="View report" icon="arrow-up-right" />
  <v-divider class="my-1" />
  <MpMenuItem title="Remove" icon="trash-2" danger />`

const LABEL = 'class="text-caption text-medium-emphasis mb-2"'

const components = { MpWidgetCard, MpMenuItem, MpSourceCloudChip, DashboardBarListWidget, DashboardChartWidget }

const meta = {
  title: 'Molecules/MpWidgetCard',
  component: MpWidgetCard,
  tags: ['autodocs', 'liquidsky'],
  parameters: {
    docs: {
      description: {
        component: liquidskyDocs('molecules-mpwidgetcard') + `
### Overview
The card every dashboard widget is drawn in. One card for the current app's dashboards (Marketing,
Commerce, Service, Retail) and for the target dashboard, so a widget looks the same on all of them.

It has five parts, each optional but the title:

- **Header**: the title, a subtitle, controls beside the title (\`#actions\`), and at its end a
  grip (\`draggable\`) and a kebab (\`#menu\`).
- **Headline**: a figure, its caption and its change (\`value\`, \`valueCaption\`, \`trend\`), with
  room beside it for a sparkline (\`#value-aside\`).
- **Body**: the widget, in the default slot: a chart, a table, a list.
- **Footer**: figures spread across the foot (\`stats\`), or anything else in \`#footer\`.
- **Flush** (\`flush\`): no header and no inset, for a widget that draws its own top row. The grip
  and kebab float over its top corner.

The card holds no data and moves nothing. The dashboard gives it its content, and does the
reordering when a card is dragged: a drag starts from the element with
\`.mp-widget-card__handle\` (the header, or the grip on a flush card).

**Use when:** a dashboard shows a widget.

**Don't use when:** the card is a single figure in a row of figures (use \`MpKpiCard\`), or a
section of a detail page (a plain card with \`mp-card-inset\`).

### Usage
\`\`\`html
<MpWidgetCard title="Email Volume" :stats="stats" draggable>
  <template #actions>
    <!-- a date range -->
  </template>
  <template #menu>
    <MpMenuItem title="Remove Widget" icon="trash-2" danger @click="remove" />
  </template>
  <DashboardChartWidget :data="series" widget-type="timeseries" chart-variant="line" />
</MpWidgetCard>
\`\`\`

### Layout rules
- The inset is the card's (\`component.card.padding\` 20, 16 below 768px) for header, body and
  footer alike.
- The title's line is one control row (\`control.height\` 40): the title is padded to that
  height and the controls beside it are centred on it. So a title sits at the same place in every
  card of a row, whether its header has a date range, only a kebab, a subtitle or nothing else.
- A subtitle hangs 4px under the title, inside the room the title's padding leaves.
- Titles and subtitles wrap; nothing is cut off. With only the grip and kebab beside it a long
  title wraps. With controls, the controls wrap under the title when the two do not fit.
- The grip and kebab are one tight pair at the end of the header (\`component.widget.actionGap\`),
  after any controls. The kebab is \`component.widget.actionSize\` (32).
- The card fills the height it is given, so the cards of a row are equally tall.

### A11y
- **Provides:** the title as an \`h2\`; the kebab named "Widget actions for <title>"; the grip
  hidden from assistive technology; the trend's comparison read out when \`trendAgainst\` is given;
  the grip shown on focus as well as on hover.
- **Consumer must:** give a keyboard way to move a draggable card (the current app's kebab has
  Move earlier and Move later), and pass figures already formatted.
- **Gaps:** the green or red of the trend chip carries its direction only together with the sign
  in its text, so keep the sign in \`trend\`.
        `,
      },
    },
  },
  argTypes: {
    title: { control: 'text', description: 'The widget\'s name. It also names the kebab.' },
    subtitle: { control: 'text', description: 'What the widget covers: a date range, "All time", a short description.' },
    value: { control: 'text', description: 'A headline figure above the widget, already formatted.' },
    valueCaption: { control: 'text', description: 'Words after the figure.' },
    trend: { control: 'text', description: 'The figure against the days it is compared with ("+4.2%").' },
    trendPositive: { control: 'boolean', description: 'Whether the move is good news: green when it is, red when it is not.' },
    trendAgainst: { control: 'text', description: 'What the trend is against, for a screen reader.' },
    stats: { control: 'object', description: 'Figures spread across the foot: `{ label, value, tone? }[]`.' },
    draggable: { control: 'boolean', description: 'Shows the grip on hover and focus, and a grab cursor on the handle.' },
    flush: { control: 'boolean', description: 'No header and no inset: the widget draws its own top row.' },
  },
  args: {
    title: 'Email Volume',
    subtitle: 'Last 7 days',
    draggable: false,
    flush: false,
  },
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <MpWidgetCard v-bind="args">
        <template #menu>${TARGET_MENU}</template>
        ${PLACEHOLDER}
      </MpWidgetCard>
    `,
  }),
} satisfies Meta<typeof MpWidgetCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  decorators: [constrain('dialog')],
}

/**
 * The two structures. **Framed** is the card with its header; the widget sits inside the card's
 * inset. **Flush** has no header and no inset: the widget draws its own top row to the card's
 * edges, and the grip and kebab float over its top corner, so the widget keeps that corner clear.
 */
export const Variants: Story = {
  decorators: [constrain('dialog')],
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <div class="d-flex flex-column ga-6">
        <div class="d-flex flex-column">
          <div ${LABEL}>framed</div>
          <MpWidgetCard v-bind="args" draggable>
            <template #menu>${TARGET_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div style="max-width: 280px">
          <div ${LABEL}>flush: the widget draws its own top row</div>
          <MpWidgetCard v-bind="args" title="Net revenue" flush draggable>
            <template #menu>${TARGET_MENU}</template>
            <div style="padding: var(--mp-component-card-paddingCompact) var(--mp-space-16) var(--mp-space-16)">
              <div class="mp-meta-label text-medium-emphasis">Net revenue</div>
              <div class="mp-kpi-value mt-2">$496,905</div>
              <div class="text-body-2 text-medium-emphasis mt-1">9.7% up on the 30 days before</div>
            </div>
          </MpWidgetCard>
        </div>
      </div>
    `,
  }),
}

/**
 * What a card can hold, one part added at a time: the title alone; a subtitle; controls and a
 * kebab; a headline figure with its change and something beside it; figures at the foot; and a
 * footer of its own in place of them.
 */
export const Regions: Story = {
  decorators: [constrain('wide')],
  render: (args) => ({
    components,
    setup: () => ({ args, stats: VOLUME_STATS }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--mp-space-24)">
        <div class="d-flex flex-column">
          <div ${LABEL}>title only</div>
          <MpWidgetCard title="Deliverability Score">${PLACEHOLDER}</MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>subtitle</div>
          <MpWidgetCard title="Open Rate Trend" subtitle="Last 7 sends">${PLACEHOLDER}</MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>controls and a kebab</div>
          <MpWidgetCard title="Email Volume">
            <template #actions>${RANGE_PILL}</template>
            <template #menu>${CLASSIC_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>a mark before the title, a tooltip after it</div>
          <MpWidgetCard title="Tickets by Channel">
            <template #lead><v-icon size="16" color="primary" aria-hidden="true">sparkles</v-icon></template>
            <template #title-append>
              <v-tooltip location="top" text="Tickets received on each channel in the chosen days.">
                <template #activator="{ props }">
                  <v-btn v-bind="props" icon="info" variant="text" size="x-small" class="text-medium-emphasis" aria-label="About Tickets by Channel" />
                </template>
              </v-tooltip>
            </template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>headline figure, change, a sparkline beside it</div>
          <MpWidgetCard title="Net Revenue" value="$48,210" value-caption="this week" trend="+4.2%" trend-against="the week before">
            <template #value-aside>
              <v-sparkline :model-value="[4, 6, 5, 8, 7, 9, 12]" color="primary" :line-width="2" :height="48" smooth aria-hidden="true" />
            </template>
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>figures at the foot</div>
          <MpWidgetCard title="Email Volume" :stats="stats">${PLACEHOLDER}</MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>a footer of its own</div>
          <MpWidgetCard title="Email Volume" subtitle="Last 7 sends">
            ${PLACEHOLDER}
            <template #footer>
              <MpSourceCloudChip data-source="marketing" size="md" />
              <span class="text-caption text-medium-emphasis">Updated 2 min ago</span>
            </template>
          </MpWidgetCard>
        </div>
      </div>
    `,
  }),
}

/**
 * Resting; draggable (point at the card or tab to its kebab and the grip shows; the header takes
 * a grab cursor); a long title beside the grip and kebab, which wraps and leaves them in place;
 * controls that do not fit beside the title and wrap under it; and a falling figure that is good
 * news (\`trendPositive\` decides the colour, not the sign).
 */
export const States: Story = {
  decorators: [constrain('wide')],
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--mp-space-24)">
        <div class="d-flex flex-column">
          <div ${LABEL}>resting / hover</div>
          <MpWidgetCard v-bind="args">
            <template #menu>${TARGET_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>draggable</div>
          <MpWidgetCard v-bind="args" draggable>
            <template #menu>${TARGET_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column" style="max-width: 300px">
          <div ${LABEL}>a long title wraps, the kebab stays</div>
          <MpWidgetCard title="Campaign revenue by folder, promotions and automated sends" subtitle="All time, by revenue" draggable>
            <template #menu>${TARGET_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column" style="max-width: 300px">
          <div ${LABEL}>controls wrap under the title</div>
          <MpWidgetCard title="ISP Report">
            <template #actions>
              ${RANGE_PILL}
              <v-btn variant="tonal" size="small" prepend-icon="at-sign" append-icon="chevron-down">gmail.com</v-btn>
            </template>
            <template #menu>${CLASSIC_MENU}</template>
            ${PLACEHOLDER}
          </MpWidgetCard>
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>a fall that is good news</div>
          <MpWidgetCard title="Total Refunds" value="$1,240" value-caption="refunded" trend="-12.5%" trend-positive trend-against="the week before" />
        </div>
        <div class="d-flex flex-column">
          <div ${LABEL}>a rise that is not</div>
          <MpWidgetCard title="Unsubscribes" value="318" trend="+8.1%" :trend-positive="false" trend-against="the week before" />
        </div>
      </div>
    `,
  }),
}

// ── The two dashboards ──────────────────────────────────────────────────────

/**
 * **The current app's dashboard widget** (Dashboard › Marketing). The title, the widget's own date
 * range beside it, a kebab with Move earlier, Move later and Remove Widget, the chart, and the
 * period's figures at the foot. The card can be dragged by its header.
 */
export const ClassicDashboardWidget: Story = {
  decorators: [constrain('dialog')],
  args: { title: 'Email Volume', subtitle: undefined, draggable: true, stats: VOLUME_STATS },
  render: (args) => ({
    components,
    setup: () => ({ args, series: EMAIL_VOLUME }),
    template: `
      <MpWidgetCard v-bind="args">
        <template #actions>${RANGE_PILL}</template>
        <template #menu>${CLASSIC_MENU}</template>
        <DashboardChartWidget :data="series" widget-type="timeseries" chart-variant="line" />
      </MpWidgetCard>
    `,
  }),
}

/**
 * **The target dashboard's widget.** The same card: the title, a subtitle that says what the
 * widget covers (the dashboard has one date range for all its widgets, so a widget has no control
 * of its own), a kebab with Expand, Edit, View report and Remove, the chart, and a footer that
 * says which cloud the data comes from and when it was updated.
 */
export const TargetDashboardWidget: Story = {
  decorators: [constrain('dialog')],
  args: { title: 'Email Volume', subtitle: 'Daily - compared to previous period', draggable: true },
  render: (args) => ({
    components,
    setup: () => ({ args, series: EMAIL_VOLUME }),
    template: `
      <MpWidgetCard v-bind="args">
        <template #menu>${TARGET_MENU}</template>
        <DashboardChartWidget :data="series" widget-type="timeseries" chart-variant="line" />
        <template #footer>
          <MpSourceCloudChip data-source="marketing" size="md" />
          <span class="text-caption text-medium-emphasis">Updated 2 min ago</span>
        </template>
      </MpWidgetCard>
    `,
  }),
}

/**
 * **In context.** A row of a dashboard: one card with a date range, one with only its title, one
 * with figures at its foot. Run your eye along the row: the three titles sit on one line, the
 * three widgets start on one line, and the cards are equally tall.
 */
export const InContextDashboardRow: Story = {
  render: () => ({
    components,
    setup: () => ({ series: EMAIL_VOLUME, lists: TOP_LISTS, stats: VOLUME_STATS.slice(0, 2) }),
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); gap: var(--mp-space-24)">
        <MpWidgetCard title="Email Volume" draggable>
          <template #actions>${RANGE_PILL}</template>
          <template #menu>${CLASSIC_MENU}</template>
          <DashboardChartWidget :data="series" widget-type="timeseries" chart-variant="line" />
        </MpWidgetCard>
        <MpWidgetCard title="Top lists" draggable>
          <template #menu>${CLASSIC_MENU}</template>
          <DashboardBarListWidget :data="lists" />
        </MpWidgetCard>
        <MpWidgetCard title="Contacts" value="54,000" trend="+2.3%" trend-against="the 30 days before" :stats="stats" draggable>
          <template #menu>${CLASSIC_MENU}</template>
        </MpWidgetCard>
      </div>
    `,
  }),
}
