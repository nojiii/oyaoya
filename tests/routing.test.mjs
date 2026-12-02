import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'

test('all published units navigate directly to preparation and old unit URLs still work', async () => {
  const { loadGroup, loadGroupPage, loadProblem } =
    await import('../src/pages/loaders.ts')
  const { curriculum } = await import('../src/curriculum.ts')
  const { default: ProblemDetail } =
    await import('../src/pages/ProblemDetail.tsx')
  let checked = 0
  for (const grade of curriculum)
    for (const subject of grade.children ?? []) {
      const parentPath = `${grade.slug}/${subject.slug}`
      const links = loadGroup(parentPath).groups
      for (const unit of subject.children ?? []) {
        if (unit.problems?.length !== 1 || unit.children?.length) continue
        const id = unit.problems[0]
        const target = `/problems/${id}`
        assert.equal(links.find((link) => link.name === unit.name)?.url, target)
        const redirect = loadGroupPage(`${parentPath}/${unit.slug}`)
        assert.equal(redirect.headers.get('Location'), target)
        const router = createMemoryRouter(
          [
            {
              path: '/problems/:problemId',
              loader: ({ params }) => loadProblem(params.problemId),
              element: createElement(ProblemDetail),
            },
            {
              path: '*',
              loader: ({ params }) => loadGroupPage(params['*']),
              element: createElement('p', null, 'unit list'),
            },
          ],
          { initialEntries: [`/${parentPath}`] },
        )
        try {
          await router.navigate(`/${parentPath}/${unit.slug}`)
          assert.equal(router.state.location.pathname, target)
          assert.equal(router.state.errors, null)
          const html = renderToString(createElement(RouterProvider, { router }))
          assert.ok(
            html.includes(
              id === 'subtraction-within-10'
                ? 'おはじきで引き算をまなぼう'
                : 'この学習でやること',
            ),
            unit.name,
          )
          assert.ok(html.includes('はじめる'), unit.name)
          assert.ok(!html.includes('問題をえらんでください'), unit.name)
          assert.ok(
            !loadProblem(id).crumbs.some((crumb) =>
              crumb.url.endsWith(`/${unit.slug}`),
            ),
          )
          checked++
        } finally {
          router.dispose()
        }
      }
    }
  assert.ok(checked >= 1, `checked ${checked} units`)
  assert.equal(loadGroupPage('grade-1/math').lesson, null)
  assert.equal(loadGroupPage('grade-2').lesson, null)
})
