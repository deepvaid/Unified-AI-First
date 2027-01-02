// The answers in the portal's help chat (MEI-581), worked out from the partner's own records by plain rules. It never
// says more than the pages do, and hands over to a person when it does not know. Pure, see model.ts.

import { TRANSFER_MEANING } from './accounts.ts'
import type { PortalPlace } from './activity.ts'
import { frozenMeans } from './approvals.ts'
import type { PartnerApp } from './apps.ts'
import { agentChecks, installsText, listingGaps, storesText, storesWith } from './apps.ts'
import type { Statement } from './earnings.ts'
import { commissionOf, dueOf, earnedThisYear, nextPayout, sumOf } from './earnings.ts'
import type { OwnTerms } from './rates.ts'
import { ratesNote, termsOf } from './rates.ts'
import { checkState } from './maropost.ts'
import type { PartnerCompany } from './model.ts'
import { PARTNER_TIERS, isAgency, refersCustomers, sellsApps } from './model.ts'
import { TIERS_NOTE, TIER_RULE, benefitsAt, changesAt, ownBenefits, standing, tierAbove } from './tiers.ts'
import { orderNote } from './directory.ts'
import { agreementToSign, payoutGaps } from './office.ts'
import { inDirectory, profileGaps, profileState } from './profile.ts'
import type { Referral } from './referrals.ts'
import { STAGE_MEANING, activeCustomers, stageDate } from './referrals.ts'
import type { CompanyRecord } from './seedKit.ts'
import { LINK_WHILE_SUSPENDED, shownStatus, yourApps } from './suspension.ts'
import type { PartnerTask } from './tasks.ts'
import { termsOffered } from './terms.ts'
import type { PartnerTheme } from './themes.ts'
import { canSendVersion, newest } from './themes.ts'
import { localDateKey } from '../utils/localDate.ts'

export interface HelpContext {
  company: PartnerCompany
  record: CompanyRecord
  /** Its own terms, where it has any. */
  own?: OwnTerms | null
  /** The last 12 months, oldest first. */
  statements: Statement[]
  tasks: PartnerTask[]
  now: Date
  day: (key: string) => string
  money: (amount: number) => string
}

export interface HelpAnswer {
  text: string
  links: { label: string; to: PortalPlace }[]
  /** The chat offers to ask a person. */
  person?: boolean
}

const list = (lines: readonly string[]): string => lines.map((line) => `• ${line}`).join('\n')
const place = (label: string, name: string, more: Omit<PortalPlace, 'name'> = {}): HelpAnswer['links'][number] => ({ label, to: { name, ...more } })

/** The record a question names: by its whole name, else by its first word when that is not a common one. */
function named<T>(question: string, all: readonly T[], nameOf: (one: T) => string): T | undefined {
  const words = question.toLowerCase()
  return all.find((one) => words.includes(nameOf(one).toLowerCase()))
    ?? all.find((one) => {
      const first = nameOf(one).toLowerCase().split(' ')[0]!
      return first.length >= 5 && new RegExp(`\\b${first.replace(/[^a-z0-9]/g, '')}\\b`).test(words)
    })
}

function aboutApp(app: PartnerApp, { day, money, statements, record: { suspended } }: HelpContext): HelpAnswer {
  const to = (tab: string) => [place(`Open ${app.name}`, 'PartnerApp', { params: { appId: app.id }, query: { tab } })]
  const since = day(app.events[0]?.date ?? '')
  switch (app.status) {
    case 'Draft': {
      const gaps = listingGaps(app)
      return { text: gaps.length ? `${app.name} is a draft. Before you can send it:\n${list(gaps.map((gap) => gap.label))}` : `${app.name} is ready. ${suspended ? 'You can send it once you are active again.' : 'Send it for review when you like.'}`, links: to('listing') }
    }
    case 'Submitted': return { text: `Maropost has ${app.name} since ${since}. The review agent has checked it, and a person tests it next. You can take it back until then.`, links: to('review') }
    case 'In review': {
      const left = agentChecks(app).filter((check) => checkState(app, check) === 'waiting')
      return { text: `A person is testing ${app.name} since ${since}.${left.length ? ` Still to check:\n${list(left.map((check) => check.label))}` : ''}`, links: to('review') }
    }
    case 'Changes requested': {
      const open = app.requests.filter((request) => !request.done)
      return { text: open.length ? `Maropost asked for ${open.length === 1 ? 'one change' : `${open.length} changes`} to ${app.name}:\n${list(open.map((request) => request.text))}` : `Every change to ${app.name} is ticked off. ${suspended ? 'You can send it back once you are active again.' : 'Send it back to Maropost.'}`, links: to('review') }
    }
    case 'Approved': return { text: `${app.name} is approved since ${since}. ${suspended ? 'You can put it live once you are active again.' : 'You choose when it goes into the app store.'}`, links: to('review') }
    case 'Live': {
      const stores = storesWith(app)
      if (app.held) return { text: `${app.name} has stopped for the ${storesText(stores)} that ${stores === 1 ? 'has' : 'have'} it, until you are active again.`, links: to('reviews') }
      const earned = statements[statements.length - 1]?.lines.find((line) => line.id === app.id)?.earned ?? 0
      return { text: `${app.name} is ${suspended ? 'out of the app store until you are active again' : 'live'}. ${stores.toLocaleString('en-US')} ${stores === 1 ? 'store uses' : 'stores use'} it, and it earned you ${money(earned)} so far this month.`, links: to('reviews') }
    }
    case 'Frozen': {
      const { on, why, fix, told } = app.frozen!
      return { text: `Maropost froze ${app.name} on ${day(on)}. ${why}\nWhat has to change: ${fix}\n${frozenMeans(app)} ${told ? 'Maropost is checking your fix.' : 'Fix it, then tell Maropost on its page.'}`, links: to('review') }
    }
  }
}

const THEME_SAYS: Record<PartnerTheme['status'], string> = {
  Submitted: 'is with Maropost. A person tries it in a sandbox store next',
  'In review': 'is being tried by a person in a sandbox store',
  'Changes requested': 'needs changes before it can be approved',
  Approved: 'is approved. You choose when it goes into the theme store',
  Published: 'is in the theme store',
  Unpublished: 'is out of the theme store at the moment',
  Rejected: 'was not accepted',
}
/** The same while its maker is suspended, where that is not true. */
const AWAY: Partial<Record<PartnerTheme['status'], string>> = { Approved: 'is approved. You can put it in the theme store once you are active again', Published: 'is out of the theme store until you are active again' }
const aboutTheme = (theme: PartnerTheme, suspended: boolean): HelpAnswer => ({
  text: `${theme.name} ${newest(theme).version} ${(suspended && AWAY[theme.status]) || THEME_SAYS[theme.status]}.${theme.note && canSendVersion(theme) ? `\n${theme.note}` : ''}`,
  links: [place(`Open ${theme.name}`, 'PartnerTheme', { params: { themeId: theme.id } })],
})
const aboutReferral = (referral: Referral, { company, own, now, day, money }: HelpContext): HelpAnswer => {
  const earns = commissionOf(referral, termsOf(company, own), localDateKey(now))
  return {
    text: `${referral.company}: ${referral.stage.toLowerCase()} since ${day(stageDate(referral))}. ${STAGE_MEANING[referral.stage]}${earns ? ` It earns you ${money(earns)} a month.` : ''}`,
    links: [place(`Open ${referral.company}`, 'PartnerReferrals', { query: { open: referral.id } })],
  }
}

/** While it is suspended: why, what has to change, and what its apps do meanwhile. */
function aboutSuspension({ company, record, day }: HelpContext): HelpAnswer {
  const { on, why, fix, told } = record.suspended!
  const apps = yourApps(record)
  return { text: `Maropost suspended ${company.name} on ${day(on)}. ${why}\nWhat has to change: ${fix}\n${apps && `Your apps: ${apps}\n`}${told ? 'Maropost is checking your fix.' : 'Fix it, then tell Maropost on Home.'}`, links: [place('Open Home', 'PartnerHome')], person: true }
}
/** First in an answer about something that cannot be done while it is suspended. */
const notNow = ({ suspended }: CompanyRecord, what: string): string => (suspended ? `You can ${what} again once you are active.\n` : '')
/** An app of its own does not work, or is to come back: the word "app" with one of these. Not one that is sent back to Maropost. */
const APP_AWAY = /^(?=.*\bapps?\b)(?!.*\b(send|sent|take|taking)\b)(?=.*(\b(back|offline|stopped|disappeared|gone)\b|\b(missing|taken) (from|out)\b|(\bnot|n.?t|\bstop\w*)( (my|our) apps?)? (work|live|in\b|there|show)))/

interface Topic {
  words: RegExp
  /** Which partners it is for; every partner when absent. */
  shown?: (company: PartnerCompany, record: HelpContext['record']) => boolean
  answer: (context: HelpContext) => HelpAnswer
}

/** The first that fits answers, so the narrow ones come first. */
const TOPICS: Topic[] = [
  {
    words: /\b(person|human|someone|somebody|support|talk to|contact|speak)\b/,
    answer: () => ({ text: 'I can send your question to the partner team. A person answers by email.', links: [], person: true }),
  },
  {
    words: /\b(partner|my|account) (lead|manager)\b/,
    answer: ({ company }) => ({
      text: benefitsAt(company, company.tier).some((one) => one.title === 'Your own partner lead')
        ? `At ${company.tier} you have a partner lead of your own. Ask a person, and your question goes to them.`
        : 'From Premier on, a partner has a lead of its own. Until then the partner team answers.',
      links: [place('See every benefit', 'PartnerTier')], person: true,
    }),
  },
  // "How many customers are active?" is about something else, and so is a link that is.
  { words: /\b(suspen\w+|blocked|why can.?t i (send|submit|refer))\b|^(?!.*\b(customers?|clients?|links?|keys?)\b).*\bactive\b/, shown: (_company, { suspended }) => !!suspended, answer: aboutSuspension },
  {
    words: /\b(frozen|froze|freeze|unfreeze)\b/, shown: (_company, { apps }) => apps.some((app) => app.frozen),
    answer: (context) => aboutApp(context.record.apps.find((app) => app.frozen)!, context),
  },
  {
    words: /\b(how many|active|number of)\b.*\b(customers?|clients?)\b|\b(customers?|clients?)\b.*\bactive\b/, shown: refersCustomers,
    answer: ({ company, record }) => {
      const customers = activeCustomers(record)
      return { text: `${customers} active ${customers === 1 ? 'customer' : 'customers'}${record.earlier ? `, ${record.earlier.customers} of them from before this portal` : ''}. ${standing(company, record)}`, links: [place('Open Referrals', 'PartnerReferrals'), place('Open Your tier', 'PartnerTier')] }
    },
  },
  {
    words: /\b(tiers?|benefits?|premier|platinum)\b|\b(to|at|reach|get) (plus|select)\b/,
    answer: ({ company, record, own }) => {
      const next = tierAbove(company.tier)
      const mine = ownBenefits(company, own)
      const adds = next ? changesAt(company, next).filter((one) => !(one.title in mine)).map((one) => (one.value === true ? one.title : `${one.title}: ${one.value}`)) : []
      return {
        text: `You are at ${company.tier}, tier ${PARTNER_TIERS.indexOf(company.tier) + 1} of ${PARTNER_TIERS.length}. ${standing(company, record)} ${TIER_RULE}${own ? ' Your own terms stay the same at every tier.' : ''}${next ? `\n${next} would give you:\n${list(adds.slice(0, 5))}` : ''}\n${TIERS_NOTE}`,
        links: [place('See every benefit', 'PartnerTier')], person: true,
      }
    },
  },
  {
    words: /\b(next|to do|todo|waiting for me|should i|start|begin)\b(?!.*\b(payout|paid|payment)\b)/,
    answer: ({ tasks: waiting, record: { suspended } }) => {
      const first = { title: 'Fix what you were suspended for', detail: 'Then tell Maropost on Home', to: { name: 'PartnerHome' } }
      const tasks = [...(suspended && !suspended.told ? [first] : []), ...waiting]
      return tasks.length
        ? { text: `Most urgent first:\n${list(tasks.slice(0, 4).map((task) => `${task.title}. ${task.detail}`))}`, links: tasks.slice(0, 2).map((task) => ({ label: task === first ? 'Open Home' : task.title, to: task.to })) }
        : { text: 'Nothing is waiting for you.', links: [] }
    },
  },
  {
    words: /\b(payouts?|paid|payments?|bank|money|transfer to my)\b/,
    answer: ({ record, statements, day, money }) => {
      const due = dueOf(statements, true)
      if (record.suspended) return { text: `Your payouts wait while you are suspended${due ? `: ${money(due)} so far` : ''}. They go out on the first payout day after you are active again, the 15th of a month.`, links: [place('Open Home', 'PartnerHome')] }
      const missing = payoutGaps(record.details)
      const next = nextPayout(statements)
      const links = [missing.length ? place('Complete your details', 'PartnerSettings') : place('Open Earnings', 'PartnerEarnings')]
      // Months that waited go out on one day.
      const months = statements.filter((one) => one.total > 0 && one.paidOn === next?.paidOn)
      const when = next ? `Your next payout is ${money(sumOf(months, 'total'))} on ${day(next.paidOn)}, for ${months.length > 1 ? `${months.length} months` : next.month.label}. It takes about three days to reach your bank.` : 'There is nothing to pay out yet. A month is paid out on the 15th of the next one.'
      return { text: missing.length ? `${when}\nMaropost cannot pay you yet. Still missing: ${missing.join(', ')}.` : when, links }
    },
  },
  {
    words: /\b(share|percent|percentage|cut|rates?|fees?|keeps?)\b|%/,
    answer: ({ company, own }) => ({ text: ratesNote(company, own), links: [place('See every tier', 'PartnerTier'), place('Open Earnings', 'PartnerEarnings')] }),
  },
  {
    words: /\b(earn|earned|earnings|revenue|commission|income|sales|make)\b/,
    answer: ({ company, own, statements, now, money }) => {
      const month = statements[statements.length - 1]!
      const parts = [sellsApps(company) && `${money(month.apps)} from your apps`, refersCustomers(company) && `${money(month.commission)} in commission`].filter(Boolean).join(' and ')
      return { text: `So far in ${month.month.label}: ${parts}. This year you earned ${money(earnedThisYear(statements, now))}.\n${ratesNote(company, own)}`, links: [place('Open Earnings', 'PartnerEarnings')] }
    },
  },
  {
    words: /\b(keys?|tokens?|credentials?)\b/, shown: sellsApps,
    answer: ({ record }) => ({ text: 'Every app has a sandbox key from the first day, on its own page. The live key appears there once Maropost has approved the app.', links: record.apps.slice(0, 1).map((app) => place(`Keys of ${app.name}`, 'PartnerApp', { params: { appId: app.id }, query: { tab: 'keys' } })) }),
  },
  {
    words: /\b(agreement|contract|sign|terms)\b/,
    answer: ({ company, record, own, day, now }) => {
      const waiting = agreementToSign(record.agreement)
      const last = record.agreement.find((one) => one.signedOn)
      const text = waiting
        ? `Version ${waiting.version} of the partner agreement waits for your signature.${last ? '' : ' Until you sign, nothing can be sent to Maropost.'}`
        : `Your agreement is signed: version ${last?.version}, by ${last?.signedBy} on ${day(last?.signedOn ?? '')}.`
      // New terms beside what counts now; without any, what counts now.
      const offer = waiting?.terms === undefined ? null : termsOffered(company, waiting.terms, own ?? null, localDateKey(now), !last)
      const terms = offer ? `${list(offer.rows.map((row) => `${row.label}: ${row.text}${row.note ? `. ${row.note}` : ''}`))}\n${offer.counts}` : ratesNote(company, own)
      return { text: `${text}\n${terms}`, links: [place('Open the agreement', 'PartnerSettings', { query: { tab: 'agreement' } })] }
    },
  },
  {
    words: /\b(hand|handover|hand-over|transfer|ownership|sandbox|test account|accounts?)\b/,
    answer: ({ record }) => {
      const moving = record.accounts.filter((account) => account.transfer.to && account.transfer.status !== 'Completed')
      return {
        text: `${notNow(record, 'create accounts and hand them over')}A sandbox account is a full Maropost account to build in. When a store is finished, hand it over: the merchant gets an email, signs up, chooses a plan and pays, and then it is theirs.${moving.length ? `\n${list(moving.map((account) => `${account.name}: ${account.transfer.status.toLowerCase()}. ${TRANSFER_MEANING[account.transfer.status]}`))}` : ''}`,
        links: [place('Open Sandbox accounts', 'PartnerAccounts')],
      }
    },
  },
  {
    words: /\b(team|invite|colleagues?|roles?|permissions?|access)\b/,
    answer: () => ({ text: 'Invite people from Team, and give each a role. What a role can do is set in Settings, under Roles.', links: [place('Open Team', 'PartnerTeam'), place('Open Roles', 'PartnerSettings', { query: { tab: 'roles' } })] }),
  },
  {
    words: /\b(refer|referrals?|customers?|leads?|link|campaigns?)\b/, shown: refersCustomers,
    answer: ({ record }) => (record.suspended ? { text: `You cannot refer anybody while you are suspended. ${LINK_WHILE_SUSPENDED}`, links: [place('Open Referrals', 'PartnerReferrals')] } : {
      text: `Share your link, or tell us who to talk to with Refer a customer. You see each stage as it happens, and earn a commission from the month a customer signs.${record.referrals.length ? ` You have sent ${record.referrals.length} so far.` : ''}`,
      links: [place('Refer a customer', 'PartnerReferrals', { query: { new: '1' } }), place('See your link', 'PartnerReferrals')],
    }),
  },
  {
    words: /\b(first|top|higher|rank\w*|order)\b.*\b(directory|listed)\b/, shown: isAgency,
    answer: () => ({
      text: `The agency directory puts agencies in this order:\n${list([orderNote({ sort: 'recommended', text: '' }), `After a search: ${orderNote({ sort: 'recommended', text: 'any' }).toLowerCase()}`])}`,
      links: [place('Open Your tier', 'PartnerTier'), place('Open your agency profile', 'PartnerProfile')],
    }),
  },
  {
    words: /\b(directory|profile|agency page|listed)\b/, shown: isAgency,
    answer: ({ record, day }) => {
      const { profile, suspended } = record
      if (!profile) return { text: 'Agencies have a profile in the agency directory.', links: [] }
      const gaps = profileGaps(profile.fields)
      const unseen = suspended && inDirectory(profile) ? 'Merchants do not see you in the directory until you are active again. ' : ''
      return { text: `${unseen}${profileState(profile, day, !!suspended).line}.${gaps.length ? `\nStill to fill in:\n${list(gaps.map((gap) => gap.label))}` : ''}${profile.note ? `\nMaropost asked: ${profile.note}` : ''}`, links: [place('Open your agency profile', 'PartnerProfile')] }
    },
  },
  {
    words: /\bthemes?\b/, shown: sellsApps,
    answer: ({ record }) => ({ text: `${notNow(record, 'send a theme')}Send a theme as a ZIP file of up to 100 MB. A person tries it in a sandbox store, and you choose when an approved one goes into the theme store.${record.themes.length ? `\n${list(record.themes.map((theme) => `${theme.name} ${newest(theme).version}: ${shownStatus(theme.status, !!record.suspended).toLowerCase()}`))}` : ''}`, links: [place('Open Themes', 'PartnerThemes')] }),
  },
  {
    words: /\b(docs?|documentation|api|develop|developers?)\b/,
    answer: () => ({ text: 'The guides for every Maropost product are under Developer docs.', links: [place('Open Developer docs', 'PartnerDocs')] }),
  },
  // After what is narrower: a payout, a link, a key or a theme that does not work has an answer of its own.
  {
    words: APP_AWAY, shown: (_company, { apps, suspended }) => !!suspended || apps.some((app) => app.frozen),
    answer: (context) => { const frozen = context.record.apps.find((app) => app.frozen); return frozen ? aboutApp(frozen, context) : aboutSuspension(context) },
  },
  {
    words: /\b(how many|which)\b.*\bstores?\b|\binstall(s|ed)?\b|\bstores? (use|have|using)\b/, shown: sellsApps,
    answer: ({ record }) => {
      const live = record.apps.filter((app) => app.status === 'Live' || app.held)
      return live.length
        ? { text: `${installsText(live.reduce((total, app) => total + storesWith(app), 0))} in all.\n${list(live.map((app) => `${app.name}: ${storesText(storesWith(app))}${app.held ? ', stopped' : ''}`))}`, links: [place('Open My apps', 'PartnerApps')] }
        : { text: 'None of your apps is live yet.', links: [place('Open My apps', 'PartnerApps')] }
    },
  },
  {
    words: /\b(apps?|review|reviewed|approve|approved|approval|submit|long)\b/, shown: sellsApps,
    answer: ({ record }) => ({
      text: `${notNow(record, 'send an app')}An app is checked by the review agent the moment you send it. A person tests what is left: changes to store data and personal data. Then you put it live yourself.${record.apps.length ? `\nYour apps:\n${list(record.apps.map((app) => `${app.name}: ${shownStatus(app.status, !!record.suspended).toLowerCase()}`))}` : ''}`,
      links: [place('Open My apps', 'PartnerApps')],
    }),
  },
  { words: /^\s*(hi|hello|hey|good (morning|afternoon|evening))\b/, answer: ({ company }) => ({ text: `Hello, ${company.name}. Ask me about anything in your portal.`, links: [] }) },
  { words: /\b(thanks|thank you|great|perfect)\b/, answer: () => ({ text: 'You are welcome.', links: [] }) },
]

export function helpAnswer(question: string, context: HelpContext): HelpAnswer {
  const { record, company, day } = context
  const app = named(question, record.apps, (one) => one.name)
  if (app) return aboutApp(app, context)
  const theme = named(question, record.themes, (one) => one.name)
  if (theme) return aboutTheme(theme, !!context.record.suspended)
  // A finished store can be both an account and a referral: the question says which.
  const account = named(question, record.accounts, (one) => one.name)
  const referral = named(question, record.referrals, (one) => one.company)
  if (account && (!referral || /\b(hand|account|sandbox|transfer|invit)/i.test(question))) {
    const { status, to, on } = account.transfer
    return { text: `${account.name}: ${status === 'Not started' ? 'not handed over yet' : `${status.toLowerCase()}, ${to}, ${day(on)}`}. ${TRANSFER_MEANING[status]}`, links: [place(`Open ${account.name}`, 'PartnerAccounts', { query: { open: account.id } })] }
  }
  if (referral) return aboutReferral(referral, context)
  const topic = TOPICS.find((one) => one.words.test(question.toLowerCase()) && (!one.shown || one.shown(company, record)))
  return topic?.answer(context) ?? { text: `I did not find an answer to that. I know about ${[sellsApps(company) && 'your apps, themes', refersCustomers(company) && 'your referrals', 'your payouts, tier, sandbox accounts and team'].filter(Boolean).join(', ')}. Or a person can answer.`, links: [], person: true }
}

/** What to offer before a first question: from what this partner has. */
export function helpQuestions({ company, record }: Pick<HelpContext, 'company' | 'record'>): string[] {
  const stuck = record.apps.find((app) => app.status === 'Frozen' || app.status === 'Changes requested') ?? record.apps.find((app) => app.status === 'In review' || app.status === 'Submitted')
  return [
    record.suspended ? 'Why am I suspended?' : 'What should I do next?',
    'When is my next payout?',
    stuck ? `What does ${stuck.name} need?` : sellsApps(company) ? 'How does an app get approved?' : 'How do I refer a customer?',
    record.accounts.some((account) => account.status === 'Active') ? 'How do I hand over a store?' : 'What is a sandbox account?',
  ]
}
