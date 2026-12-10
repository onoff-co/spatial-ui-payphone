import test from 'node:test'
import assert from 'node:assert/strict'
import { parseRoute, filterByUse, startOrder, readOrders, cancelOrder, readProfile, readComparison, resolveAppPath } from '../src/spatial.ts'

test('filter URLs retain the GitHub Pages base path', () => {
  assert.equal(resolveAppPath('/search?q=Form', '/spatial-ui-payphone/'), '/spatial-ui-payphone/search?q=Form')
  assert.equal(resolveAppPath('/laptops', '/'), '/laptops')
})

test('each page has a stable link and bad paths are not silently rerouted', () => {
  assert.deepEqual(parseRoute(''), { kind: 'home' })
  assert.deepEqual(parseRoute('#/laptops'), { kind: 'catalog', category: 'laptop' })
  assert.deepEqual(parseRoute('#/tablets'), { kind: 'catalog', category: 'tablet' })
  assert.deepEqual(parseRoute('#/product/slate-12'), { kind: 'product', id: 'slate-12' })
  for (const kind of ['compare', 'cart', 'checkout', 'account']) assert.deepEqual(parseRoute('#/' + kind), { kind })
  assert.deepEqual(parseRoute('#/product/unknown'), { kind: 'not-found' })
})

test('purpose filters never mix incompatible product types', () => {
  assert.deepEqual(filterByUse('laptop', '이동 및 문서 작업').map((product) => product.id), ['air-13'])
  assert.deepEqual(filterByUse('tablet', '이동 및 문서 작업'), [])
  assert.equal(filterByUse('tablet', '').length, 2)
})

test('demo checkout rejects invalid selections and creates a cancelable local record from valid items', () => {
  const items = [{ id: 'form-16', option: '1 TB', quantity: 2 }]
  const now = '2026-12-08T02:30:00.000Z'
  assert.equal(startOrder([], 'delivery', 'test-card', 'PP-DEMO', now), null)
  assert.equal(startOrder(items, 'unknown', 'test-card', 'PP-DEMO', now), null)
  assert.equal(startOrder(items, 'pickup', 'credit-card', 'PP-DEMO', now), null)
  const order = startOrder(items, 'pickup', 'test-card', 'PP-DEMO', now)
  assert.equal(order.status, 'placed')
  assert.equal(order.items[0].quantity, 2)
  assert.notEqual(order.items[0], items[0])
  assert.equal(cancelOrder([order], 'PP-DEMO')[0].status, 'cancelled')
  assert.equal(order.status, 'placed')
  assert.deepEqual(readOrders(JSON.stringify([order, order, { ...order, id: 'BAD', items: [] }])), [order])
  assert.deepEqual(readOrders('broken JSON'), [])
})

test('preference readers handle untrusted saved data', () => {
  assert.deepEqual(readComparison('["slate-12","bad","slate-12","air-13","form-16","slate-10"]'), ['slate-12','air-13','form-16','slate-10'])
  assert.equal(readProfile('member'), 'member')
  assert.equal(readProfile('{bad}'), 'guest')
})


test('demo gateway models failure without clearing cart or accepting real credentials', async () => {
  const { demoPaymentAdapter, cartLineKey } = await import('../src/spatial.ts')
  assert.equal(demoPaymentAdapter.simulate('test-card'), 'accepted')
  assert.equal(demoPaymentAdapter.simulate('test-decline'), 'declined')
  assert.equal(demoPaymentAdapter.simulate('payment-token'), 'unavailable')
  assert.equal(cartLineKey({ id: 'form-16', option: '1 TB' }), 'form-16:1 TB')
})
