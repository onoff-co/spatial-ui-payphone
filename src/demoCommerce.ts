import { products, maxQuantity } from './catalog.ts'
import type { CartItem, ProductId } from './catalog.ts'

export const demoCoupon = 'SHOWROOM'
export const locations = [
  { id:'studio', name:'쇼룸 예시 배송지', postal:'00001', hint:'가상의 쇼룸로 1 · 실제 주소 아님' },
  { id:'office', name:'업무 공간 예시 배송지', postal:'00002', hint:'가상의 작업실로 2 · 실제 주소 아님' },
] as const
export const deliveryNotes = ['별도 요청 없음','예시 문 앞에 두기','예시 방문 전에 알림'] as const
export const requestReasons = ['변심','옵션 변경','제품 확인 필요'] as const
export const demoRemarks = ['편한 화면 구성','휴대하기 좋은 구성','사양 비교에 도움이 됨'] as const
export const demoTopics = ['상품 사양 문의','데모 주문 문의','교환·반품 문의','쇼룸 조작 문의'] as const
export const paymentChoices = [
  { id:'test-card', label:'데모 카드 승인' }, { id:'test-easy', label:'데모 간편결제' },
  { id:'test-transfer', label:'데모 계좌이체' }, { id:'test-decline', label:'데모 카드 승인 실패' },
] as const

const demoPrices: Record<ProductId, number> = {
  'form-16': 1549000, 'air-13': 1049000, 'slate-12': 669000, 'slate-10': 359000,
  'forge-tower': 1899000, 'core-s': 629000,
}
const money = new Intl.NumberFormat('ko-KR', { style:'currency', currency:'KRW', maximumFractionDigits:0 })
export const won = (value: number) => money.format(value)
export interface Variant {
  id: ProductId
  option: string
  sku: string
  price: number
  stock: number
  active: boolean
}
export interface QuoteLine extends CartItem {
  sku: string
  name: string
  price: number
  amount: number
}
export interface Quote {
  lines: QuoteLine[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  coupon: string
}

export function seedVariants(): Variant[] {
  return products.flatMap(({ id, options }, productIndex) =>
    options.map((option, index) => ({
      id, option, sku: id.toUpperCase() + '-' + (index + 1),
      price: demoPrices[id] + index * (id === 'forge-tower' ? 130000 : 74000),
      stock: productIndex === 3 && index === 1 ? 0 : 4 + (productIndex + index) % 5,
      active: true,
    })))
}
export function quoteDemo(items: readonly CartItem[], variants: readonly Variant[], delivery: string, coupon: string): Quote | null {
  if (!items.length || items.length > 24 || !['delivery','pickup'].includes(delivery)) return null
  const lines: QuoteLine[] = []
  for (const item of items) {
    if (!item || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxQuantity) return null
    const variant = variants.find(({ id, option, active }) => active && id === item.id && option === item.option)
    const product = products.find(({ id }) => id === item.id)
    if (!variant || variant.stock < item.quantity || !product || lines.some(({ sku }) => sku === variant.sku)) return null
    lines.push({ id:item.id, option:item.option, quantity:item.quantity, sku:variant.sku, name:product.name,
      price:variant.price, amount:variant.price * item.quantity })
  }
  const subtotal = lines.reduce((sum,{ amount }) => sum + amount, 0)
  const validCoupon = coupon.trim().toUpperCase() === demoCoupon
  const discount = validCoupon ? Math.min(35000, Math.floor(subtotal / 20)) : 0
  const shipping = delivery === 'pickup' || subtotal - discount >= 600000 ? 0 : 3500
  return { lines, subtotal, discount, shipping, total:subtotal - discount + shipping, coupon:validCoupon ? demoCoupon : '' }
}

export type LocalOrderStatus = 'placed' | 'shipped' | 'delivered' | 'canceled' | 'return-requested' | 'exchange-requested' | 'refunded' | 'exchanged'
export interface LocalOrder {
  id: string
  created: string
  status: LocalOrderStatus
  delivery: 'delivery' | 'pickup'
  payment: string
  address: string
  note: string
  quote: Quote
  refunded: number
  tracking: string
  reason: string
}
export interface LocalReview { id:string; orderId:string; productId:ProductId; rating:number; remark:string; status:'pending'|'public'|'hidden'; created:string }
export interface LocalTicket { id:string; topic:string; productId:string; orderId:string; status:'open'|'answered'; created:string; answer:string }
export interface LocalProfile { mode:'guest'|'member'; display:'쇼룸 게스트'|'데모 멤버'; address:string }
export interface LocalSettings { featured: ProductId | ''; notice: string }
export interface LocalState {
  profile: LocalProfile
  variants: Variant[]
  orders: LocalOrder[]
  tickets: LocalTicket[]
  reviews: LocalReview[]
  ownReviews: LocalReview[]
  settings: LocalSettings
}
export interface LocalAdmin {
  orders: LocalOrder[]
  reviews: LocalReview[]
  tickets: LocalTicket[]
  variants: Variant[]
  settings: LocalSettings
  metrics: { orders:number; completed:number; pending:number; simulatedTotal:number; refunds:number; low:number; unanswered:number }
  events: { action:string; target:string; created:string }[]
}
export const orderLabels: Record<LocalOrderStatus,string> = {
  placed:'데모 승인', shipped:'데모 출고', delivered:'데모 수령 완료', canceled:'취소 완료',
  'return-requested':'반품 요청', 'exchange-requested':'교환 요청', refunded:'데모 환불 완료', exchanged:'데모 교환 완료',
}



export function demoStartingPrice(variants: readonly Variant[], id: ProductId) {
  const prices = variants.filter((row)=>row.id===id&&row.active&&row.stock>0).map(({price})=>price)
  return prices.length ? Math.min(...prices) : null
}
