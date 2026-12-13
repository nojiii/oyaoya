// @vitest-environment happy-dom
import { test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { TeachingScript } from '../src/components/script/TeachingScript.tsx'
import { LessonSlides } from '../src/components/script/LessonSlides.tsx'
import { stub, stubAnimations } from './domStubs.mjs'

// 台本は、横にスワイプした直後（0.4秒以内）のクリックをボタンに届けない。
// まだ一度もスワイプしていないときは、ページを開いてすぐのクリックでも届けることを確かめる。
// クリックの時刻（timeStamp）は、ページを開いてからのミリ秒。ここでは開いて0.1秒後に押したことにする
// （テストを動かすマシンの速さで結果が変わらないように、時刻を決めて押す）
function clickSoonAfterOpening(element) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'timeStamp', { value: 100 })
  fireEvent(element, event)
}

test('paged scripts take a tap right after the page opens, before any swipe', () => {
  // 使い方のページは出さない
  localStorage.setItem('oyaoya:script-guide:v2', 'done')
  const choose = vi.fn()
  render(
    createElement(LessonSlides, {
      label: 'テストの台本',
      slides: [
        {
          id: 'a',
          title: 'ページA',
          stage: createElement('p', null, 'ステージ'),
          content: createElement(
            'button',
            { type: 'button', onClick: choose },
            '方法を選ぶ',
          ),
        },
      ],
      currentId: 'a',
      totalKnown: true,
      canNext: true,
      onNext() {},
      onBack() {},
    }),
  )

  clickSoonAfterOpening(screen.getByRole('button', { name: '方法を選ぶ' }))
  assert.equal(choose.mock.calls.length, 1)
})

test('the one-page-at-a-time script takes a tap right after the page opens, before any swipe', async () => {
  // ページを送る動きは、すぐに終わったことにする
  stubAnimations()
  stub(Element.prototype, 'animate', () => ({
    finished: Promise.resolve(),
    cancel() {},
  }))
  sessionStorage.setItem('teaching-started:/lesson', 'true')
  const router = createMemoryRouter(
    [
      {
        path: '/lesson',
        loader: () => ({ crumbs: [] }),
        element: createElement(TeachingScript, {
          prepare: { goal: '', materials: [], steps: [], point: '' },
          question: { say: 'もんだいを読もう' },
          turns: [{ say: 'つぎの声かけ' }],
        }),
      },
    ],
    { initialEntries: ['/lesson'] },
  )
  render(createElement(RouterProvider, { router }))
  await screen.findByRole('region', { name: '声かけの台本' })

  // 使い方のページの「はじめる」で、台本の最初のページへ進む
  clickSoonAfterOpening(screen.getByRole('button', { name: 'はじめる' }))
  await waitFor(() =>
    assert.equal(
      screen
        .getByRole('img', { name: /^台本の進み具合/ })
        .getAttribute('aria-label'),
      '台本の進み具合 1 / 3ページ',
    ),
  )
})
