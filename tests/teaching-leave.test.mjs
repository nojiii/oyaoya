// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createElement, StrictMode } from 'react'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { TeachingScript } from '../src/components/script/TeachingScript.tsx'
import './domStubs.mjs'

// 台本を開いたまま、ブラウザの戻るで単元一覧へ戻り、同じ単元をもう一度開く
test('leaving the script with the browser back button opens the preparation next time', async () => {
  const started = 'teaching-started:/lesson'
  const progress = 'teaching-progress:/lesson:もんだいを読もう'
  sessionStorage.setItem(started, 'true')
  sessionStorage.setItem(
    progress,
    JSON.stringify([
      { turn: 0, beat: 0 },
      { turn: 1, beat: 0 },
    ]),
  )
  // 使い方のページは出さない
  localStorage.setItem('oyaoya:script-guide:v2', 'done')
  const router = createMemoryRouter(
    [
      { path: '/units', element: createElement('h1', null, '単元一覧') },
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
    { initialEntries: ['/units', '/lesson'] },
  )
  // 開発中と同じく StrictMode で描く（部品を一度外して付け直しても、台本を開いたままにする）
  render(
    createElement(StrictMode, null, createElement(RouterProvider, { router })),
  )
  await screen.findByRole('region', { name: '声かけの台本' })
  assert.equal(sessionStorage.getItem(started), 'true')

  await act(() => router.navigate(-1))
  await screen.findByRole('heading', { name: '単元一覧' })
  assert.equal(sessionStorage.getItem(started), 'false')

  // 同じ単元をもう一度開くと、準備の画面から。続きへ戻るボタンは出さない
  await act(() => router.navigate('/lesson'))
  await screen.findByRole('button', { name: '台本をはじめる' })
  assert.equal(
    screen.queryByRole('button', { name: '途中から台本にもどる' }),
    null,
  )
  assert.equal(screen.queryByRole('region', { name: '声かけの台本' }), null)
})
