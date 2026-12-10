import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { products } from '../src/catalog.ts'
import { deliveryNotes, demoRemarks, demoTopics, locations, paymentChoices, quoteDemo, requestReasons, seedVariants } from '../src/demoCommerce.ts'

const LOOPBACK = new Set(['::1','127.0.0.1','::ffff:127.0.0.1'])
const SID = 'payphone_demo_sid'
const idFor = (prefix) => prefix + randomBytes(5).toString('hex').toUpperCase()
const digest = (text) => createHash('sha256').update(text).digest('hex')
const json = (row) => JSON.parse(row.payload)
const includes = (items, value) => items.includes(value)

function reply(res, code, payload) {
  res.writeHead(code, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff' })
  res.end(JSON.stringify(payload))
}
function problem(code, message) { return Object.assign(new Error(message), { code }) }
async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw problem(415,'JSON 요청만 처리합니다.')
  let bytes = 0
  const chunks = []
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > 24576) throw problem(413,'요청 크기를 줄여주세요.')
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error()
    return value
  } catch { throw problem(400,'요청 형식을 확인해 주세요.') }
}

export function createDemoApi({ file, adminKey }) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 1500;
    CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, mode TEXT NOT NULL, address TEXT NOT NULL, admin_until INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS variants (sku TEXT PRIMARY KEY, id TEXT NOT NULL, option TEXT NOT NULL, price INTEGER NOT NULL, stock INTEGER NOT NULL, active INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES sessions(sid), nonce TEXT NOT NULL, payload TEXT NOT NULL, UNIQUE(owner,nonce));
    CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES sessions(sid), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES sessions(sid), order_id TEXT NOT NULL REFERENCES orders(id), product_id TEXT NOT NULL, payload TEXT NOT NULL, UNIQUE(order_id,product_id));
    CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), featured TEXT NOT NULL, notice TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (event INTEGER PRIMARY KEY, action TEXT NOT NULL, target TEXT NOT NULL, created TEXT NOT NULL);
    INSERT OR IGNORE INTO settings(id,featured,notice) VALUES(1,'','');
  `)
  const command = (sql) => db.prepare(sql)
  const seed = command('INSERT OR IGNORE INTO variants(sku,id,option,price,stock,active) VALUES(?,?,?,?,?,1)')
  for (const row of seedVariants()) seed.run(row.sku,row.id,row.option,row.price,row.stock)
  const variants = () => command('SELECT sku,id,option,price,stock,active FROM variants ORDER BY rowid').all().map((item) => ({ ...item, active:Boolean(item.active) }))
  const settings = () => command('SELECT featured,notice FROM settings WHERE id=1').get()
  function txn(run) {
    db.exec('BEGIN IMMEDIATE')
    try { const value = run(); db.exec('COMMIT'); return value }
    catch (error) { db.exec('ROLLBACK'); throw error }
  }
  const now = () => new Date().toISOString()
  function log(action,target) { command('INSERT INTO audit(action,target,created) VALUES(?,?,?)').run(action,target,now()) }
  const lookup = (name) => products.find(({ id }) => id === name)
  function session(req,res) {
    const cookie = req.headers.cookie?.split(';').map((item) => item.trim()).find((item) => item.startsWith(SID+'='))?.slice(SID.length+1)
    if (/^[a-f0-9]{48}$/.test(cookie ?? '')) {
      const value = command('SELECT * FROM sessions WHERE sid=?').get(digest(cookie))
      if (value) return value
    }
    const token = randomBytes(24).toString('hex')
    const sid = digest(token)
    command("INSERT INTO sessions(sid,mode,address) VALUES(?,'guest','studio')").run(sid)
    res.setHeader('Set-Cookie', SID+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000')
    return { sid,mode:'guest',address:'studio',admin_until:0 }
  }
  function getState(sess) {
    const reviews = command('SELECT payload,owner FROM reviews ORDER BY rowid DESC LIMIT 200').all()
    return {
      profile:{ mode:sess.mode, display:sess.mode === 'member' ? '데모 멤버' : '쇼룸 게스트', address:sess.address },
      variants:variants(), settings:settings(),
      orders:command('SELECT payload FROM orders WHERE owner=? ORDER BY rowid DESC').all(sess.sid).map(json),
      tickets:command('SELECT payload FROM tickets WHERE owner=? ORDER BY rowid DESC').all(sess.sid).map(json),
      reviews:reviews.map(json).filter((row) => row.status === 'public').map(({ orderId: ignored, ...publicReview }) => ({ ...publicReview, orderId:'' })),
      ownReviews:reviews.filter((row) => row.owner === sess.sid).map(json),
    }
  }
  function requireAdmin(sess) {
    if (sess.admin_until <= Date.now()) throw problem(403,'로컬 관리자 잠금을 먼저 해제하세요.')
  }
  function getOrder(id, owner) {
    const row = owner ? command('SELECT payload FROM orders WHERE id=? AND owner=?').get(id,owner) : command('SELECT payload FROM orders WHERE id=?').get(id)
    if (!row) throw problem(404,'해당 데모 주문을 찾을 수 없습니다.')
    return json(row)
  }
  function createOrder(body, sess) {
    if (!Array.isArray(body.items) || body.consent !== true || !/^[a-zA-Z0-9_-]{12,100}$/.test(body.nonce ?? '')
      || !paymentChoices.some(({id})=>id===body.payment)) throw problem(400,'필수 선택과 데모 결제 동의를 확인해 주세요.')
    if (body.delivery === 'delivery' && !locations.some(({id})=>id===body.address)) throw problem(400,'예시 배송지를 선택하세요.')
    return txn(() => {
      const previous = command('SELECT payload FROM orders WHERE owner=? AND nonce=?').get(sess.sid,body.nonce)
      if (previous) {
        const order = json(previous)
        if (JSON.stringify(order.quote.lines.map(({id,option,quantity})=>({id,option,quantity}))) !== JSON.stringify(body.items.map(({id,option,quantity})=>({id,option,quantity})))) {
          throw problem(409,'이 요청 번호는 다른 주문에 사용됐습니다.')
        }
        return [200,{order}]
      }
      if (body.payment === 'test-decline') throw problem(402,'데모 승인이 거절되었습니다. 재고나 장바구니는 바뀌지 않았습니다.')
      const quote = quoteDemo(body.items,variants(),body.delivery,typeof body.coupon === 'string' ? body.coupon : '')
      if (!quote) throw problem(409,'선택한 옵션의 데모 수량이 변경되었습니다. 장바구니에서 확인해 주세요.')
      for (const line of quote.lines) {
        const changed = command('UPDATE variants SET stock=stock-? WHERE sku=? AND active=1 AND stock>=?').run(line.quantity,line.sku,line.quantity)
        if (changed.changes !== 1) throw problem(409,'데모 재고가 먼저 변경되었습니다.')
      }
      const order = { id:idFor('PP-'), created:now(), status:'placed', delivery:body.delivery, payment:body.payment,
        address:body.delivery === 'pickup' ? 'pickup' : body.address, note:includes(deliveryNotes,body.note) ? body.note : deliveryNotes[0],
        quote, refunded:0, tracking:'',reason:'' }
      command('INSERT INTO orders(id,owner,nonce,payload) VALUES(?,?,?,?)').run(order.id,sess.sid,body.nonce,JSON.stringify(order))
      log('데모 주문 기록',order.id)
      return [201,{order}]
    })
  }
  function changeOrder(id, body, sess, admin) {
    return txn(() => {
      const order = getOrder(id,admin ? undefined : sess.sid)
      const action = body.action
      function restock() {
        for (const line of order.quote.lines) command('UPDATE variants SET stock=stock+? WHERE sku=?').run(line.quantity,line.sku)
      }
      if (!admin) {
        if (!includes(['cancel','return','exchange'],action)) throw problem(400,'지원하지 않는 주문 요청입니다.')
        if (action === 'cancel' && order.status === 'placed') {
          order.status = 'canceled'; order.refunded = order.quote.total; restock()
        } else if (includes(['return','exchange'],action) && order.status === 'delivered' && includes(requestReasons, body.reason)) {
          order.status = action === 'return' ? 'return-requested' : 'exchange-requested'; order.reason = body.reason
        } else throw problem(409,'이 주문 상태에서는 해당 작업을 할 수 없습니다.')
      } else if (action === 'ship' && order.status === 'placed') {
        order.status = 'shipped'; order.tracking = idFor('DEMO-')
      } else if (action === 'deliver' && order.status === 'shipped') {
        order.status = 'delivered'
      } else if (action === 'refund' && order.status === 'return-requested') {
        order.status = 'refunded'; order.refunded = order.quote.total; restock()
      } else if (action === 'exchange' && order.status === 'exchange-requested') {
        order.status = 'exchanged'
      } else if (action === 'partial' && order.status === 'delivered'
        && Number.isInteger(body.amount) && body.amount > 0 && body.amount < order.quote.total - order.refunded) {
        order.refunded += body.amount
      } else if (action === 'cancel' && order.status === 'placed') {
        order.status = 'canceled'; order.refunded = order.quote.total; restock()
      } else throw problem(409,'현재 데모 상태에서 처리할 수 없는 요청입니다.')
      command('UPDATE orders SET payload=? WHERE id=?').run(JSON.stringify(order),id)
      log((admin ? '관리자 ' : '고객 ') + action,id)
      return {order}
    })
  }
  function getAdmin() {
    const orders = command('SELECT payload FROM orders ORDER BY rowid DESC LIMIT 100').all().map(json)
    const tickets = command('SELECT payload FROM tickets ORDER BY rowid DESC LIMIT 100').all().map(json)
    const reviews = command('SELECT payload FROM reviews ORDER BY rowid DESC LIMIT 100').all().map(json)
    const inventory = variants()
    return {
      orders,tickets,reviews,variants:inventory,settings:settings(),
      metrics:{
        orders:orders.length, completed:orders.filter(({status})=>includes(['delivered','exchanged'],status)).length,
        pending:orders.filter(({status})=>includes(['placed','shipped','return-requested','exchange-requested'],status)).length,
        simulatedTotal:orders.reduce((sum,{quote,refunded})=> sum + quote.total - refunded,0),
        refunds:orders.reduce((sum,{refunded})=>sum+refunded,0),
        low:inventory.filter(({active,stock})=>active&&stock<=2).length,
        unanswered:tickets.filter(({status})=>status==='open').length,
      },
      events:command('SELECT action,target,created FROM audit ORDER BY event DESC LIMIT 30').all(),
    }
  }
  let strikes = 0, clearStrikes = 0
  async function handler(req,res,next) {
    const path = (req.url ?? '').split('?')[0]
    if (!path.startsWith('/api/demo/')) {
      if (next) return next()
      return reply(res,404,{error:'경로를 찾을 수 없습니다.'})
    }
    try {
      if (!LOOPBACK.has(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(req.headers.host ?? '')) throw problem(403,'로컬 컴퓨터에서만 실행되는 데모입니다.')
      if (req.method !== 'GET' && req.method !== 'POST') throw problem(405,'지원하지 않는 요청 방식입니다.')
      const endpoint = path.slice('/api/demo'.length)
      let body = {}
      if (req.method === 'POST') {
        if (req.headers.origin !== 'http://'+req.headers.host && req.headers.origin !== 'https://'+req.headers.host) throw problem(403,'현재 사이트에서만 요청할 수 있습니다.')
        body = await readBody(req)
      }
      const sess = session(req,res)
      if (req.method === 'GET') {
        if (endpoint === '/state') return reply(res,200,getState(sess))
        if (endpoint === '/admin') { requireAdmin(sess); return reply(res,200,getAdmin()) }
      } else {
        if (endpoint === '/profile') {
          const mode = body.mode === 'member' ? 'member' : body.mode === 'guest' ? 'guest' : null
          if (!mode || !locations.some(({id})=>id===body.address)) throw problem(400,'데모 프로필 또는 배송지 선택이 올바르지 않습니다.')
          command('UPDATE sessions SET mode=?,address=? WHERE sid=?').run(mode,body.address,sess.sid)
          return reply(res,200,getState({ ...sess,mode,address:body.address }))
        }
        if (endpoint === '/orders') { const [status,result] = createOrder(body,sess); return reply(res,status,result) }
        let match = /^\/orders\/(PP-[A-Z0-9]+)\/action$/.exec(endpoint)
        if (match) return reply(res,200,changeOrder(match[1],body,sess,false))
        if (endpoint === '/tickets') {
          if (!includes(demoTopics,body.topic) || (body.productId && !lookup(body.productId))) throw problem(400,'문의 유형 또는 제품을 확인하세요.')
          if (body.orderId) getOrder(body.orderId,sess.sid)
          const record = { id:idFor('INQ-'),topic:body.topic,productId:body.productId||'',orderId:body.orderId||'',status:'open',answer:'',created:now() }
          command('INSERT INTO tickets(id,owner,payload) VALUES(?,?,?)').run(record.id,sess.sid,JSON.stringify(record))
          log('데모 문의 등록', record.id)
          return reply(res,201,{id:record.id})
        }
        if (endpoint === '/reviews') {
          const order = getOrder(String(body.orderId || ''),sess.sid)
          if (!includes(['delivered','exchanged'],order.status) || !order.quote.lines.some(({id})=>id===body.productId)
            || !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5 || !includes(demoRemarks,body.remark)) throw problem(400,'수령 상태와 제품을 확인하고 예시 후기를 선택하세요.')
          if (command('SELECT id FROM reviews WHERE order_id=? AND product_id=?').get(order.id,body.productId)) throw problem(409,'이미 이 데모 주문의 후기를 등록했습니다.')
          const record = { id:idFor('RV-'),orderId:order.id,productId:body.productId,rating:body.rating,remark:body.remark,status:'pending',created:now() }
          command('INSERT INTO reviews(id,owner,order_id,product_id,payload) VALUES(?,?,?,?,?)').run(record.id,sess.sid,order.id,body.productId,JSON.stringify(record))
          log('데모 후기 등록', record.id)
          return reply(res,201,{id:record.id})
        }
        if (endpoint === '/admin/unlock') {
          if (Date.now() > clearStrikes) { strikes = 0; clearStrikes = Date.now()+60000 }
          if (strikes >= 8) throw problem(429,'1분 후 다시 시도하세요.')
          const provided = Buffer.from(digest(typeof body.key === 'string' ? body.key : ''),'hex')
          if (!timingSafeEqual(provided,Buffer.from(digest(adminKey),'hex'))) { strikes++; throw problem(403,'로컬 관리자 키가 일치하지 않습니다.') }
          strikes = 0
          command('UPDATE sessions SET admin_until=? WHERE sid=?').run(Date.now()+45*60*1000,sess.sid)
          log('로컬 관리 잠금 해제','DEMO')
          return reply(res,200,getAdmin())
        }
        if (endpoint.startsWith('/admin/')) {
          requireAdmin(sess)
          if (endpoint === '/admin/lock') {
            command('UPDATE sessions SET admin_until=0 WHERE sid=?').run(sess.sid)
            return reply(res,200,{locked:true})
          }
          if (endpoint === '/admin/settings') {
            if ((body.featured !== '' && !lookup(body.featured)) || !includes(['','전시 제품 구성이 업데이트되었습니다.','현재 사이트는 거래를 받지 않는 데모입니다.'],body.notice)) throw problem(400,'전시 또는 데모 공지 선택을 확인하세요.')
            command('UPDATE settings SET featured=?,notice=? WHERE id=1').run(body.featured,body.notice)
            log('전시·공지 수정',body.featured||'DEFAULT')
            return reply(res,200,getAdmin())
          }
          if (endpoint === '/admin/variant') {
            if (!Number.isInteger(body.price)||body.price<1000||body.price>20000000||!Number.isInteger(body.stock)||body.stock<0||body.stock>999||typeof body.active!=='boolean') throw problem(400,'데모 단가와 수량 범위를 확인하세요.')
            const result = command('UPDATE variants SET price=?,stock=?,active=? WHERE sku=?').run(body.price,body.stock,Number(body.active),String(body.sku||''))
            if (!result.changes) throw problem(404,'해당 SKU가 없습니다.')
            log('데모 SKU 변경',body.sku)
            return reply(res,200,getAdmin())
          }
          match=/^\/admin\/orders\/(PP-[A-Z0-9]+)\/action$/.exec(endpoint)
          if (match) return reply(res,200,changeOrder(match[1],body,sess,true))
          match=/^\/admin\/(tickets|reviews)\/((?:INQ|RV)-[A-Z0-9]+)\/action$/.exec(endpoint)
          if (match) {
            const [, table,id] = match
            const row = (table === 'tickets' ? command('SELECT payload FROM tickets WHERE id=?') : command('SELECT payload FROM reviews WHERE id=?')).get(id)
            if (!row) throw problem(404,'항목이 없습니다.')
            const content = json(row)
            if (table === 'tickets') {
              if (!includes(['answer','reopen'],body.action)) throw problem(400,'지원하지 않는 문의 작업입니다.')
              content.status = body.action === 'answer' ? 'answered' : 'open'
              content.answer = body.action === 'answer' ? '데모 문의를 확인했습니다. 외부로는 발송하지 않았습니다.' : ''
            } else {
              if (!includes(['approve','hide'],body.action)) throw problem(400,'지원하지 않는 후기 작업입니다.')
              content.status = body.action === 'approve' ? 'public' : 'hidden'
            }
            const update = table === 'tickets' ? command('UPDATE tickets SET payload=? WHERE id=?') : command('UPDATE reviews SET payload=? WHERE id=?')
            update.run(JSON.stringify(content),id)
            log('데모 민원·후기 '+body.action,id)
            return reply(res,200,getAdmin())
          }
        }
      }
      return reply(res,404,{error:'이 데모 경로는 제공하지 않습니다.'})
    } catch (error) {
      const code = Number.isInteger(error?.code) ? error.code : 500
      return reply(res,code,{error:code === 500 ? '로컬 데모 데이터를 처리하지 못했습니다.' : error.message})
    }
  }
  return { handler,close:()=>db.close() }
}


