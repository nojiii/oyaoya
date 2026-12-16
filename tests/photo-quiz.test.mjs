import { expect, test } from 'vitest'
import { photoQuestions } from '../src/pages/photoQuestions.ts'

test.each(['ノートパソコン', 'ボトル', 'りんご', 'どんぐり'])(
  '%sの名前、特徴、会話の順に3問出す',
  (name) => {
    const questions = photoQuestions(name)
    expect(questions).toHaveLength(3)
    expect(questions[0].note).toBe(name)
    expect(questions[1].question).toContain(name)
    expect(questions[1].note).toBeTruthy()
    expect(questions[2].question).toContain(name)
    expect(questions[2].note).toMatch(/？$/)
  },
)

test('手入力の水筒には飲み物の説明を添える', () => {
  expect(photoQuestions('水筒')[1].note).toContain('おみず')
})
