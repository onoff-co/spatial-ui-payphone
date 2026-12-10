import { useState } from 'react'
import { categoryLabel, products } from '../catalog'
import type { ProductId } from '../catalog'
import { deliveryMethods, productPath } from '../spatial'
import type { Order, Profile } from '../spatial'

export const demoAddresses = ['쇼룸 기본 예시 주소', '매장 수령 예시 장소'] as const
type Address = (typeof demoAddresses)[number]
export const readAddress = (raw: string | null): Address => demoAddresses.find((value) => raw === value) ?? demoAddresses[0]

export function OrderComplete({ order }: { order?: Order }) {
  return <section className="container inner-page completion-page">
    <h1 id="page-title" tabIndex={-1}>{order ? '데모 주문을 기록했습니다.' : '표시할 데모 주문이 없습니다.'}</h1>
    <div className="empty-state order-success">
      {order && <p>주문 번호 <strong>{order.id}</strong> · {order.status === 'cancelled' ? '취소됨' : '결제 없음'}</p>}
      <a className="button" href="/account/orders">마이페이지에서 주문 보기</a>
    </div>
  </section>
}

export function DemoLogin({ register, profile, onProfile }: { register: boolean; profile: Profile; onProfile: (value: Profile) => void }) {
  const [notice, setNotice] = useState('')
  return <section className="container inner-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>{register ? '회원가입 데모' : '로그인 데모'}</h1>
      <p>실제 계정을 만들거나 인증하지 않습니다. 계정 흐름을 체험할 수 있도록 예시 프로필을 사용합니다.</p></div></div>
    <div className="empty-state">
      <p>현재 모드 · {profile === 'member' ? '데모 멤버' : '쇼룸 게스트'}</p>
      <div className="flow-actions">
        <button className="button" type="button" onClick={() => { onProfile('member'); setNotice('데모 멤버 모드가 적용됐습니다.') }}>
          {register ? '예시 프로필 만들기' : '예시 프로필로 시작'}
        </button>
        <a className="text-link" href="/account">마이페이지</a>
        <a className="text-link" href={register ? '/login' : '/register'}>{register ? '로그인 데모' : '회원가입 데모'}</a>
      </div>
      <p className="inline-status" role="status">{notice}</p>
    </div>
  </section>
}

const faq = [
  { q: '표시된 기기를 실제로 구매할 수 있나요?', a: '아니요. 모든 제품과 사양은 탐색용 예시이며, 실판매가와 재고는 제공하지 않습니다.' },
  { q: '3D 화면이 보이지 않아도 탐색할 수 있나요?', a: '네. 정적 제품 이미지와 일반 목록에서 같은 제품 정보를 볼 수 있습니다.' },
  { q: '데모 주문은 어디에서 볼 수 있나요?', a: '마이페이지의 주문 내역에서 확인할 수 있습니다. 현재 브라우저의 로컬 서버 세션에 기록됩니다.' },
]

export function Information({ section, address, onAddress }: {
  section: string
  address: Address
  onAddress: (value: Address) => void
}) {
  const [notice, setNotice] = useState('')
  const label = ({
    '/account/addresses': '배송지 관리', '/support': '고객지원', '/support/faq': '자주 묻는 질문', '/support/inquiry': '문의 데모',
    '/terms': '이용 안내', '/privacy': '데이터 보관 안내', '/shipping-returns': '배송 및 교환·반품 안내',
  } as Record<string, string>)[section] ?? '고객지원'
  return <section className="container inner-page information-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>{label}</h1><p>PAYPHONE 쇼룸은 실제 거래를 처리하지 않는 데모입니다.</p></div></div>
    {(section === '/support' || section === '/support/faq') && <div className="support-list">
      {faq.map(({ q, a }) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      <a className="text-link" href="/support/inquiry">문의 화면 체험</a>
    </div>}
    {section === '/support/inquiry' && <form className="search-form" onSubmit={(event) => {
      event.preventDefault(); setNotice('문의 절차를 확인했습니다. 실제 메시지는 보내지 않았습니다.')
    }}>
      <label htmlFor="inquiry-topic">문의 유형</label>
      <div><select id="inquiry-topic"><option>상품 정보</option><option>주문 체험</option><option>화면 사용</option></select>
        <button className="button" type="submit">문의 흐름 체험</button></div>
    </form>}
    {section === '/account/addresses' && <form className="search-form" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      onAddress(readAddress(String(data.get('address')))); setNotice('예시 배송지 선택을 저장했습니다.')
    }}>
      <label htmlFor="demo-address">배송지 예시</label>
      <div><select id="demo-address" name="address" defaultValue={address}>
        {demoAddresses.map((value) => <option key={value}>{value}</option>)}</select>
        <button className="button" type="submit">예시 배송지 저장</button></div>
      <p className="inline-status">실제 주소나 연락처는 입력하지 않습니다.</p>
    </form>}
    {section === '/terms' && <p className="empty-state">판매 약관은 아직 제공되지 않았습니다. 이 사이트는 제품 탐색 및 주문 UI 체험에만 사용할 수 있습니다.</p>}
    {section === '/privacy' && <p className="empty-state">실제 회원정보나 카드정보를 입력하지 않습니다. 관심 상품·최근 검색·장바구니는 브라우저에, 예시 주문·문의·후기는 이 컴퓨터의 로컬 데모 DB에 보관합니다. 외부 운영용 개인정보 처리방침은 제공되지 않았습니다.</p>}
    {section === '/shipping-returns' && <p className="empty-state">실제 배송, 교환, 반품은 진행하지 않습니다. 데모에서는 관리자 출고·수령 처리 후 마이페이지에서 교환이나 반품을 요청할 수 있습니다. 실제 거래 정책이 아닙니다.</p>}
    <p className="inline-status" role="status">{notice}</p>
  </section>
}

export function AdminDemo({ orders, featured, onFeature }: { orders: readonly Order[]; featured: ProductId; onFeature: (id: ProductId) => void }) {
  const [chosen, setChosen] = useState(featured)
  const [notice, setNotice] = useState('')
  return <section className="container inner-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>쇼룸 관리 데모</h1><p>현재 브라우저의 예시 데이터만 표시합니다. 운영 관리자 권한은 제공하지 않습니다.</p></div></div>
    <div className="account-layout">
      <section className="profile-panel"><h2>전시 제품 설정</h2>
        <form onSubmit={(event) => { event.preventDefault(); onFeature(chosen); setNotice('대표 전시 제품을 저장했습니다.') }}>
          <label htmlFor="featured-device">대표 전시 제품</label>
          <select id="featured-device" value={chosen} onChange={(event) => {
            const device = products.find(({ id }) => id === event.target.value)
            if (device) setChosen(device.id)
          }}>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {categoryLabel(product.category)}</option>)}</select>
          <button type="submit" className="button">전시 설정 저장</button>
        </form>
        <p role="status" className="inline-status">{notice}</p>
      </section>
      <section><h2>로컬 데모 주문</h2>
        {!orders.length ? <p className="empty-state">기록된 주문이 없습니다.</p> : <ul className="order-items">
          {orders.map((order) => <li key={order.id}><a href={`/order/complete?id=${order.id}`}>{order.id}</a>
            <span>{deliveryMethods.find(({ id }) => id === order.delivery)?.label} · {order.status === 'placed' ? '기록됨' : '취소됨'}</span></li>)}
        </ul>}
      </section>
    </div>
  </section>
}

export function RecentlyViewed({ history }: { history: readonly ProductId[] }) {
  return <section className="recent-products" aria-labelledby="history-title">
    <h2 id="history-title">최근 본 상품</h2>
    {history.length > 0 ? <ul className="order-items">{history.map((id) => {
      const product = products.find((item) => item.id === id)
      return product && <li key={id}><a href={productPath(id)}>{product.name}</a><span>{categoryLabel(product.category)}</span></li>
    })}</ul> : <p className="empty-state">최근에 본 제품이 없습니다.</p>}
  </section>
}


