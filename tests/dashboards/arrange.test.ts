// Where a dashboard's cards go when one is dropped, or moved from its menu.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GRID_COLUMNS, dropCard, moveCard, readingOrder, settle } from '../../src/stores/dashboards/arrange.ts'
import type { Placed } from '../../src/stores/dashboards/arrange.ts'

const card = (i: string, x: number, y: number, w = 3, h = 3): Placed => ({ i, x, y, w, h })
const at = (cards: readonly Placed[]) => Object.fromEntries(cards.map(({ i, x, y }) => [i, [x, y]]))
const ids = (cards: readonly Placed[]) => readingOrder(cards).map(({ i }) => i)

/** Four figures over a wide chart and a narrow one, over a table. */
const BOARD = [
  card('a', 0, 0), card('b', 3, 0), card('c', 6, 0), card('d', 9, 0),
  card('wide', 0, 3, 8, 7), card('narrow', 8, 3, 4, 7),
  card('table', 0, 10, 12, 6),
]

function assertTidy(cards: readonly Placed[], label: string) {
  for (const one of cards) {
    assert.ok(one.x >= 0 && one.x + one.w <= GRID_COLUMNS && one.y >= 0, `${label}: ${one.i} is off the grid`)
    for (const other of cards) {
      if (one === other) continue
      assert.ok(one.x + one.w <= other.x || other.x + other.w <= one.x || one.y + one.h <= other.y || other.y + other.h <= one.y, `${label}: ${one.i} covers ${other.i}`)
    }
  }
  assert.deepEqual(at(settle(cards)), at(cards), `${label}: settled`)
}

test('a figure dropped on another changes places with it, and nobody else moves', () => {
  const still = { c: [6, 0], d: [9, 0], wide: [0, 3], narrow: [8, 3], table: [0, 10] }
  assert.deepEqual(at(dropCard(BOARD, 'a', 3, 0)), { ...still, a: [3, 0], b: [0, 0] })
  assert.deepEqual(at(dropCard(BOARD, 'b', 0, 0)), { ...still, a: [3, 0], b: [0, 0] })
  // Two places along, and a hand that stops a column short or a row low.
  assert.deepEqual(at(dropCard(BOARD, 'a', 6, 0)), { ...at(BOARD), a: [6, 0], c: [0, 0] })
  assert.deepEqual(at(dropCard(BOARD, 'a', 2, 0)), at(dropCard(BOARD, 'a', 3, 0)))
  assert.deepEqual(at(dropCard(BOARD, 'a', 4, 1)), at(dropCard(BOARD, 'a', 3, 0)))
})

test('a card put back where it was changes nothing', () => {
  for (const { i, x, y } of BOARD) assert.deepEqual(at(dropCard(BOARD, i, x, y)), at(BOARD), i)
})

test('dropped anywhere on the board, a card overlaps nothing and leaves no gap', () => {
  for (const held of BOARD) {
    for (let x = 0; x + held.w <= GRID_COLUMNS; x += 1) {
      for (let y = 0; y <= 18; y += 1) {
        const next = dropCard(BOARD, held.i, x, y)
        assert.deepEqual([...ids(next)].sort(), [...ids(BOARD)].sort())
        assertTidy(next, `${held.i} at ${x},${y}`)
      }
    }
  }
})

test('a figure dropped on the top of a chart goes in above it', () => {
  const next = at(dropCard(BOARD, 'd', 0, 3))
  assert.deepEqual(next.d, [0, 3])
  assert.deepEqual(next.wide, [0, 6])
})

test('a card moves one place earlier or later, and not past either end', () => {
  assert.deepEqual(ids(moveCard(BOARD, 'b', -1)!), ['b', 'a', 'c', 'd', 'wide', 'narrow', 'table'])
  assert.deepEqual(ids(moveCard(BOARD, 'b', 1)!), ['a', 'c', 'b', 'd', 'wide', 'narrow', 'table'])
  assert.deepEqual(ids(moveCard(BOARD, 'narrow', -1)!), ['a', 'b', 'c', 'd', 'narrow', 'wide', 'table'])
  assert.deepEqual(ids(moveCard(BOARD, 'wide', 1)!), ['a', 'b', 'c', 'd', 'narrow', 'wide', 'table'])
  assert.equal(moveCard(BOARD, 'a', -1), null)
  assert.equal(moveCard(BOARD, 'table', 1), null)
  assert.equal(moveCard(BOARD, 'gone', 1), null)
})

test('every card can be moved both ways, whatever its neighbours', () => {
  const boards = {
    board: BOARD,
    // The Overview's first rows: a banner, four figures, two lists, a dial beside a wide list.
    overview: [
      card('banner', 0, 0, 12, 1), card('k1', 0, 1), card('k2', 3, 1), card('k3', 6, 1), card('k4', 9, 1),
      card('l1', 0, 4, 6, 9), card('l2', 6, 4, 6, 9), card('dial', 0, 13, 5, 7), card('list', 5, 13, 7, 7),
      card('m1', 0, 20), card('m2', 3, 20), card('m3', 6, 20), card('m4', 9, 20), card('t', 0, 23, 8, 8), card('u', 8, 23, 4, 8),
    ],
    // Service: a figure over nothing, beside a taller chart.
    service: [card('n', 0, 0), card('o', 3, 0), card('p', 6, 0), card('q', 9, 0), card('volume', 0, 3, 8, 7), card('rate', 8, 3, 4, 3), card('ch', 0, 10, 6, 7), card('ty', 6, 10, 6, 7), card('rec', 0, 17, 12, 7)],
    // A last row that is not full.
    ragged: [card('a', 0, 0), card('b', 3, 0), card('c', 0, 3, 5, 4), card('d', 5, 0, 4, 4)],
  }
  for (const [name, seed] of Object.entries(boards)) {
    const board = settle(seed)
    const order = ids(board)
    order.forEach((id, place) => {
      for (const by of [-1, 1] as const) {
        const next = moveCard(board, id, by)
        if (place + by < 0 || place + by >= order.length) { assert.equal(next, null); continue }
        assert.ok(next, `${name}: ${id} cannot move by ${by}`)
        assertTidy(next, `${name}: ${id} by ${by}`)
        assert.ok((ids(next).indexOf(id) - place) * by > 0, `${name}: ${id} by ${by}`)
      }
    })
  }
})
