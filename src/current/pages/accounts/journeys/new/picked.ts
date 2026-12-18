// What Journey Selection hands the page it opens, kept in memory as live keeps it (its store's
// `journey/journeyTitle`): a template's title, 'create_from_scratch' or 'build_with_ai'. A page
// loaded by address starts without it, and the template wizard and the scratch form then go back
// to Journey Selection, as live's do.
let selection: { accountId: string; title: string } | undefined

export function pickJourney(accountId: string, title: string) {
  selection = { accountId, title }
}

export function takeJourney(accountId: string) {
  const title = selection?.accountId === accountId ? selection.title : null
  selection = undefined
  return title
}
