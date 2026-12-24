// What a Catalog Co-Pilot card says where the card itself is not drawn: the voice page shows a conversation
// begun in the drawer, and those answers were empty there. Pure — tests/davinci/catalogLine.test.ts.

import type { CatalogDraftProps, CatalogGateProps, CatalogNoticeProps, ChatMessage } from '../stores/useCopilot.ts'

const DRAFT: Record<CatalogDraftProps['status'], string> = {
  draft: 'It is waiting in Products.',
  applied: 'It was applied to the product form.',
  discarded: 'It was discarded.',
  superseded: 'A newer draft replaced it.',
  inactive: 'It is no longer open. Ask again for a new one.',
}

function draftLine({ mode, draft, status }: CatalogDraftProps): string {
  const what = mode === 'create' ? `Product draft${draft.title ? ` “${draft.title}”` : ''}` : 'Suggestions for a product'
  return `${what}. ${DRAFT[status]}`
}

const GATE: Record<CatalogGateProps['reason'], string> = {
  no_commerce: 'Drafting products needs Commerce Cloud.',
  no_credits: 'Drafting products needs Co-Pilot credits.',
  trial_exhausted: 'The trial’s product drafts are used up.',
  kill_switch: 'Drafting products is unavailable right now.',
  role: 'Your role can’t add or edit products.',
}

/** One line for each catalog card of the message; none for a message without any. */
export function catalogLines(message: ChatMessage): string[] {
  return (message.componentData ?? []).flatMap((component) => {
    switch (component.type) {
      case 'catalogDraft': return [draftLine(component.props as CatalogDraftProps)]
      case 'catalogGate': return [GATE[(component.props as CatalogGateProps).reason]]
      case 'catalogNotice': {
        const { headline, description } = component.props as CatalogNoticeProps
        return [`${headline}. ${description}`]
      }
      default: return []
    }
  })
}
