// A journey's steps: what each asks for, and where one can go.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const { catalogByKind, fieldError, makeNode, nameTrigger } = await import('@/stores/journeyFlowData')
const { addNodeAfter, buildSegments, canMoveStep, flowValidation, swapWithNext } = await import('@/composables/useFlowTree')

/** Trigger, email, SMS, then a yes/no split with two steps under Yes and none under No, then two steps and End. */
const flow = () => [
  makeNode({ id: 'start', kind: 'new-subscription', children: ['email'] }),
  makeNode({ id: 'email', kind: 'send-email', children: ['sms'], config: { subject: 'Hello' } }),
  makeNode({ id: 'sms', kind: 'send-sms', children: ['split'] }),
  makeNode({ id: 'split', kind: 'yes-no', children: ['yes1', 'join1'] }),
  makeNode({ id: 'yes1', kind: 'send-email', children: ['yes2'] }),
  makeNode({ id: 'yes2', kind: 'send-sms', children: ['join1'] }),
  makeNode({ id: 'join1', kind: 'send-email', children: ['join2'] }),
  makeNode({ id: 'join2', kind: 'send-sms', children: ['end'] }),
  makeNode({ id: 'end', kind: 'end' }),
]
type Flow = ReturnType<typeof flow>
const run = (nodes: Flow) => buildSegments(nodes).map((seg) => seg.node.id)
const yes = (nodes: Flow) => buildSegments(nodes).find((seg) => seg.branches)!.branches![0]!.segments.map((seg) => seg.node.id)

test('two steps change places and keep their setup', () => {
  const nodes = flow()
  swapWithNext(nodes, 'email')
  assert.deepEqual(run(nodes), ['start', 'sms', 'email', 'split', 'join1', 'join2', 'end'])
  assert.deepEqual(nodes.find((n) => n.id === 'email')!.config, { subject: 'Hello' })
  swapWithNext(nodes, 'sms')
  assert.deepEqual(nodes, flow())
})

test('a branch keeps its steps, and the step both branches lead to moves for both', () => {
  const nodes = flow()
  swapWithNext(nodes, 'yes1')
  assert.deepEqual(yes(nodes), ['yes2', 'yes1'])
  swapWithNext(nodes, 'join1')
  assert.deepEqual(run(nodes), ['start', 'email', 'sms', 'split', 'join2', 'join1', 'end'])
  assert.deepEqual(yes(nodes), ['yes2', 'yes1'])
  assert.equal(nodes.find((n) => n.id === 'split')!.children[1], 'join2')
})

test('no step passes the trigger, a split or the End', () => {
  const nodes = flow()
  const segments = buildSegments(nodes)
  const moves = segments.map((seg, at) => [seg.node.id, canMoveStep(segments, at, -1), canMoveStep(segments, at, 1)])
  assert.deepEqual(moves, [
    ['start', false, false], ['email', false, true], ['sms', true, false], ['split', false, false],
    ['join1', false, true], ['join2', true, false], ['end', false, false],
  ])
  for (const id of ['start', 'sms', 'split', 'join2', 'end', 'nothing']) swapWithNext(nodes, id)
  assert.deepEqual(nodes, flow())
})

test('a step added at an End goes in before it, for everything that led there', () => {
  const nodes = [
    makeNode({ id: 'start', kind: 'new-subscription', children: ['split'] }),
    makeNode({ id: 'split', kind: 'yes-no', children: ['yes', 'end'] }),
    makeNode({ id: 'yes', kind: 'send-email', children: ['end'] }),
    makeNode({ id: 'end', kind: 'end' }),
  ]
  const sms = addNodeAfter(nodes, 'end', catalogByKind['send-sms']!)
  assert.deepEqual(run(nodes), ['start', 'split', sms.id, 'end'])
  assert.deepEqual(yes(nodes), ['yes'])
  assert.deepEqual(nodes.find((n) => n.id === 'end')!.children, [])
  const split = addNodeAfter(nodes, 'end', catalogByKind['yes-no']!)
  assert.deepEqual(split.children, ['end', 'end'])
  assert.deepEqual(run(nodes), ['start', 'split', sms.id, split.id, 'end'])
})

test('a second End is not added at an End, nor just before one', () => {
  const nodes = [
    makeNode({ id: 'start', kind: 'new-subscription', children: ['split'] }),
    makeNode({ id: 'split', kind: 'yes-no', children: ['yes', 'end'] }),
    makeNode({ id: 'yes', kind: 'send-email' }),
    makeNode({ id: 'end', kind: 'end' }),
  ]
  assert.equal(addNodeAfter(nodes, 'end', catalogByKind['end']!).id, 'end')
  assert.equal(addNodeAfter(nodes, 'split', catalogByKind['end']!, 1).id, 'end')
  assert.equal(nodes.length, 4)
  // A branch that stops without one still gets it.
  const own = addNodeAfter(nodes, 'yes', catalogByKind['end']!)
  assert.deepEqual(nodes.find((n) => n.id === 'yes')!.children, [own.id])
  // An End put before steps says they never run.
  addNodeAfter(nodes, 'start', catalogByKind['end']!)
  assert.equal(flowValidation(nodes).filter((i) => i.message.includes('never run')).length, 1)
})

test('a delay is never less than nothing', () => {
  for (const field of catalogByKind['delay']!.fields) {
    assert.equal(fieldError(field, '-5'), 'Enter 0 or more.', field.key)
    assert.equal(fieldError(field, '0'), '')
    assert.equal(fieldError(field, 3), '')
  }
})

test('Product Purchased asks for products only while it is not for all of them', () => {
  const products = catalogByKind['product-purchased']!.fields.find((f) => f.key === 'products')!
  assert.equal(fieldError(products, [], { allProducts: false }), 'Select Products is required')
  assert.equal(fieldError(products, [], { allProducts: true }), '')
  assert.equal(fieldError(products, ['Helmet'], { allProducts: false }), '')
})

test('a trigger set up under its starting name is called what it is; a name the merchant gave stays', () => {
  const trigger = (patch: object) => makeNode({ id: 't', kind: 'new-subscription', title: 'Choose a trigger', subtitle: 'Click to configure when contacts enter', ...patch })
  const named = (patch: object) => {
    const node = trigger(patch)
    nameTrigger(node)
    return [node.title, node.subtitle]
  }
  assert.deepEqual(named({}), ['New Subscription', 'Contact joins a list'])
  assert.deepEqual(named({ configured: false }), ['Choose a trigger', 'Click to configure when contacts enter'])
  assert.deepEqual(named({ title: 'Joined the club' }), ['Joined the club', 'Click to configure when contacts enter'])
  assert.deepEqual(named({ subtitle: 'Newsletter' }), ['New Subscription', 'Newsletter'])
})
