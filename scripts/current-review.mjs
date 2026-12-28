// Repeatable December walkthrough. A new document resets the visit; follow links inside a flow.
// Run against a local Vite server only: node scripts/current-review.mjs http://localhost:5180 [--screens]
import assert from 'node:assert/strict'
import { launchPage, settle } from './qa-lib.mjs'

const base = new URL(process.argv[2] ?? 'http://localhost:5180')
assert.ok(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname))
const { browser, page } = await launchPage()
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', msg => {
  if (msg.type() === 'error' || msg.text().includes('[Vue warn]')) errors.push(msg.text().slice(0, 300))
})
await page.route('**/*', route => {
  const request = route.request()
  if (request.method() !== 'GET') {
    errors.push(`Unexpected ${request.method()}`)
    return route.abort()
  }
  if (new URL(request.url()).origin !== base.origin) return route.fulfill({ status: 204 })
  return route.continue()
})

const journeys = '/accounts/2000290/journeys'
const go = path => page.goto(`${base.origin}/current${path}`)
const button = (name, root = page) => root.getByRole('button', { name, exact: true })
const link = name => page.getByRole('link', { name, exact: true })
const dialog = page.locator('.v-dialog.v-overlay--active')
const field = label => page.locator(`.v-text-field:has(label:has-text("${label}")) input`).first()
const tile = name => page.locator(`[data-step-name="${name}"] .cur-step__tile`).first()
const cart = 'Abandoned cart campaign created for the shop: storefront'
const row = name => page.locator('tbody tr').filter({ has: link(name) })
const option = slug => page.locator(`[data-template="${slug}"]`)
const lines = page.locator('.cur-canvas__in')

async function closeDialog() {
  await button('Close', dialog).click()
  await page.locator('.mp-dialog__card').waitFor({ state: 'hidden' })
}

async function exitBuilder() {
  await button('Exit').click()
  await button('Ok', dialog).click()
  await link('New Journey').waitFor()
}

async function manualJourney() {
  await go(journeys)
  await link(cart).click()
  await tile('Email 1').dblclick()
  const original = await field('Subject').inputValue()
  assert.ok(original)
  await field('Subject').fill('Your basket is waiting')
  await button('Save', dialog).click()
  await button('Save as Draft').click()
  await exitBuilder()
  await page.locator('.cur-filter-select').click()
  await page.locator('.v-overlay--active .v-list-item', { hasText: 'Draft' }).click()
  await link(cart).waitFor()
  assert.equal(await page.locator('tbody tr').count(), 2)
  assert.equal(await row(cart).getByText('3', { exact: true }).count(), 1)
  await link(cart).click()
  await tile('Email 1').press('Enter')
  assert.equal(await field('Subject').inputValue(), 'Your basket is waiting')
  await field('Subject').fill('Uncommitted change')
  await button('Save', dialog).click()
  await button('Clear').click()
  await button('Cancel', dialog).click()
  assert.equal(await lines.count(), 2)
  await button('Clear').click()
  await button('Delete', dialog).click()
  assert.equal(await lines.count(), 0)
  await button('Exit').click()
  await button('Cancel', dialog).click()
  await exitBuilder()
  await link(cart).click()
  await tile('Email 1').dblclick()
  assert.equal(await field('Subject').inputValue(), 'Your basket is waiting')
  await closeDialog()
  assert.ok(await tile('Email 1').evaluate(el => el === document.activeElement))
  await exitBuilder()
  await link('Test1').click()
  await button('Save').click()
  await page.getByText('Journey is incomplete.', { exact: true }).waitFor()
  await button('Save as Draft').click()
  await exitBuilder()
  await link('New Journey').click()
  await button('Build with AI').click()
  await field('Journey Name').fill('Welcome series')
  assert.match(page.url(), /scratch\?buildWithAI=true$/)
  assert.ok(await button('Create').isDisabled())
  await link('Cancel').click()
  await option('scratch').waitFor()
  console.log('Journey: draft, working copy, cancel, empty state and AI boundary passed')
}

async function scratch() {
  await option('scratch').press('Enter')
  await field('Journey Name').fill('☀')
  assert.ok(await button('Create').isDisabled())
  await field('Journey Name').fill('December welcome')
  await button('Create').click()
  const palette = page.locator('aside[aria-label="Journey items"]')
  for (const name of ['Abandoned Cart', 'Send Email', 'End']) await button(name, palette).press('Enter')
  await tile('End').press('ArrowDown')
  await button('Connect from Abandoned Cart').press('Space')
  await tile('Email 1').press('Space')
  await button('Connect from Email 1').click()
  await tile('End').click()
  assert.equal(await lines.count(), 2)
  await button('Save', page.locator('.cur-builder__actions')).click()
  await exitBuilder()
  const actions = name => row(name).locator('[aria-label^="Journey actions"]').click()
  await actions('December welcome')
  await page.getByText('Edit Journey Settings', { exact: true }).click()
  await field('Journey Name').fill('January welcome')
  await button('Update').click()
  await actions('January welcome')
  await page.getByText('Duplicate Journey', { exact: true }).click()
  await link('January welcome (copy)').click()
  await tile('Email 1').dblclick()
  await button('Detach', dialog).click()
  assert.equal(await lines.count(), 0)
  await tile('Email 1').click()
  await button('Copy Email 1').click()
  await button('Remove Email 1').click()
  await button('Save as Draft').click()
  await exitBuilder()
  await link('January welcome').click()
  await tile('Email 1').waitFor()
  assert.equal(await lines.count(), 2)
  await visit('/accounts/2002172/journeys/5/builder')
  await page.locator('a[href="/current/accounts/2002172/journeys/new"]').waitFor()
  assert.equal(await link('January welcome').count(), 0)
  await visit(`${journeys}/5/builder`)
  await page.getByRole('heading', { name: 'January welcome' }).waitFor()
  assert.equal(await lines.count(), 2)
  await exitBuilder()
  console.log('Journey: scratch, keyboard placement, connection, update and independent duplicate passed')
}

async function templates() {
  await link('New Journey').click()
  for (const slug of ['welcome', 'abandoned-cart', 'nurture', 'advocacy', 're-engagement', 'lapsed-buyer']) {
    await option(slug).click()
    await dialog.locator('svg[role="img"]').waitFor()
    await closeDialog()
  }
  for (const slug of ['abandoned-cart', 're-engagement']) {
    await option(slug).click()
    await button('Create', dialog).click()
    await field('Journey Name').fill(`December ${slug}`)
    await button('Next').click()
    await button('Back').click()
    assert.equal(await field('Journey Name').inputValue(), `December ${slug}`)
    await button('Next').click()
    assert.ok(await button('Finish').isDisabled())
    await field('From Name').fill('Alex')
    await field('From Email Address').fill('alex@example.com')
    for (const input of await page.locator('.cur-template-setup .v-autocomplete input[role="combobox"]').all()) {
      await input.click()
      await page.getByRole('option').first().click()
    }
    await button('Finish').click()
    await tile('Email 1').dblclick()
    assert.equal(await field('From Name').inputValue(), 'Alex')
    await closeDialog()
    await button('Save as Draft').click()
    await exitBuilder()
    await link(`December ${slug}`).click()
    await tile('Email 1').waitFor()
    if (slug === 're-engagement') {
      const labels = await page.locator('.cur-canvas__label').allTextContents()
      for (const [label, count] of [['20%', 5], ['Yes', 4], ['No', 4]]) {
        assert.equal(labels.filter(text => text === label).length, count)
      }
    } else assert.equal(await lines.count(), 4)
    await exitBuilder()
    await link('New Journey').click()
  }
  await go(`${journeys}/new/template`)
  await option('welcome').waitFor()
  await go(`${journeys}/9999/builder`)
  await link('New Journey').waitFor()
  assert.equal(await page.locator('tbody tr').count(), 4)
  console.log('Journey: six previews, linear and branching setup, guard and reload reset passed')
}

// Model browser history changes without reloading the app or reading its store. This is
// how we check isolation between accounts, which don't have a replica account switcher.
async function visit(path) {
  await page.evaluate(path => {
    history.pushState(null, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, `/current${path}`)
}

const dock = page.locator('.assistant-dock')
const commerce = '/commerce/2000290/davinci'
const ask = '/davinci/chat'
async function assistant(action) {
  await button('DaVinci').click()
  await page.locator('.assistant-menu-card').getByText(action, { exact: true }).click()
}

async function globalChat() {
  await go('/accounts/2000290/dashboard')
  await page.waitForLoadState('networkidle')
  await assistant('Co-pilot')
  const prompt = dock.getByRole('textbox', { name: 'Message' })
  await prompt.fill('What does a hard bounce mean?')
  await prompt.press('Enter')
  await dock.getByText(/address is invalid/).waitFor()
  await prompt.fill('A follow-up draft')
  await button('Conversations', dock).click()
  await dock.getByRole('textbox', { name: 'Search conversations' }).press('Escape')
  assert.equal(await prompt.inputValue(), 'A follow-up draft')
  await button('Expand to full screen', dock).click()
  await page.waitForURL(`**/current${ask}`)
  const full = page.locator('#current-chat-message')
  assert.equal(await full.inputValue(), 'A follow-up draft')
  assert.match(await page.locator('.ad-frame [role=log]').innerText(), /address is invalid/)
  await page.locator(`a[href="/current${commerce}"]`).first().waitFor({ state: 'attached' })
  await page.evaluate(() => {
    // Keep the machine's clipboard unchanged.
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: text => { window.copied = text } } })
  })
  await button('Copy message').last().click()
  assert.match(await page.evaluate(() => window.copied), /address is invalid/)
  const search = page.locator('.ad-list input[aria-label="Search conversations"]')
  await search.fill('unknown thread')
  await page.getByText('No matching conversations').waitFor()
  await search.fill('')
  await button('New Conversation', page.locator('.ad-frame')).click()
  await button('Start new', dialog).click()
  await page.getByText('How can we help?', { exact: true }).waitFor()
  await full.fill('Find the Summer buyers list')
  await full.press('Enter')
  const newest = page.locator('.ad-row').first()
  await button('Rename', newest).click()
  await page.getByRole('textbox', { name: 'Conversation name' }).fill('Summer lists')
  await button('Save name').click()
  await newest.getByText('Summer lists').waitFor()
  await button('Delete', newest).click()
  assert.equal(await page.locator('.ad-row').count(), 1)
  await page.locator('.ad-list').getByText('Email delivery').click()
  assert.equal(await full.inputValue(), 'A follow-up draft')
  await visit('/accounts/2002172/journeys')
  await link('New Journey').waitFor()
  await assistant('Co-pilot')
  await dock.getByText('How can we help?', { exact: true }).waitFor()
  assert.equal(await prompt.inputValue(), '')
  await button('Close', dock).click()
  assert.ok(await button('DaVinci').evaluate(el => el === document.activeElement))
  await visit(journeys)
  await page.locator(`a[href="/current${journeys}/new"]`).waitFor()
  await assistant('Ask DaVinci')
  assert.equal(await full.inputValue(), 'A follow-up draft')
  console.log('DaVinci: dock, expansion, copy, search, new thread, focus and account isolation passed')
}

async function commerceChat() {
  await page.locator(`a[href="/current${commerce}"]`).first().click()
  const cards = page.locator('.dv-group .mp-option-card')
  await cards.first().waitFor()
  assert.equal(await cards.count(), 6)
  assert.doesNotMatch(await page.locator('.dv-list').innerText(), /Summer buyers/)
  const titles = await cards.locator('.mp-option-card__title').allTextContents()
  assert.ok(titles.includes('Top 10 products by revenue in last 30 days'))
  for (const title of titles) {
    await cards.filter({ hasText: title }).click()
    await page.locator('.dv-thread [aria-label="Da Vinci"]').waitFor()
    assert.match(page.url(), /davinci\/conversations\/\d+$/)
    assert.ok((await page.locator('.dv-thread').innerText()).includes(title))
    assert.ok((await page.locator('.dv-row').first().innerText()).includes(title))
    await button('New Conversation', page.locator('.dv-list')).click()
    await cards.first().waitFor()
  }
  const search = page.locator('.dv-list input')
  await search.fill('Customer churn')
  await page.locator('.dv-row').first().click()
  // Both routes have a composer. Wait for the selected thread before sending a follow-up.
  await page.locator('.dv-thread [aria-label="Da Vinci"]').first().waitFor()
  const field = page.locator('.dv-composer textarea[aria-label]')
  await field.fill('Compare this month')
  await field.press('Shift+Enter')
  assert.match(await field.inputValue(), /\n$/)
  await field.fill('Compare this month to last month')
  await field.press('Enter')
  await page.locator('.dv-thread [aria-label="Da Vinci"]').nth(1).waitFor()
  await page.locator(`a[href="/current${commerce}/dashboard"]`).first().click()
  await page.getByText('No chart data available', { exact: true }).waitFor()
  assert.ok(await button('New Analysis').isDisabled())
  assert.equal(await page.locator('.dv-plot').count(), 4)
  assert.deepEqual((await page.locator('.dv-analysis .v-chip').allTextContents()).map(t => t.trim()).sort(), ['bar', 'doughnut', 'line', 'pie'])
  await assistant('Ask DaVinci')
  assert.equal(await page.locator('#current-chat-message').inputValue(), 'A follow-up draft')
  console.log('Commerce: separate history, six presets, follow-up, charts and no-data state passed')
}

async function createChatbot(capture) {
  const drawer = page.locator('.mp-drawer-wrapper:not([inert])')
  const name = drawer.getByPlaceholder('e.g. Johny Style Store')
  const create = button('Create & customize', drawer)
  await button('Create New Chatbot').click()
  await name.fill('   ')
  assert.ok(await create.isDisabled())
  await name.fill('Harbour Goods')
  assert.ok(await create.isEnabled())
  await button('Cancel', drawer).click()
  await drawer.waitFor({ state: 'hidden' })
  assert.equal(await page.getByText('Harbour Goods', { exact: true }).count(), 0)

  await button('Create New Chatbot').click()
  assert.equal(await name.inputValue(), '')
  await name.fill('Harbour Goods')
  await drawer.getByPlaceholder('https://mystore.com').fill('https://harbour.example.com')
  if (capture) await capture('chatbot-create', '.mp-drawer-wrapper:not([inert])')
  await create.click()
  await page.waitForURL(/\/current\/accounts\/2000290\/chatbot\/\d+$/)
  await page.locator('.cb__nav-item[aria-current=true]').getByText('Appearance').waitFor()
  await page.locator('#cb-preview').waitFor()
  if (capture) await capture('chatbot-builder', '#cb-preview')
}

async function adjacentAI() {
  await go('/accounts/2000290/segments/next-gen')
  const drawer = page.locator('.mp-drawer-wrapper')
  const rule = drawer.locator('.cur-ai__describe input[role=combobox]')
  await drawer.getByText(/^0\s*\/\s*1000$/).waitFor()
  for (const name of ['Generate', 'Preview Rule']) assert.ok(await button(name, drawer).isDisabled())
  await button('Segment Prompts').click()
  const choices = page.getByRole('option')
  await choices.nth(8).waitFor()
  assert.equal(await choices.count(), 9)
  const prompt = 'Subscribers who have clicked more than once in the last 30 days'
  await page.getByRole('option', { name: prompt }).click()
  await drawer.getByText(new RegExp(`^${prompt.length}\\s*/\\s*1000$`)).waitFor()
  await button('Close', drawer).click()
  await button('Build with AI').click()
  await drawer.getByText(/^0\s*\/\s*1000$/).waitFor()
  await rule.fill('a'.repeat(1010))
  await drawer.getByText(/^1000\s*\/\s*1000$/).waitFor()
  await button('Close', drawer).click()
  await page.getByText('DaVinci AI', { exact: true }).click()
  const menu = page.getByRole('menu', { name: 'DaVinci AI menu' })
  await button('Ask DaVinci', menu).waitFor()
  await button('Chatbots', menu).click()
  await page.waitForURL('**/current/davinci/chatbots')
  await page.locator('#chatbots-table tbody tr').first().waitFor()
  await createChatbot()
  const builder = page.url()
  await button('Back to Chatbots').click()
  await page.waitForURL('**/current/davinci/chatbots')
  const bot = page.locator('#chatbots-table tbody tr').filter({ hasText: 'Harbour Goods' })
  await bot.getByText('Inactive', { exact: true }).waitFor()
  await bot.getByText('https://harbour.example.com').click()
  await page.waitForURL(`${builder}?section=knowledge`)
  await page.locator('.cb__nav-item[aria-current=true]').getByText('Knowledge base').waitFor()
  await button('Back to Chatbots').click()
  await link('View 0 conversations for Harbour Goods').click()
  await page.waitForURL(`${builder}/conversations`)
  await page.getByRole('heading', { name: 'No conversations yet' }).waitFor()
  await link('Back').click()
  await page.locator('a[href="/current/accounts/2000290/chatbot/archived"]').click()
  await page.getByRole('heading', { name: 'Archived Chatbots' }).waitFor()
  await link('Back').click()
  await page.waitForURL('**/current/davinci/chatbots')
  await bot.getByText('Harbour Goods', { exact: true }).waitFor()
  console.log('Chatbots: cancel, validation, create, preview, reopen, conversations and archive navigation passed')
  await go('/commerce/2000290/stores/3/themes/vitaheal/builder')
  await page.locator('button:has-text("Image banner")').first().click()
  await button('Edit with Da Vinci').waitFor()
  await page.locator('button:has-text("Add Section")').first().click()
  await page.getByText('Generate with AI', { exact: true }).waitFor()
  console.log('Adjacent AI: nine prompts, counter, reset, account-aware Chatbots and theme entry points passed')
}

// Only in-memory captures from this run can enter the handout. Never read the comparison
// sheet or a directory of screenshots: those may include private UAT material.
async function handout(images) {
  const slides = [
    ['journey', 'A marketer’s journey in Marobase', 'The free-position canvas follows the 16 December reference. The review account could not open Journeys in UAT.'],
    ['email', 'Edit a step, then save the journey', 'Step Save updates the working copy. Save as Draft keeps it in the Draft filter until reload. No email is sent.'],
    ['selection', 'Where Build with AI begins', 'Six templates and scratch setup are available. Build with AI stops at Journey Settings until we can verify what follows Create.'],
    ['popup', 'Ask for help without leaving the canvas', 'Co-pilot opens beside the current task. The email delivery exchange is a fictional example.'],
    ['chat', 'Continue the same conversation', 'Expand keeps the conversation, account and unsent text. The prototype uses local replies and never opens the microphone.'],
    ['commerce', 'Explore store performance separately', 'Commerce has its own history and six example questions. The global conversation stays separate.'],
    ['products', 'Which products brought in the most revenue?', 'The first Commerce example ranks ten fictional products. It does not save an analysis.'],
    ['analytics', 'Review Saved Analytics', 'Open the Dashboard under DaVinci AI independently. The line and bar charts use sample data. New Analysis is unverified.'],
    ['distributions', 'Compare shares by channel and category', 'Doughnut and pie charts use the dashboard widgets. An analysis without a chart shows “No chart data available”.'],
    ['prompts', 'Start a segment from a prompt', 'The drawer offers nine examples. Select one to fill the rule. Preview and generation results have not been verified.'],
    ['chatbots', 'Find a store’s chatbot', 'DaVinci AI opens the future prototype’s Chatbots list. Search by store or URL, filter by status or open a store’s conversations.'],
    ['chatbot-create', 'Create a chatbot', 'Enter a store name and optional URL, then choose Create & customize. This is the target prototype flow, not a verified UAT action.'],
    ['chatbot-builder', 'Customize the widget', 'New chatbots open in Appearance with a live preview. Back to Chatbots returns to the list. Editing an existing chatbot opens Knowledge base.'],
    ['theme', 'Review the theme editing entry point', 'Edit with Da Vinci was visible in section settings. Its result is unverified. Review the visual treatment separately from workflow sign-off.'],
  ]
  const print = await page.context().newPage()
  await print.setContent(`<title>Maropost in Marobase — December leadership review</title>
    <style>
      @page { size: A4 landscape; margin: 0 }
      body { margin: 0; font: 1.25vw/1.4 system-ui }
      section { break-after: page; margin-inline: 5%; padding-top: 2vw }
      header { display: flex; justify-content: space-between; letter-spacing: .08em; text-transform: uppercase }
      h1 { margin: .25em 0; font-size: 2vw }
      img { display: block; width: 100%; margin-top: 1vw }
    </style>
    ${slides.map(([key, title, caption], index) => `<section>
      <header>Maropost in Marobase · 31 Dec 2026 <span>Local prototype · ${index + 1} / ${slides.length}</span></header>
      <h1>${title}</h1>${caption}<img alt="${title}" src="data:image/png;base64,${images[key].toString('base64')}">
    </section>`).join('')}`)
  await print.pdf({ path: 'output/current-app/december-review/Maropost-in-Marobase.pdf', preferCSSPageSize: true })
  await print.close()
}

async function screens() {
  const images = {}
  for (const theme of ['light', 'dark']) {
    await page.evaluate(mode => localStorage.setItem('app-theme-mode', mode), theme)
    for (const width of [1440, 768, 375]) {
      const forReview = width === 1440 && theme === 'light'
      await page.setViewportSize({ width, height: 900 })
      async function capture(name, selector) {
        await page.locator(selector).first().waitFor()
        await settle(page)
        const file = `${name}-${width}-${theme}`
        const path = `output/current-app/december-review/${file}.png`
        const image = await page.screenshot({ path })
        if (forReview) images[name] = image
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
        const clipped = await page.evaluate(() => {
          const nodes = document.querySelectorAll('.ad-composer, .assistant-dock:not([inert]), .dv-plot, .dv-composer, .cur-builder__actions, .mp-dialog__footer')
          return [...nodes].filter(node => {
            const box = node.getBoundingClientRect()
            return box.x < -1 || box.right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1
          }).map(node => node.className)
        })
        if (clipped.length) errors.push(`${file}: ${clipped.join(', ')}`)
      }
      await go(`${journeys}/2/builder`)
      await capture('journey', '.cur-step__tile')
      await tile('Email 1').dblclick()
      await capture('email', '.mp-dialog__footer')
      await closeDialog()
      await assistant('Co-pilot')
      await capture('popup', '#current-dock-message')
      const panel = await dock.boundingBox()
      const frame = await page.locator('.mp-content-frame').boundingBox()
      assert.equal(panel.y, frame.y)
      assert.equal(panel.height, frame.height)
      if (width >= 960) {
        assert.equal(panel.width, 400)
        assert.ok(frame.x + frame.width <= panel.x, `Sidebar overlaps the canvas at ${width}`)
        await button('Save as Draft').click({ trial: true })
        await button('Exit').click({ trial: true })
      } else {
        assert.equal(await dock.getAttribute('aria-modal'), 'true')
        await dock.getByRole('textbox', { name: 'Message' }).press('Escape')
        await button('Exit').click({ trial: true })
        await assistant('Co-pilot')
      }
      await button('Expand to full screen', dock).click()
      await capture('chat', '#current-chat-message')
      await go(commerce)
      await capture('commerce', '.dv-group')
      if (forReview) {
        await page.locator('.dv-group').getByText('Top 10 products by revenue in last 30 days').click()
        await capture('products', '.dv-thread')
      }
      await go(`${commerce}/dashboard`)
      await capture('analytics', '.dv-plot svg')
      await page.locator('.dv-plot').last().scrollIntoViewIfNeeded()
      await capture('distributions', '.dv-plot')
      await go('/accounts/2000290/segments/next-gen')
      await button('Segment Prompts').click()
      await capture('prompts', '[role=option]')
      if (forReview) {
        await go(`${journeys}/new`)
        await capture('selection', '[data-template=welcome]')
        await page.getByText('DaVinci AI', { exact: true }).click()
        await button('Chatbots', page.getByRole('menu', { name: 'DaVinci AI menu' })).click()
        await capture('chatbots', '#chatbots-table tbody tr')
        await createChatbot(capture)
        await go('/commerce/2000290/stores/3/themes/vitaheal/builder')
        await page.locator('button:has-text("Image banner")').first().click()
        await capture('theme', 'button:has-text("Edit with Da Vinci")')
      }
      console.log(`${theme}, ${width}: prototype screens captured`)
    }
  }
  assert.deepEqual(errors, [])
  await handout(images)
}

try {
  await manualJourney()
  await scratch()
  await templates()
  await globalChat()
  await commerceChat()
  await adjacentAI()
  if (process.argv.includes('--screens')) await screens()
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(page.url(), errors, (await page.locator('body').innerText()).slice(-900))
  throw error
} finally {
  await browser.close()
}
