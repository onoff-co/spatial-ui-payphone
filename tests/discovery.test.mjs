import test from 'node:test'
import assert from 'node:assert/strict'
import { mockCatalog, prioritize, readProductIds } from '../src/discovery.ts'

test('search normalizes queries and combines category, memory and sort', () => {
  assert.deepEqual(mockCatalog.search({ term: 'ＰＡＹＰＨＯＮＥ  １６형' }).map(({ id }) => id), ['form-16'])
  assert.deepEqual(mockCatalog.search({ category: 'tablet', memory: '8', display: 'compact' }).map(({ id }) => id), ['slate-12'])
  assert.deepEqual(mockCatalog.search({ sort: 'light' }).map(({ id }) => id), ['slate-10','slate-12','core-s','air-13','form-16','forge-tower'])
})
test('purpose rules match only gaming-capable sample models and discard unknown devices', () => {
  assert.deepEqual(mockCatalog.search({ purpose: 'gaming' }).map(({ id }) => id), ['form-16','forge-tower'])
  assert.deepEqual(mockCatalog.search({ purpose: 'creative' }).map(({ id }) => id), ['form-16', 'slate-12','forge-tower'])
  assert.deepEqual(readProductIds('["bad","air-13","air-13"]'), ['air-13'])
  assert.deepEqual(prioritize(['a','b','c'], 'b', 2), ['b','a'])
})

