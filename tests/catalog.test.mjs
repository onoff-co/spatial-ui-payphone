import test from 'node:test'
import assert from 'node:assert/strict'
import { products, categories, filterProducts, toggleComparison, updateCart, decodeCart, formatQuantity } from '../src/catalog.ts'

test('catalog categories partition products and only use example specifications', () => {
  const laptops = filterProducts('laptop')
  const tablets = filterProducts('tablet')
  assert.equal(categories.length, 4)
  assert.deepEqual(filterProducts('all'), products)
  assert.equal(laptops.length + tablets.length + filterProducts("desktop").length, products.length)
  assert.ok(laptops.every((product) => product.category === 'laptop'))
  assert.ok(tablets.every((product) => product.category === 'tablet'))
  assert.ok(products.every((product) => product.options.length >= 2))
  assert.ok(products.every((product) => !Object.hasOwn(product, 'price')))
})

test('comparison toggles selection and rejects invalid ids and a fifth product', () => {
  const ids = products.map(({ id }) => id)
  const selection = ids.slice(0, 3)
  assert.deepEqual(toggleComparison(selection, ids[3]), ids.slice(0, 4))
  assert.equal(toggleComparison(selection, 'missing'), selection)
  assert.deepEqual(toggleComparison(ids.slice(0, 4), ids[4]), ids.slice(0, 4))
  assert.deepEqual(toggleComparison(selection, ids[1]), [ids[0], ids[2]])
  assert.deepEqual(toggleComparison([], ids[0]), [ids[0]])
})

test('demo cart keeps variants separate and handles limits and removal', () => {
  const [product] = products
  const [first, second] = product.options
  const cart = updateCart(updateCart([], product.id, first, 1), product.id, second, 1)
  const many = updateCart(cart, product.id, first, 100)
  assert.deepEqual(cart.map(({ quantity }) => quantity), [1, 1])
  assert.deepEqual(many.map(({ quantity }) => quantity), [9, 1])
  assert.deepEqual(updateCart(cart, product.id, first, -1), [cart[1]])
  assert.equal(updateCart(cart, product.id, 'invalid', 1), cart)
  assert.equal(updateCart(cart, product.id, first, 0.5), cart)
  assert.equal(formatQuantity(cart), 2)
})

test('saved demo carts recover from malformed or outdated records', () => {
  const [product] = products
  const valid = updateCart([], product.id, product.options[0], 2)
  assert.deepEqual(decodeCart('bad json'), [])
  assert.deepEqual(decodeCart('{"quantity":2}'), [])
  assert.deepEqual(decodeCart(JSON.stringify([null, { ...valid[0], option: 'obsolete' }, ...valid, ...valid])), valid)
  assert.deepEqual(decodeCart(undefined), [])
})


