import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createDemoApi } from '../server/demo-api.mjs'
import { quoteDemo, seedVariants } from '../src/demoCommerce.ts'

test('quote calculates integer KRW from server SKU, discount and shipping', () => {
  const quote = quoteDemo([{ id:'form-16',option:'512 GB',quantity:2 }], seedVariants(), 'delivery', 'SHOWROOM')
  assert.ok(quote?.discount > 0)
  assert.equal(quote.total, quote.subtotal - quote.discount + quote.shipping)
  assert.equal(quoteDemo([{ id:'form-16',option:'missing',quantity:2 }],seedVariants(),'delivery',''), null)
})

test('local API enforces session ownership, inventory, duplicate keys, admin access and returns', async () => {
  const key = 'local-test-only-88'
  const api = createDemoApi({ file:':memory:', adminKey:key })
  const origin = 'http://127.0.0.1:5173'
  const session = () => {
    let cookie = ''
    return async (path, body) => {
      const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
      req.method = body === undefined ? 'GET' : 'POST'
      req.url = '/api/demo'+path
      req.headers = { host:'127.0.0.1:5173',cookie,...(body === undefined ? {} : { origin, 'content-type':'application/json' }) }
      req.socket = { remoteAddress:'127.0.0.1' }
      return new Promise((resolve,reject) => {
        let status = 0
        const res = { setHeader(name,value) { if (name.toLowerCase() === 'set-cookie') cookie = value.split(';')[0] },
          writeHead(code) { status=code }, end(value) { resolve([status, JSON.parse(value)]) } }
        api.handler(req,res).catch(reject)
      })
    }
  }
  try {
    const shopper = session(), admin = session(), other = session()
    assert.equal((await shopper('/state'))[0], 200)
    assert.equal((await admin('/admin'))[0], 403)
    assert.equal((await admin('/admin/unlock', { key:'wrong' }))[0], 403)
    assert.equal((await admin('/admin/unlock', { key }))[0], 200)
    const items = [{ id:'form-16', option:'512 GB', quantity:1 }]
    const checkout = { items, delivery:'delivery', payment:'test-card', address:'studio', consent:true, nonce:'test-order-847364665', coupon:'SHOWROOM' }
    assert.equal((await shopper('/orders',{ ...checkout, consent:false }))[0], 400)
    assert.equal((await shopper('/orders',{ ...checkout, payment:'test-decline' }))[0], 402)
    const original = await shopper('/orders', { ...checkout, total:1 })
    assert.equal(original[0],201)
    const order = original[1].order
    assert.ok(order.quote.total > 1)
    const replay = await shopper('/orders', checkout)
    assert.equal(replay[1].order.id,order.id)
    assert.equal((await other('/orders/'+order.id+'/action',{action:'cancel'}))[0], 404)
    assert.equal((await shopper('/orders/'+order.id+'/action',{action:'ship'}))[0], 400)
    assert.equal((await admin('/admin/orders/'+order.id+'/action',{action:'ship'}))[0], 200)
    assert.equal((await admin('/admin/orders/'+order.id+'/action',{action:'deliver'}))[0], 200)
    assert.equal((await other('/reviews',{orderId:order.id,productId:'form-16',rating:4,remark:'편한 화면 구성'}))[0], 404)
    const [status, created] = await shopper('/reviews',{orderId:order.id,productId:'form-16',rating:4,remark:'편한 화면 구성'})
    assert.equal(status,201)
    assert.equal((await admin('/admin/reviews/'+created.id+'/action',{action:'approve'}))[0],200)
    assert.equal((await shopper('/orders/'+order.id+'/action',{action:'return',reason:'변심'}))[0], 200)
    assert.equal((await admin('/admin/orders/'+order.id+'/action',{action:'refund'}))[0], 200)
    const [, state] = await shopper('/state')
    assert.equal(state.orders[0].status,'refunded')
    assert.equal(state.orders[0].refunded,state.orders[0].quote.total)
    assert.ok(state.reviews.some(({ id }) => id === created.id))
    await admin('/admin/lock',{})
    assert.equal((await admin('/admin'))[0],403)
  } finally {
    api.close()
  }
})


