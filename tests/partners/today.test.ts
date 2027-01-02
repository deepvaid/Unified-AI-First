// What the partner portal has today, in this design (src/partners/): themes, sandbox accounts and handing one over, team and
// roles, company details, documents, the agreement, applications, the referral link, activity and the help chat.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { RouteLocationRaw } from 'vue-router'
import { createMemoryHistory, createRouter } from 'vue-router'
import { TRANSFER_MEANING, accountProblems, accountReady, canTransfer, cancelTransfer, isOwn, newAccount, retryAccount, sendAgain, startTransfer, transferring } from '../../src/partners/accounts.ts'
import { activityOf } from '../../src/partners/activity.ts'
import { applicantCompany, applicantRecord, applicationProblems, blankApplication, newApplication } from '../../src/partners/applications.ts'
import { statementsFor } from '../../src/partners/earnings.ts'
import { termsOf } from '../../src/partners/rates.ts'
import { helpAnswer, helpQuestions } from '../../src/partners/helper.ts'
import { appFunnel } from '../../src/partners/maropost.ts'
import { NEW_ROUTES, PORTAL_HOME, PORTAL_ROUTE, TODAY_HOME, enterPortal, pageAt, pagesFor, partnerMenu } from '../../src/partners/menu.ts'
import type { PartnerCompany } from '../../src/partners/model.ts'
import {
  agreementSigned, agreementToSign, areasFor, blankMember, detailsProblems, documentProblem, isLastAdmin, memberProblems, offerTerms, payoutGaps, roleOpens, roleProblems, rolesText, setPermission, signAgreement,
} from '../../src/partners/office.ts'
import { LINK, blankLead, campaignProblem, leadProblems, leadToReferral, referralPath } from '../../src/partners/referrals.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { seedApplications } from '../../src/partners/seedsOffice.ts'
import { themeSteps, transferSteps } from '../../src/partners/steps.ts'
import { isPortalBook, newBook } from '../../src/partners/storage.ts'
import { partnerTasks } from '../../src/partners/tasks.ts'
import type { PartnerTheme, ThemeForm } from '../../src/partners/themes.ts'
import {
  approveTheme, blankTheme, canSendVersion, isAfter, newTheme, newest, nextVersion, publishTheme, sendThemeBack, sendVersion, startThemeReview, themeFileProblem, themeProblems, unpublishTheme, withdrawVersion,
} from '../../src/partners/themes.ts'
import { localDateKey } from '../../src/utils/localDate.ts'
import { suspend } from '../../src/partners/suspension.ts'

const TODAY = new Date(2026, 11, 31, 10)
const DAY = localDateKey(TODAY)
const company = (id: string): PartnerCompany => ALL_PARTNERS.find((one) => one.id === id)!
const quillmark = () => seedRecord('quillmark', TODAY)
const theme = (name: string): PartnerTheme => quillmark().themes.find((one) => one.name === name)!
const plain = (key: string) => key

/* ── Themes ── */

const zip = { name: 'harbourlight.zip', size: 4_000_000 }
const form = (more: Partial<ThemeForm> = {}): ThemeForm => ({ ...blankTheme(), name: 'Harbourlight', industry: 'Food and drink', summary: 'Calm pages', file: zip, ...more })

test('versions are compared by number, not by letter', () => {
  assert.equal(isAfter('1.10.0', '1.9.0'), true)
  assert.equal(isAfter('1.9.0', '1.10.0'), false)
  assert.equal(isAfter('2.0.0', '2.0.0'), false)
  assert.equal(nextVersion('1.4.2'), '1.5.0')
})

test('a theme needs a name of its own, a ZIP file and a later version than the last', () => {
  const { themes } = quillmark()
  assert.deepEqual(themeProblems(form(), themes), {})
  assert.deepEqual(Object.keys(themeProblems(blankTheme(), themes)), ['file', 'name', 'industry', 'summary'])
  assert.match(themeProblems(form({ name: ' quayside ' }), themes).name!, /already/)
  assert.match(themeFileProblem({ name: 'theme.rar', size: 1 }), /ZIP/)
  assert.match(themeFileProblem({ name: 'theme.zip', size: 101 * 1024 * 1024 }), /100 MB/)
  assert.match(themeProblems(form({ version: '1.0.0', notes: 'New' }), themes, theme('Fernbank')).version!, /after 1\.0\.0/)
  assert.deepEqual(themeProblems(form({ version: '1.1.0', notes: 'New' }), themes, theme('Fernbank')), {})
})

test('a theme goes from sent to the theme store, one step at a time', () => {
  const sent = newTheme('600', form(), DAY)
  assert.equal(sent.status, 'Submitted')
  assert.equal(approveTheme(sent, DAY), sent, 'nobody approves what nobody tried')
  const approved = approveTheme(startThemeReview(sent, DAY), DAY)
  assert.equal(approved.live, '')
  const up = publishTheme(approved, DAY)
  assert.deepEqual([up.status, up.live], ['Published', '1.0.0'])
  assert.deepEqual(themeSteps(up, plain).map((step) => step.state), ['done', 'done', 'done', 'done'])
  const down = unpublishTheme(up, DAY)
  assert.deepEqual([down.status, down.live], ['Unpublished', ''])
  assert.equal(publishTheme(down, DAY).live, '1.0.0')
})

test('a new version waits while the one before stays in the theme store', () => {
  const harrow = theme('Harrow')
  const next = sendVersion(harrow, form({ version: '2.2.0', notes: 'Bigger pictures' }), DAY)
  assert.deepEqual([next.status, next.live, newest(next).version], ['Submitted', '2.1.0', '2.2.0'])
  assert.equal(canSendVersion(next), false)
  // The steps are the new version's: what happened to the old one is not counted.
  assert.equal(themeSteps(next, plain)[2]!.state, 'todo')
})

test('a version taken back leaves the theme as it was, and only an approved one goes into the store', () => {
  const [harrow, quayside, fernbank] = [theme('Harrow'), theme('Quayside'), theme('Fernbank')]
  const refused = sendThemeBack(quayside, 'Rejected', 'It copies another theme', DAY)
  const sent = (one: PartnerTheme) => sendVersion(one, form({ version: '9.0.0', notes: 'New' }), DAY)
  for (const one of [harrow, unpublishTheme(harrow, DAY), approveTheme(quayside, DAY), fernbank, refused]) assert.deepEqual(withdrawVersion(sent(one)), one, one.status)
  for (const one of [fernbank, refused]) assert.equal(publishTheme(one, DAY), one, one.status)
  assert.equal(sent(fernbank).note, fernbank.note, 'whoever tries the new one reads what was asked')
  assert.equal(withdrawVersion(newTheme('600', form(), DAY)), null, 'the only version takes the theme with it')
})

test('sending a theme back needs a reason, and changes nothing in the store', () => {
  const quayside = theme('Quayside')
  assert.equal(sendThemeBack(quayside, 'Changes requested', '  ', DAY), quayside)
  const asked = sendThemeBack(quayside, 'Changes requested', 'The menu cannot be closed', DAY)
  assert.deepEqual([asked.status, asked.live, asked.note], ['Changes requested', '1.2.0', 'The menu cannot be closed'])
  assert.equal(themeSteps(asked, plain)[1]!.state, 'stopped')
})

/* ── Sandbox accounts ── */

test('an account name is unique across partners, and an account is ready after its set-up', () => {
  assert.match(accountProblems({ name: 'northgate cycles', country: 'Canada' }, ['Northgate Cycles']).name!, /taken/)
  assert.deepEqual(Object.keys(accountProblems({ name: ' ', country: '' }, [])), ['name', 'country'])
  const account = newAccount('a9', { name: ' Fresh ', country: 'Canada' }, DAY)
  assert.deepEqual([account.name, account.status, canTransfer(account)], ['Fresh', 'Setting up', false])
  assert.equal(accountReady(account).status, 'Active')
  assert.equal(retryAccount({ ...account, status: 'Failed' }).status, 'Setting up')
})

test('an account goes to one merchant at a time, and is theirs only when it is paid', () => {
  const account = accountReady(newAccount('a9', { name: 'Fresh', country: 'Canada' }, DAY))
  assert.equal(startTransfer(account, 'not an email', DAY), account)
  const sent = startTransfer(account, ' maya@shop.example ', DAY)
  assert.deepEqual(sent.transfer, { status: 'Invitation sent', to: 'maya@shop.example', on: DAY })
  assert.equal(canTransfer(sent), false)
  assert.equal(isOwn(sent), true)
  assert.equal(startTransfer(sent, 'other@shop.example', DAY), sent)
  const back = cancelTransfer(sent, DAY)
  assert.deepEqual([back.transfer.status, canTransfer(back)], ['Cancelled', true])
  const expired = { ...sent, transfer: { ...sent.transfer, status: 'Expired' as const } }
  assert.equal(transferring(expired), false)
  assert.equal(sendAgain(expired, DAY).transfer.status, 'Invitation sent')
  const theirs = { ...sent, transfer: { ...sent.transfer, status: 'Completed' as const } }
  assert.deepEqual([isOwn(theirs), canTransfer(theirs)], [false, false])
})

test('every hand-over status has a meaning and a place in the steps', () => {
  const account = quillmark().accounts.find((one) => one.name === 'Northgate Cycles')!
  assert.deepEqual(transferSteps(account, plain), [], 'nothing to follow before it starts')
  for (const status of Object.keys(TRANSFER_MEANING) as (keyof typeof TRANSFER_MEANING)[]) {
    if (status === 'Not started') continue
    const steps = transferSteps({ ...account, transfer: { status, to: 'x@shop.example', on: DAY } }, plain)
    assert.equal(steps.length, 4, status)
    assert.equal(steps.filter((step) => step.state === 'current' || step.state === 'stopped').length, status === 'Completed' ? 0 : 1, status)
  }
})

/* ── The partner's own company ── */

test('a payout needs six things, and says which are missing', () => {
  assert.deepEqual(payoutGaps(quillmark().details), [])
  assert.deepEqual(payoutGaps({ ...quillmark().details, taxNumber: ' ' }), ['tax number'])
  assert.deepEqual(payoutGaps(seedRecord('dovetide', TODAY).details), ['address', 'city', 'tax number', 'bank account'])
  assert.deepEqual(Object.keys(detailsProblems({ ...quillmark().details, email: 'x', bankEnding: '123456' })), ['email', 'bankEnding'])
})

test('a role sees a page before it changes it, and loses the rest with it', () => {
  assert.deepEqual(setPermission([], 'themes', 'create', true), ['themes.view', 'themes.create'])
  assert.deepEqual(setPermission(['themes.view', 'themes.create', 'team.view'], 'themes', 'view', false), ['team.view'])
  assert.deepEqual(setPermission(['themes.view', 'themes.create'], 'themes', 'create', false), ['themes.view'])
})

test('a role offers only the pages a partner has', () => {
  const ids = (id: string) => areasFor(company(id)).map((area) => area.id)
  assert.equal(ids('pennant-rye').includes('apps'), false)
  assert.equal(ids('dovetide').includes('referrals'), false)
  const developer = quillmark().roles.find((role) => role.id === 'developer')!
  assert.deepEqual(roleOpens(developer, company('quillmark')), ['Home', 'My apps', 'Themes', 'Sandbox accounts'])
  assert.match(roleProblems({ id: '', name: 'super ADMIN', can: ['team.view'] }, []).name!, /already/)
  assert.deepEqual(Object.keys(roleProblems({ id: '', name: '', can: [] }, [])), ['name', 'can'])
})

test("a role in today's portal leaves out what is new", () => {
  const [developer, sales] = quillmark().roles
  assert.deepEqual(roleOpens(developer!, company('quillmark'), true), ['Home', 'Themes', 'Sandbox accounts'])
  assert.deepEqual(roleOpens(sales!, company('quillmark'), true), ['Home', 'Referrals', 'Activity'])
  assert.deepEqual(areasFor(company('quillmark')).filter((area) => !areasFor(company('quillmark'), true).includes(area)).map((area) => area.label), ['My apps', 'Agency profile', 'Earnings and figures'])
})

test('a team keeps one super admin, and nobody is in it twice', () => {
  const { team, roles } = quillmark()
  assert.equal(isLastAdmin(team, 'm1'), true)
  assert.equal(isLastAdmin([...team, { ...team[1]!, id: 'm9', admin: true }], 'm1'), false)
  assert.equal(isLastAdmin([...team, { ...team[1]!, id: 'm9', admin: true, status: 'Invited' }], 'm1'), true, 'somebody invited cannot let people in yet')
  assert.deepEqual(Object.keys(memberProblems(blankMember(), team)), ['name', 'email', 'roles'])
  assert.match(memberProblems({ name: 'X', email: 'THEO@quillmark.example', admin: true, roles: [] }, team).email!, /already/)
  assert.deepEqual([rolesText(team[0]!, roles), rolesText(team[2]!, roles), rolesText({ admin: false, roles: ['gone'] }, roles)], ['Super admin', 'Developer, Sales', 'No role'])
})

test('documents are papers of a sensible size', () => {
  assert.equal(documentProblem({ name: 'Tax form.PDF', size: 1000 }), '')
  assert.match(documentProblem({ name: 'run.exe', size: 1 }), /PDF/)
  assert.match(documentProblem({ name: 'scan.png', size: 11 * 1024 * 1024 }), /10 MB/)
})

test('a first agreement opens the portal, and a newer one does not close it', () => {
  const first = seedRecord('dovetide', TODAY).agreement
  assert.equal(agreementSigned(first), false)
  assert.deepEqual(signAgreement(first, ' ', DAY), first)
  const signed = signAgreement(first, ' Saoirse Quill ', DAY)
  assert.deepEqual([agreementSigned(signed), signed[0]!.signedBy, agreementToSign(signed)], [true, 'Saoirse Quill', undefined])
  const newer = seedRecord('fennimoor', TODAY).agreement
  assert.deepEqual([agreementSigned(newer), agreementToSign(newer)!.version], [true, 2])
})

/* ── Applying ── */

test('an application names every field it needs, and a business applies once', () => {
  assert.deepEqual(Object.keys(applicationProblems(blankApplication(), [])), ['types', 'regions', 'industries', 'name', 'email', 'business', 'country', 'address', 'city', 'website', 'terms'])
  const [first] = seedApplications(TODAY)
  assert.deepEqual(applicationProblems(first!, []), {})
  assert.match(applicationProblems(first!, ['GABLE & MAIN']).business!, /already/)
})

test('an approved applicant starts at the first tier with its details filled in and the agreement it accepted', () => {
  const application = { ...newApplication(seedApplications(TODAY)[2]!, DAY), status: 'Approved' as const }
  assert.deepEqual([applicantCompany(application).tier, applicantCompany(application).look.initials], ['Select', 'TC'])
  const record = applicantRecord(application)
  assert.deepEqual([record.details.city, record.team[0]!.admin, record.agreement, record.profile?.status], ['Brisbane QLD 4000', true, [{ version: 1, issued: DAY, signedOn: DAY, signedBy: 'Keira Tan' }], 'Draft'])
  const own = applicantRecord({ ...application, ownTerms: { commission: 0.1, months: null } })
  assert.deepEqual([agreementSigned(own.agreement), own.agreement[0]!.terms], [false, { commission: 0.1, months: null }], 'terms of its own wait for its yes')
  const book = { ...newBook(), applications: [application], companyId: application.id, changed: { [application.id]: record } }
  assert.equal(isPortalBook(JSON.parse(JSON.stringify(book))), true)
  assert.equal(isPortalBook({ ...book, applications: [{ ...application, status: 'Waiting' }] }), false, 'nobody signs in before they are approved')
})

/* ── The referral link ── */

test('a campaign has a name that fits in an address', () => {
  assert.equal(campaignProblem('spring-webinar', []), '')
  assert.match(campaignProblem('Spring Webinar', []), /lowercase/)
  assert.match(campaignProblem('spring', [{ name: 'spring', created: DAY }]), /already/)
  assert.equal(referralPath('quillmark-labs', 'spring'), '/get-started?ref=quillmark-labs&campaign=spring')
})

test('whoever fills in the form becomes a referral that says where it came from', () => {
  assert.deepEqual(Object.keys(leadProblems(blankLead())), ['name', 'email', 'company', 'website', 'size'])
  const lead = { ...blankLead(), name: 'Maya Osei', email: 'maya@shop.example', company: 'Shop', website: 'https://shop.example/about', size: '11–50 people', needs: 'A new store' }
  const referral = leadToReferral('R-9001', lead, LINK, DAY)
  assert.deepEqual([referral.website, referral.stage, referral.via, referral.products], ['shop.example', 'Submitted', LINK, []])
  assert.equal(referral.note, '11–50 people. A new store')
})

/* ── Menu, activity, funnel ── */

test("today's pages leave out what is new", () => {
  const titles = (id: string, today: boolean) => pagesFor(company(id), today).map((page) => page.title)
  assert.deepEqual(titles('quillmark', true), ['Home', 'Themes', 'Referrals', 'Sandbox accounts', 'Team', 'Settings', 'Developer docs'])
  assert.deepEqual(titles('quillmark', false).filter((title) => !titles('quillmark', true).includes(title)), ['My apps', 'Agency profile', 'Earnings', 'Merchant accounts'])
  assert.equal(pageAt('/partners/themes/502')!.title, 'Themes')
  assert.equal(NEW_ROUTES.includes('PartnerThemes'), false)
})

/** The portal's routes with the guard the app has, and two places beside it. */
const routed = () => {
  const component = {}
  return createRouter({ history: createMemoryHistory(), routes: [
    { path: PORTAL_ROUTE, component, beforeEnter: enterPortal, children: [
      { path: '', name: 'PartnerHome', component }, { path: 'referrals', name: 'PartnerReferrals', component }, { path: 'themes/:themeId', name: 'PartnerTheme', component }, { path: 'apps/:appId', name: 'PartnerApp', component },
    ] },
    { path: '/partner-admin', component },
  ] })
}
/** Where an address or a name ends up, from outside the portal. */
const ends = async (to: RouteLocationRaw) => { const router = routed(); await router.push('/partner-admin'); await router.push(to); return router.currentRoute.value }

test('each of the two portals has an address of its own, and a link by a page’s name stays in the one it is in', async () => {
  const router = routed()
  const home = () => router.resolve({ name: 'PartnerHome' }).path
  await router.push('/partners-today/themes/502?tab=files')
  assert.equal(router.currentRoute.value.name, 'PartnerTheme')
  assert.equal(home(), TODAY_HOME)
  assert.equal(router.resolve({ params: { today: '' }, query: router.currentRoute.value.query }).fullPath, '/partners/themes/502?tab=files', 'the same page in the new portal')
  await router.push('/partners/themes/502')
  assert.equal(home(), PORTAL_HOME)
  await router.push('/partner-admin')
  assert.equal(home(), PORTAL_HOME, 'from anywhere else it is the new one')
})

test('a page is one place, however it is reached: by address, by name or in capitals', async () => {
  const byAddress = await ends('/partners/referrals')
  for (const to of [{ name: 'PartnerReferrals' }, '/Partners/referrals', '/partners/referrals?view=future']) {
    const { path, params } = await ends(to)
    assert.deepEqual([path, params], [byAddress.path, byAddress.params], JSON.stringify(to))
  }
  assert.equal((await ends('/Partners-Today?open=1')).fullPath, '/partners-today?open=1')
  const router = routed()
  await router.push('/partner-admin')
  await router.push({ name: 'PartnerHome' })
  assert.ok(await router.push('/partners'), 'the page you are on is no second step for Back')
  router.back()
  await new Promise((done) => setTimeout(done))
  assert.equal(router.currentRoute.value.path, '/partner-admin', 'and Back leaves the portal')
})

test('a page today’s portal does not have opens its Home, from an old link too', async () => {
  for (const to of ['/partners-today/apps/1042', '/partners/apps/1042?view=today']) assert.equal((await ends(to)).path, TODAY_HOME, to)
  assert.equal((await ends('/partners/apps/1042')).name, 'PartnerApp')
})

test('the menu of today’s portal leads to its own pages, each known as the same page', () => {
  const routes = (today: boolean) => partnerMenu(company('quillmark'), today).groups.map((group) => group.singleRoute!)
  assert.ok(routes(true).every((path) => path === TODAY_HOME || path.startsWith(`${TODAY_HOME}/`)))
  assert.ok(routes(false).every((path) => !path.startsWith(TODAY_HOME)))
  assert.deepEqual(routes(true).map((path) => pageAt(path)!.title), pagesFor(company('quillmark'), true).map((page) => page.title))
  assert.equal(partnerMenu(company('quillmark'), true).homeRoute, TODAY_HOME)
  assert.equal(pageAt('/partners-today/themes/502')!.title, 'Themes')
})

test('a link from when both had one address still opens the portal it asked for', async () => {
  for (const [to, where] of [
    ['/partners?view=today', '/partners-today'], ['/partners/referrals?view=today&open=R-1022#top', '/partners-today/referrals?open=R-1022#top'],
    ['/partners-today/referrals?view=future', '/partners/referrals'], ['/Partners?view=today', '/partners-today'], ['/partners/referrals', '/partners/referrals'],
  ] as const) assert.equal((await ends(to)).fullPath, where, to)
})

test('activity is the newest of everything, once each', () => {
  for (const { id } of ALL_PARTNERS) {
    const news = activityOf(seedRecord(id, TODAY))
    assert.deepEqual(news.map((one) => one.date), news.map((one) => one.date).sort().reverse(), id)
    assert.equal(new Set(news.map((one) => one.id)).size, news.length, id)
    assert.equal(news.some((one) => /undefined/.test(one.text)), false, id)
  }
  assert.equal(activityOf(quillmark()).some((one) => one.text === 'Fable & Fern Toys came through your autumn-webinar link'), true)
})

test('the app funnel counts who got at least that far', () => {
  const apps = ALL_PARTNERS.flatMap((one) => seedRecord(one.id, TODAY).apps)
  const steps = appFunnel(apps)
  assert.deepEqual(steps.map((step) => step.stage), ['Sent', 'Tested', 'Approved', 'Live'])
  steps.slice(1).forEach((step, index) => assert.equal(step.count <= steps[index]!.count, true, step.stage))
  assert.equal(steps[0]!.count, apps.filter((one) => one.status !== 'Draft').length)
  assert.equal(steps[3]!.count, apps.filter((one) => one.status === 'Live' || one.frozen?.from === 'Live').length)
})

/* ── Help ── */

const context = (id: string) => {
  const record = seedRecord(id, TODAY)
  return { company: company(id), record, statements: statementsFor(record, TODAY, () => termsOf(company(id))), tasks: partnerTasks(record), now: TODAY, day: plain, money: (amount: number) => `$${Math.round(amount)}` }
}
const said = (question: string, id = 'quillmark') => helpAnswer(question, context(id))

test('help names the record a question is about', () => {
  assert.match(said('What does Fitline Sizes need?').text, /2 changes[\s\S]*Escape key/)
  assert.match(said('is slotwise live?').text, /live.*159 stores/)
  assert.match(said('how is Quayside doing').text, /1\.3\.0 is being tried/)
  assert.match(said('Any news on Northgate Cycles?').text, /in talks/)
  assert.match(said('did the merchant take the Juniper Row Florist account?').text, /invitation sent/)
  assert.equal(said('What does Fitline Sizes need?').links[0]!.to.params!.appId, '1046')
})

test('help says what a frozen app needs, also when the question does not name it', () => {
  for (const question of ['Why is my app frozen?', 'How do I get my app back in the app store?', 'My app stopped working']) {
    assert.match(said(question, 'ternbridge').text, /Maropost froze Askwell Chat[\s\S]*What has to change[\s\S]*Fix it, then tell Maropost/, question)
    assert.doesNotMatch(said(question).text, /froze/, 'none of this partner’s apps is frozen')
  }
  assert.equal(said('Can I talk to a person about my frozen app?', 'ternbridge').person, true)
})

test('help knows that a partner is suspended, whatever it is asked about', () => {
  const away = suspend(seedRecord('quillmark', TODAY), { why: 'It copied orders.', fix: 'Delete the copies.', stops: true, urgent: false }, '2027-01-02')
  const ask = (question: string, record = away) => helpAnswer(question, { ...context('quillmark'), record }).text
  for (const question of ['Why do my apps not work?', 'How long does it take until we are active?', 'When are my apps back?', 'Our apps are gone from the store', 'why am I suspended']) {
    assert.match(ask(question), /Maropost suspended Quillmark Labs[\s\S]*They have stopped for the stores[\s\S]*Fix it, then tell Maropost/, question)
  }
  for (const [question, wants] of [
    ['Why is my payout stopped?', /^Your payouts wait while you are suspended/], ['When is my money back?', /^Your payouts wait/], ['Why does my referral link not work?', /^You cannot refer anybody while you are suspended/],
    ['How many of our customers are active?', /^49 active customers/], ['How many customers are active?', /^49 active customers/], ['The sandbox key does not work', /sandbox key/],
  ] as const) assert.match(ask(question), wants, question)
  for (const question of ['How do I hand over a store?', 'Can I create a sandbox account?', 'how do I send a theme', 'How does an app get approved?']) assert.match(ask(question), /^You can .* again once you are active\./, question)
  assert.match(ask('Are we in the directory?'), /^Merchants do not see you in the directory until you are active again\./)
  assert.match(ask('How many active customers do we have?'), /active customers/, 'not about being active')
  assert.match(ask('What is missing for my payout?'), /^Your payouts wait while you are suspended/)
  for (const question of ['How do I hand over a store?', 'Are we in the directory?']) assert.doesNotMatch(said(question).text, /active/, question)
})

test('help speaks of a frozen app when one is to come back, and of the terms themselves', () => {
  for (const question of ['When is my app back?', 'Why does my app not work?', 'How do I get my app back?', 'Is my app back yet?', 'Will my app come back?', 'How long until my app is back?', 'Why is my app offline?', 'Why is my app not in the app store?', 'Why isn’t my app live?']) {
    assert.match(said(question, 'ternbridge').text, /Maropost froze Askwell Chat/, question)
  }
  for (const question of ['My referral link does not work', 'Why does my key not work?', 'When will I hear back about my payout?', 'When is my money back?', 'Our theme does not work', 'My sandbox account does not work', 'My webhook does not work', 'How do I send my app back with the changes?']) {
    assert.doesNotMatch(said(question, 'ternbridge').text, /Maropost froze/, question)
  }
  const offered = seedRecord('pennant-rye', TODAY)
  const record = { ...offered, agreement: offerTerms(offered.agreement, { commission: 0.15, months: null }, '2027-01-02') }
  for (const question of ['What are my terms?', 'What changes with the new agreement?']) {
    assert.match(helpAnswer(question, { ...context('pennant-rye'), record }).text, /Version 2 .* waits for your signature[\s\S]*Commission: 15% as long as they stay\. Now 10% for 12 months[\s\S]*from the month you sign, December 2026/, question)
  }
  assert.match(said('What are my terms?', 'pennant-rye').text, /agreement is signed[\s\S]*you earn 10%/)
})

test('help answers from the partner’s own figures', () => {
  assert.match(said('When is my next payout?').text, /2027-01-15/)
  assert.match(said('when do I get paid', 'dovetide').text, /Still missing: address, city, tax number, bank account/)
  assert.match(said('how much did I earn?').text, /from your apps and .* in commission/)
  assert.doesNotMatch(said('how much did I earn?', 'pennant-rye').text, /apps/)
  assert.match(said('What tier am I?').text, /Premier, tier 3 of 4/)
  assert.match(said('How do I come first in the directory?').text, /Highest tier first[\s\S]*After a search: best match first/)
  assert.doesNotMatch(said('Am I listed in the directory?').text, /Highest tier/)
  assert.match(said('what share does maropost keep').text, /At Premier you earn 20%[\s\S]*You keep all of the first \$1 million[\s\S]*90% after that/)
  assert.match(said('What should I do next?').text, /Fitline Sizes needs changes/)
  assert.match(said('where do I sign', 'dovetide').text, /waits for your signature/)
})

test('help hands over to a person when it does not know, and never answers with a gap', () => {
  assert.equal(said('what is the weather in Oslo').person, true)
  assert.equal(said('can I talk to a person').person, true)
  for (const { id } of ALL_PARTNERS) {
    for (const question of [...helpQuestions(context(id)), 'how do I hand over a store', 'my profile', 'themes', 'api docs', 'invite a colleague', 'keys', 'thanks', 'hi']) {
      const answer = said(question, id)
      assert.equal(answer.text.length > 0, true, `${id}: ${question}`)
      assert.doesNotMatch(answer.text, /undefined|null|NaN/, `${id}: ${question}`)
    }
  }
})

test('an applicant never gets the ID of a partner that is there, whose name can be longer', () => {
  const form = { ...blankApplication(), business: ' Quillmark ' }
  assert.equal(newApplication(form, DAY).id, 'quillmark')
  assert.equal(newApplication(form, DAY, ['quillmark', 'quillmark-2']).id, 'quillmark-3')
})

test('the help chat says no more than the pages do', () => {
  const tier = (id: string, own?: { commission: number; months: null }) => helpAnswer('What does the next tier give me?', { ...context(id), own }).text
  assert.doesNotMatch(tier('quillmark'), /Your part of app sales/, 'it is the same at every tier')
  assert.match(tier('fennimoor'), /Commission on customers you bring: 20%/)
  assert.doesNotMatch(tier('fennimoor', { commission: 0.15, months: null }), /Commission on customers/, 'no tier changes what it agreed on for itself')
  const waited = { ...seedRecord('quillmark', TODAY), paused: [{ from: '2000-01-01', until: localDateKey(TODAY) }] }
  assert.match(helpAnswer('When is my next payout?', { ...context('quillmark'), record: waited, statements: statementsFor(waited, TODAY, () => termsOf(company('quillmark'))) }).text, /for 1\d months/, 'what waited goes out on one day')
  const away = suspend(seedRecord('quillmark', TODAY), { why: 'It copied orders.', fix: 'Delete them.', stops: true, urgent: false }, localDateKey(TODAY))
  const asked = (question: string) => helpAnswer(question, { ...context('quillmark'), record: away }).text
  assert.match(asked('is slotwise live?'), /Slotwise Delivery has stopped for the 159 stores that have it, until you are active again/)
  assert.match(asked('how many stores have my apps?'), /481 installs in all[\s\S]*Giftwell Notes: 322 stores, stopped/)
})
