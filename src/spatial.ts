import { decodeCart, filterProducts, maxComparison, products } from './catalog.ts'
import type { CartItem, Category, ProductId } from './catalog.ts'

export type Device = Exclude<Category, 'all'>
export type Route =
  | { kind: 'home' | 'compare' | 'cart' | 'checkout' | 'account' | 'not-found' }
  | { kind: 'showroom' | 'search' | 'recommend' | 'wishlist' | 'community' | 'complete' | 'login' | 'register' | 'admin' }
  | { kind: 'information'; section: string }
  | { kind: 'catalog'; category: Device }
  | { kind: 'product'; id: ProductId }

export const categoryPath = (category: Device) => ({ laptop: '/laptops', tablet: '/tablets', desktop: '/pcs' })[category]
export const productPath = (id: ProductId) => '/products/' + id
export const resolveAppPath = (path: string, base: string) => base.replace(/\/$/, '') + path
export const appPath = (path: string) => resolveAppPath(path, import.meta.env?.BASE_URL ?? '/')

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').split('?')[0].replace(/\/+$/, '')
  if (!path) return { kind: 'home' }
  if (path === '/laptops') return { kind: 'catalog', category: 'laptop' }
  if (path === '/tablets') return { kind: 'catalog', category: 'tablet' }
  if (path === '/pcs') return { kind: 'catalog', category: 'desktop' }
  if (path === '/recommend') return { kind: 'recommend' }
  if (path === '/community') return { kind: 'community' }
  if (path === '/compare') return { kind: 'compare' }
  if (path === '/cart') return { kind: 'cart' }
  if (path === '/checkout') return { kind: 'checkout' }
  if (path === '/account') return { kind: 'account' }
  if (path === '/showroom') return { kind: 'showroom' }
  if (path === '/search') return { kind: 'search' }
  if (path === '/wishlist') return { kind: 'wishlist' }
  if (path === '/order/complete') return { kind: 'complete' }
  if (path === '/login') return { kind: 'login' }
  if (path === '/register') return { kind: 'register' }
  if (path === '/admin') return { kind: 'admin' }
  if (['/account/orders','/account/addresses','/account/profile','/support','/support/faq','/support/inquiry','/terms','/privacy','/shipping-returns'].includes(path)) return { kind: 'information', section: path }
  const product = products.find(({ id }) => path === '/product/' + id || path === '/products/' + id)
  return product ? { kind: 'product', id: product.id } : { kind: 'not-found' }
}

export const filterByUse = (category: Device, use: string) =>
  filterProducts(category).filter((product) => !use || product.use === use)

export type Profile = 'guest' | 'member'
export const readProfile = (raw: string | null) => raw === 'member' ? 'member' : 'guest'

export const deliveryMethods = [
  { id: 'delivery', label: '일반 배송', detail: '데모 배송지 · 서울시 예시로 1' },
  { id: 'pickup', label: '매장 수령', detail: '데모 수령처 · PAYPHONE 쇼룸' },
] as const

export const paymentMethods = [
  { id: 'test-card', label: '테스트 카드' },
  { id: 'test-transfer', label: '테스트 계좌이체' },
] as const

type Delivery = (typeof deliveryMethods)[number]['id']
type Payment = (typeof paymentMethods)[number]['id']

export interface Order {
  id: string
  createdAt: string
  status: 'placed' | 'cancelled'
  delivery: Delivery
  payment: Payment
  items: readonly CartItem[]
}

export function startOrder(items: readonly CartItem[], delivery: string, payment: string, id: string, createdAt: string): Order | null {
  const validItems = decodeCart(JSON.stringify(items))
  const sampleDelivery = deliveryMethods.find((option) => option.id === delivery)
  const samplePayment = paymentMethods.find((option) => option.id === payment)
  if (!validItems.length || !sampleDelivery || !samplePayment || !/^PP-[A-Z0-9]{4,16}$/.test(id) || !Number.isFinite(Date.parse(createdAt))) return null
  return { id, createdAt, status: 'placed', delivery: sampleDelivery.id, payment: samplePayment.id, items: validItems }
}

export function readOrders(raw: string | null): readonly Order[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    return data.reduce<Order[]>((orders, value) => {
      if (!value || !Array.isArray(value.items) || !['placed', 'cancelled'].includes(value.status)) return orders
      const order = startOrder(value.items, value.delivery, value.payment, value.id, value.createdAt)
      if (order && !orders.some(({ id }) => id === order.id)) orders.push({ ...order, status: value.status })
      return orders
    }, [])
  } catch {
    return []
  }
}

export const cancelOrder = (orders: readonly Order[], id: string): readonly Order[] =>
  orders.map((order) => order.id === id ? { ...order, status: 'cancelled' } : order)

export function readComparison(raw: string | null): readonly ProductId[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    return [...new Set(data)].flatMap((value) => products.find(({ id }) => id === value)?.id ?? []).slice(0, maxComparison)
  } catch {
    return []
  }
}



export const cartLineKey = (item: Pick<CartItem, 'id' | 'option'>) => item.id + ':' + item.option
export interface DemoPaymentAdapter {
  simulate(method: string): 'accepted' | 'declined' | 'unavailable'
}
export const demoPaymentAdapter: DemoPaymentAdapter = {
  simulate: (method) => method === 'test-decline'
    ? 'declined' : paymentMethods.some(({ id }) => id === method) ? 'accepted' : 'unavailable',
}

