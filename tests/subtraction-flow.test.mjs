import { test } from 'vitest'
import assert from 'node:assert/strict'
import { arithmetic } from '../src/problems/arithmetic.ts'
import { subtractionCheck } from '../src/components/lessons/SubtractionFlow.tsx'

test('all subtraction pairs and follow-up problems stay within ten, including zero', () => {
  for (let a = 0; a <= 10; a++) {
    for (let b = 0; b <= a; b++) {
      assert.equal(arithmetic('sub', a, b).answer, a - b)
      const [c, d] = subtractionCheck(a, b)
      assert.notDeepEqual([c, d], [a, b])
      assert.equal(arithmetic('sub', c, d).answer, c - d)
    }
  }
  assert.throws(() => arithmetic('sub', 11, 1))
  assert.throws(() => arithmetic('sub', 3, 4))
})
