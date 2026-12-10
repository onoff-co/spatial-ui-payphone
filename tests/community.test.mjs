import assert from 'node:assert/strict'
import test from 'node:test'
import { communityCategories, communityQuestions, findCommunityQuestions } from '../src/communityData.ts'
import { parseRoute } from '../src/spatial.ts'

test('community route and Q&A collection are complete', () => {
  assert.deepEqual(parseRoute('/community'), { kind: 'community' })
  assert.equal(communityQuestions.length, 20)
  assert.equal(new Set(communityQuestions.map(({ id }) => id)).size, 20)
  assert.ok(communityQuestions.every(({ category, question, answer }) =>
    communityCategories.includes(category) && question.trim() && answer.trim()))
})

test('community category and text search combine', () => {
  assert.equal(findCommunityQuestions('전체', '').length, 20)
  assert.ok(findCommunityQuestions('장바구니', '').every(({ category }) => category === '장바구니'))
  assert.deepEqual(findCommunityQuestions('상세·비교', '4개').map(({ id }) => id), ['compare-limit'])
  assert.deepEqual(findCommunityQuestions('계정·이용', '4개'), [])
})
