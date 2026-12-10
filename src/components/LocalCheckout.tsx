import { useRef, useState } from 'react'
import type { CartItem } from '../catalog'
import { deliveryNotes, locations, paymentChoices, quoteDemo, won } from '../demoCommerce'
import type { LocalOrder, Quote } from '../demoCommerce'
import { demoMessage, demoRequest } from '../localApi'
import type { DemoController } from '../localApi'
import './local-commerce.css'

export function CostRows({ quote, payment = false }: { quote: Quote; payment?: boolean }) {
  return <dl className="cost-rows">
    <dt>예시 상품 합계</dt><dd>{won(quote.subtotal)}</dd>
    <dt>예시 할인</dt><dd>{quote.discount ? '−' + won(quote.discount) : won(0)}</dd>
    <dt>예시 배송비</dt><dd>{won(quote.shipping)}</dd>
    <dt>시뮬레이션 합계</dt><dd><strong>{won(quote.total)}</strong></dd>
    {payment && <><dt>실제 청구</dt><dd>없음</dd></>}
  </dl>
}

export function LocalCheckout({ items, demo, onOrder }: {
  items: readonly CartItem[]; demo: DemoController; onOrder: (order: LocalOrder) => void
}) {
  const [delivery,setDelivery] = useState('')
  const [address,setAddress] = useState(demo.state?.profile.address ?? 'studio')
  const [postal,setPostal] = useState('')
  const [note,setNote] = useState<string>(deliveryNotes[0])
  const [coupon,setCoupon] = useState('')
  const [activeCoupon,setActiveCoupon] = useState('')
  const [payment,setPayment] = useState('')
  const [consent,setConsent] = useState(false)
  const [problem,setProblem] = useState('')
  const [busy,setBusy] = useState(false)
  const nonce = useRef<string | null>(null)
  const deliveryRef = useRef<HTMLInputElement>(null)
  const paymentRef = useRef<HTMLSelectElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)
  const running = useRef(false)
  const quote = demo.state ? quoteDemo(items,demo.state.variants,delivery || 'delivery',activeCoupon) : null
  function showProblem(text: string, field?: HTMLElement | null) { setProblem(text); field?.focus() }

  return <section className="container inner-page checkout-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>주문 및 결제</h1>
      <p>기존 PG나 주소 검색에 연결되지 않는 체험 화면입니다. 실제 청구·배송은 없습니다.</p></div></div>
    {!items.length ? <div className="empty-state"><p>장바구니에 제품을 담아 주세요.</p><a className="button button-outline" href="/cart">장바구니 보기</a></div>
      : <div className="flow-layout">
        <form className="checkout-form" id="demo-checkout" aria-busy={busy} onSubmit={async (event) => {
          event.preventDefault()
          if (running.current || !demo.state) return
          if (!delivery) { showProblem('수령 방법을 선택하세요.',deliveryRef.current); return }
          if (!payment) { showProblem('데모 결제 수단을 선택하세요.',paymentRef.current); return }
          if (!consent) { showProblem('데모 주문 안내에 동의해 주세요.',consentRef.current); return }
          if (!quote) { showProblem('예시 재고가 부족합니다. 장바구니에서 수량을 조정해 주세요.'); return }
          setProblem(''); setBusy(true); running.current=true
          nonce.current ??= crypto.randomUUID()
          try {
            const { order } = await demoRequest<{order:LocalOrder}>('/orders',{items,delivery,address,note,payment,consent,coupon:activeCoupon,nonce:nonce.current})
            onOrder(order)
            void demo.refresh()
          } catch (error) { setProblem(demoMessage(error)); void demo.refresh() }
          finally { setBusy(false); running.current=false }
        }}>
          <fieldset className="checkout-options" disabled={busy}><legend>예시 주문자와 수령 방법</legend>
            <p className="helper">주문자 · {demo.state?.profile.display ?? '쇼룸 게스트'}. 실제 이름·연락처를 쓰지 않습니다.</p>
            {[{id:'delivery',label:'데모 일반 배송'},{id:'pickup',label:'데모 쇼룸 수령'}].map(({id,label},index) => <label key={id} className="checkout-option">
              <input type="radio" name="delivery" ref={index===0?deliveryRef:undefined} checked={delivery===id} onChange={() => {setDelivery(id);setProblem('')}} />{label}
            </label>)}
            {delivery !== 'pickup' && <div className="local-fields">
              <label htmlFor="demo-postal">예시 우편번호 조회</label>
              <div className="flow-actions">
                <select id="demo-postal" value={postal} onChange={(event)=>setPostal(event.target.value)}>
                  <option value="">예시 번호 선택</option>{locations.map(({id,postal})=><option key={id} value={postal}>{postal}</option>)}
                </select>
                <button className="button button-outline" type="button" disabled={!postal} onClick={()=>{
                  const found = locations.find((place)=>place.postal===postal)
                  if (found) {setAddress(found.id);setProblem('')}
                }}>예시 배송지 찾기</button>
              </div>
              <label htmlFor="checkout-address">예시 배송지</label>
              <select id="checkout-address" value={address} onChange={(event)=>setAddress(event.target.value)}>
                {locations.map(({id,name,postal})=><option key={id} value={id}>{name} ({postal})</option>)}
              </select>
              <p className="helper">{locations.find(({id})=>id===address)?.hint}</p>
              <label htmlFor="checkout-note">배송 요청 예시</label>
              <select id="checkout-note" value={note} onChange={(event)=>setNote(event.target.value)}>{deliveryNotes.map((item)=><option key={item}>{item}</option>)}</select>
            </div>}
          </fieldset>
          <fieldset className="checkout-options local-fields" disabled={busy}><legend>데모 결제와 할인</legend>
            <label htmlFor="checkout-method">결제 수단</label>
            <select id="checkout-method" ref={paymentRef} value={payment} onChange={(event)=>{setPayment(event.target.value);setProblem('')}}>
              <option value="">선택</option>{paymentChoices.map(({id,label})=><option key={id} value={id}>{label}</option>)}
            </select>
            <label htmlFor="checkout-coupon">예시 쿠폰</label>
            <div className="flow-actions">
              <input id="checkout-coupon" value={coupon} maxLength={20} onChange={(event)=>setCoupon(event.target.value)} placeholder="SHOWROOM" />
              <button className="button button-outline" type="button" onClick={()=>{
                const code=coupon.trim().toUpperCase()
                setActiveCoupon(code==='SHOWROOM'?code:'')
                setProblem(code && code!=='SHOWROOM'?'예시 쿠폰이 올바르지 않습니다.':'')
              }}>쿠폰 적용</button>
            </div>
            <label className="compare-check">
              <input type="checkbox" ref={consentRef} checked={consent} onChange={(event)=>setConsent(event.target.checked)} />실제 결제·배송이 없는 데모 주문임을 확인합니다 (필수)
            </label>
          </fieldset>
          {(problem || demo.error) && <p className="form-error" role="alert">{problem || demo.error}</p>}
        </form>
        <aside className="flow-summary" aria-labelledby="checkout-summary">
          <h2 id="checkout-summary">데모 주문 요약</h2>
          <ul className="order-items">{items.map(({id,option,quantity})=><li key={id+option}><a href={'/products/'+id}>{quote?.lines.find((line)=>line.id===id&&line.option===option)?.name ?? id}</a><span>{option} · {quantity}개</span></li>)}</ul>
          {quote ? <CostRows quote={quote} payment /> : <p className="helper">{demo.state?'선택 수량의 데모 재고가 부족합니다.':'로컬 데모 재고를 확인하고 있습니다.'}</p>}
          <button className="button" type="submit" form="demo-checkout" disabled={busy || !quote}>{busy?'서버에서 데모 승인 중':'데모 주문 생성'}</button>
        </aside>
      </div>}
  </section>
}

export function LocalComplete({ order }: { order: LocalOrder }) {
  return <section className="container inner-page completion-page">
    <h1 id="page-title" tabIndex={-1}>데모 주문을 기록했습니다.</h1>
    <div className="flow-summary completion-data">
      <p>주문 번호 <strong>{order.id}</strong></p>
      <CostRows quote={order.quote} payment />
      <a className="button button-outline" href="/account/orders">주문 상태 확인</a>
    </div>
  </section>
}


