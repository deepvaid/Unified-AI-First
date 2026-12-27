// What a person's own bubble says. A button sends its request in full ("Make a draft order for “olivia@…” with 2 ×
// “Brass Bell”"), so that it stands on its own; the bubble shows the words that were on the button.
// Pure — see tests/davinci/pressed.test.ts.

interface Said { role: 'user' | 'assistant'; text: string; componentData?: ReadonlyArray<{ type: string; props: object }> }
interface Offers {
  quickReplies?: ReadonlyArray<{ label: string; value: string }>
  cards?: ReadonlyArray<{ type: string; props: { items?: ReadonlyArray<{ title: string; act: { kind: string; request?: string } }> } }>
}

export function pressedWords(messages: readonly Said[], index: number): string {
  const { text } = messages[index]!
  for (const part of messages[index - 1]?.role === 'assistant' ? messages[index - 1]!.componentData ?? [] : []) {
    const { quickReplies = [], cards = [] } = part.props as Offers
    const chip = quickReplies.find(({ value }) => value === text)
    if (chip) return chip.label
    const row = cards.flatMap(({ type, props }) => (type === 'job' ? props.items ?? [] : [])).find(({ act }) => act.kind === 'answer' && act.request === text)
    if (row) return row.title
  }
  return text
}
