// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ArithmeticLesson } from '../src/components/lessons/ArithmeticLesson.tsx'
import { stub } from './domStubs.mjs'

const active = () => document.querySelector('[data-slide][data-active="true"]')

test('dragging the progress bar follows the finger in both directions without an extra page swipe', async () => {
  await setup()
  await problem()
  const progress = screen.getByRole('navigation', { name: /台本の進み具合/ })
  stub(progress, 'getBoundingClientRect', () => ({ left: 0, width: 300 }))
  stub(Element.prototype, 'setPointerCapture', () => {})
  const firstButton = within(progress).getByRole('button', { name: /2ページ/ })
  fireEvent.pointerDown(firstButton, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: 75,
  })
  fireEvent.pointerMove(progress, { pointerId: 1, clientX: 225 })
  assert.equal(active().dataset.slide, 'count')
  fireEvent.pointerMove(progress, { pointerId: 1, clientX: 125 })
  assert.equal(active().dataset.slide, 'prepare')
  fireEvent.pointerMove(progress, { pointerId: 1, clientX: 400 })
  assert.equal(active().dataset.slide, 'explain')
  fireEvent.pointerUp(progress, { pointerId: 1, clientX: 400 })
  fireEvent.click(firstButton)
  assert.equal(
    active().dataset.slide,
    'explain',
    'release does not click the original page',
  )
  fireEvent.pointerMove(progress, { pointerId: 1, clientX: 75 })
  assert.equal(
    active().dataset.slide,
    'explain',
    'movement after release does nothing',
  )
  fireEvent.pointerDown(progress, {
    pointerId: 2,
    isPrimary: true,
    button: 0,
    clientX: 75,
  })
  assert.equal(active().dataset.slide, 'read')
  fireEvent.pointerCancel(progress, { pointerId: 2 })
  fireEvent.pointerMove(progress, { pointerId: 2, clientX: 225 })
  assert.equal(
    active().dataset.slide,
    'read',
    'cancelled gestures stop switching pages',
  )
})

test('progress bars switch pages and keep back navigation on the selected route', async () => {
  await setup()
  const progress = () =>
    screen.getByRole('navigation', { name: /台本の進み具合/ })
  assert.equal(
    within(progress()).getByRole('button', { name: /2ページ/ }).disabled,
    true,
  )
  await problem()
  fireEvent.click(within(progress()).getByRole('button', { name: /5ページ/ }))
  assert.equal(active().dataset.slide, 'count')
  assert.equal(
    within(progress())
      .getByRole('button', { name: /5ページ/ })
      .getAttribute('aria-current'),
    'step',
  )
  assert.ok(active().textContent.includes('4個残ったね'))
  fireEvent.click(
    screen.getByRole('button', { name: '前のページ', exact: true }),
  )
  await waitFor(() => assert.equal(active()?.dataset.slide, 'combine'))
  fireEvent.click(within(progress()).getByRole('button', { name: /1ページ/ }))
  fireEvent.click(
    within(active()).getByRole('button', { name: 'アプリのおはじきを使う' }),
  )
  fireEvent.click(within(progress()).getByRole('button', { name: /4ページ/ }))
  assert.equal(active().dataset.slide, 'app')
})
async function setup(initial = [7, 3]) {
  stub(window, 'matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }))
  stub(window, 'scrollTo', () => {})
  stub(Element.prototype, 'animate', () => ({
    finished: Promise.resolve(),
    cancel() {},
  }))
  render(
    createElement(RouterProvider, {
      router: createMemoryRouter(
        [
          {
            path: '/lesson',
            loader: () => ({ crumbs: [] }),
            element: createElement(ArithmeticLesson, { mode: 'sub', initial }),
          },
        ],
        { initialEntries: ['/lesson'] },
      ),
    }),
  )
  fireEvent.click(await screen.findByRole('button', { name: '台本をはじめる' }))
  await waitFor(() => assert.equal(active()?.dataset.slide, 'choose'))
}
async function next(id) {
  fireEvent.click(
    screen.getByRole('button', { name: '次のページ', exact: true }),
  )
  await waitFor(() => assert.equal(active()?.dataset.slide, id))
}
async function problem() {
  fireEvent.click(
    within(active()).getByRole('button', { name: '実物のおはじきを使う' }),
  )
  await next('read')
}

test('physical lesson shows the answer on the counting page immediately, then ends', async () => {
  await setup()
  await problem()
  assert.equal(
    within(active()).queryByRole('img'),
    null,
    'first problem does not show bead solution',
  )
  assert.ok(active().textContent.includes('7から3を引くと、いくつかな？'))
  assert.ok(!active().textContent.includes('4個'))
  await next('prepare')
  assert.ok(active().textContent.includes('おはじきを7個並べてみよう！'))
  await next('combine')
  await next('count')
  assert.ok(active().textContent.includes('お子さんの答えを待ちましょう'))
  assert.equal(
    within(active()).queryByRole('button', { name: '答えを確認する' }),
    null,
  )
  assert.ok(
    active().textContent.includes('4個残ったね！ だから7−3＝4になるんだね！'),
  )
  await next('explain')
  const hints = within(active())
    .getByText('説明が難しいときの声かけ')
    .closest('details')
  assert.equal(hints.open, false)
  fireEvent.click(
    within(active()).getByRole('button', { name: '理解できた・学習を終える' }),
  )
  await screen.findByRole('button', { name: '台本をはじめる' })
  assert.equal(document.querySelector('[data-script-running]'), null)
})

test('problem proceeds to bead preparation without response choices and can go back', async () => {
  await setup()
  await problem()
  assert.equal(
    within(active()).queryByRole('button', { name: '答えられた' }),
    null,
  )
  assert.equal(
    within(active()).queryByRole('button', { name: '分からない' }),
    null,
  )
  await next('prepare')
  fireEvent.click(
    screen.getByRole('button', { name: '前のページ', exact: true }),
  )
  await waitFor(() => assert.equal(active()?.dataset.slide, 'read'))
  await next('prepare')
})

test('zero subtraction keeps a natural instruction and reveals zero remaining correctly', async () => {
  await setup([0, 0])
  await problem()
  await next('prepare')
  await next('combine')
  assert.ok(active().textContent.includes('何も取らずに'))
  await next('count')
  assert.ok(active().textContent.includes('0個残ったね'))
})

test('app beads still move and return to the combined counting page', async () => {
  await setup([2, 1])
  stub(Element.prototype, 'getBoundingClientRect', () => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 1000,
    bottom: 1000,
    width: 1000,
    height: 1000,
  }))
  stub(Element.prototype, 'getAnimations', () => [])
  stub(Element.prototype, 'setPointerCapture', () => {})
  fireEvent.click(
    within(active()).getByRole('button', { name: 'アプリのおはじきを使う' }),
  )
  await next('read')
  await next('prepare')
  await next('app')
  fireEvent.click(
    within(active()).getByRole('button', { name: /おはじき画面を開く/ }),
  )
  const dialog = active().querySelector('dialog[open]')
  assert.ok(dialog)
  const bead = within(dialog).getByRole('button', { name: '1こめのおはじき' })
  fireEvent.pointerDown(bead, { pointerId: 1, button: 0, clientX: 0 })
  fireEvent.pointerUp(bead, { pointerId: 1, clientX: 600 })
  const review = await within(dialog).findByRole(
    'button',
    { name: /答えを確認する/ },
    { timeout: 2500 },
  )
  fireEvent.click(review)
  await waitFor(() => assert.equal(active()?.dataset.slide, 'count'))
  assert.ok(active().textContent.includes('1個残ったね'))
  await next('explain')
})
