import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  advanceSubtraction as act,
  restoreSubtractionProgress,
  subtractionPages,
  canAdvanceSubtraction,
  checkOnlySubtractionProgress,
} from '../src/components/lessons/subtractionFlowState.ts'

function reading(route = 'physical') {
  const selected = act(restoreSubtractionProgress(null), {
    type: 'choose',
    route,
  })
  return act(selected, { type: 'next' })
}

test('page jumps require a method and cannot enter pages from the other route', () => {
  const initial = restoreSubtractionProgress(null)
  assert.deepEqual(act(initial, { type: 'jump', page: 'read' }), initial)
  for (const route of ['physical', 'app']) {
    const state = reading(route)
    assert.equal(act(state, { type: 'jump', page: 'count' }).page, 'count')
    assert.deepEqual(
      act(state, { type: 'jump', page: route === 'app' ? 'combine' : 'app' }),
      state,
    )
  }
})

test('method selection is required and reading proceeds directly to preparation', () => {
  const initial = restoreSubtractionProgress(null)
  assert.equal(initial.page, 'choose')
  assert.deepEqual(act(initial, { type: 'next' }), initial)
  assert.deepEqual(act(initial, { type: 'back' }), initial)
  const read = reading()
  assert.equal(read.page, 'read')
  assert.equal(act(read, { type: 'next' }).page, 'prepare')
  assert.equal(act(read, { type: 'back' }).page, 'choose')
})

test('both hands-on routes can advance from counting without a reveal action', () => {
  for (const route of ['physical', 'app']) {
    let state = reading(route)
    assert.equal(subtractionPages(state).length, 6)
    state = act(state, { type: 'next' })
    assert.equal(state.page, 'prepare')
    state = act(state, { type: 'next' })
    assert.equal(state.page, route === 'app' ? 'app' : 'combine')
    if (route === 'app') {
      assert.deepEqual(act(state, { type: 'next' }), state)
      state = act(state, { type: 'app-status', complete: true })
    }
    state = act(state, { type: 'next' })
    assert.equal(state.page, 'count')
    assert.equal(canAdvanceSubtraction(state), true)
    assert.equal(
      restoreSubtractionProgress(JSON.stringify(state)).answerShown,
      false,
    )
    state = act(state, { type: 'next' })
    assert.equal(state.page, 'explain')
    assert.equal(act(state, { type: 'review' }).page, 'prepare')
    state = act(state, { type: 'back' })
    assert.equal(state.page, 'count')
    assert.equal(state.answerShown, false)
  }
})

test('check-only starts with an unanswered problem and can review through method selection', () => {
  let state = { ...checkOnlySubtractionProgress }
  assert.deepEqual(subtractionPages(state), ['check', 'explain'])
  assert.deepEqual(act(state, { type: 'next' }), state)
  state = act(act(state, { type: 'reveal' }), { type: 'next' })
  assert.equal(state.page, 'explain')
  assert.equal(act(state, { type: 'review' }).page, 'choose')
  assert.equal(act(state, { type: 'restart' }).page, 'choose')
  assert.equal(restoreSubtractionProgress('{broken').page, 'choose')
})
