import { useState } from 'react'
import { products } from '../catalog'
import { demoRemarks, demoTopics, locations, orderLabels, requestReasons, won } from '../demoCommerce'
import type { LocalOrder, LocalState } from '../demoCommerce'
import { demoMessage, demoRequest } from '../localApi'
import type { DemoController } from '../localApi'
import { productPath } from '../spatial'
import type { Order } from '../spatial'

const date = new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'})

export function LocalLogin({ register, demo }: { register: boolean; demo: DemoController }) {
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)
  return <section className="container inner-page account-entry-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>{register?'회원가입 데모':'로그인 데모'}</h1>
      <p>이 브라우저의 로컬 데모 프로필을 켭니다. 이메일과 실제 비밀번호는 사용하지 않습니다.</p></div></div>
    <div className="empty-state">
      <p>현재 모드 · {demo.state?.profile.display ?? '확인 중'}</p>
      <div className="flow-actions">
        <button className="button" disabled={!demo.state || busy} type="button" onClick={async ()=>{
          setBusy(true)
          try {
            const state=await demoRequest<LocalState>('/profile',{mode:'member',address:demo.state?.profile.address ?? 'studio'})
            demo.setState(state);setNotice('데모 멤버가 적용됐습니다. 기존 장바구니는 그대로 유지됩니다.')
          } catch (error) { setNotice(demoMessage(error)) }
          finally { setBusy(false) }
        }}>{register?'로컬 예시 프로필 만들기':'예시 프로필로 시작'}</button>
        <a href="/account" className="text-link">마이페이지</a>
        <a href={register?'/login':'/register'} className="text-link">{register?'로그인 데모':'회원가입 데모'}</a>
      </div>
    </div>
    <p className="inline-status" role="status">{notice || demo.error}</p>
  </section>
}

function OrderRecord({ order, demo }: { order: LocalOrder; demo: DemoController }) {
  const [reason,setReason] = useState<string>(requestReasons[0])
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [reviewing,setReviewing] = useState(false)
  const reviewable = order.quote.lines.filter(({id},i,lines)=>lines.findIndex((line)=>line.id === id) === i)
  const reviewOptions = reviewable.filter(({id})=>!demo.state?.ownReviews.some((review)=>review.productId === id && review.orderId === order.id))
  async function action(action: string) {
    setBusy(true)
    try {
      await demoRequest('/orders/'+order.id+'/action',{action,reason})
      await demo.refresh();setNotice('로컬 데모 요청을 반영했습니다.')
    } catch (error) { setNotice(demoMessage(error)) }
    finally { setBusy(false) }
  }
  return <li className="local-history">
    <div className="record-heading"><h3>{order.id}</h3><span className="record-placed">{orderLabels[order.status]}</span></div>
    <p><time dateTime={order.created}>{date.format(new Date(order.created))}</time> · {order.delivery === 'pickup' ? '예시 쇼룸 수령' : '예시 배송'} · {won(order.quote.total)} 데모 금액</p>
    {order.tracking && <p>데모 추적 번호 {order.tracking}</p>}
    {order.refunded > 0 && <p>데모 환불액 {won(order.refunded)} · 실제 환급 없음</p>}
    {order.reason && <p>요청 사유 · {order.reason}</p>}
    <ul className="order-items">{order.quote.lines.map((line)=><li key={line.sku}><a href={productPath(line.id)}>{line.name}</a><span>{line.option} · {line.quantity}개</span></li>)}</ul>
    {order.status === 'placed' && <button className="text-link" type="button" disabled={busy} onClick={()=>void action('cancel')}>데모 주문 취소<span className="visually-hidden"> {order.id}</span></button>}
    {order.status === 'delivered' && <div className="flow-actions">
      <label>요청 사유 <select value={reason} disabled={busy} onChange={(event)=>setReason(event.target.value)}>{requestReasons.map((item)=><option key={item}>{item}</option>)}</select></label>
      <button className="text-link" type="button" disabled={busy} onClick={()=>void action('return')}>반품 요청</button>
      <button className="text-link" type="button" disabled={busy} onClick={()=>void action('exchange')}>교환 요청</button>
    </div>}
    {['delivered','exchanged'].includes(order.status) && reviewOptions.length>0 && <button type="button" className="text-link" aria-expanded={reviewing} onClick={()=>setReviewing((open)=>!open)}>데모 후기 작성</button>}
    {reviewing && <form className="local-fields" onSubmit={async (event)=>{
      event.preventDefault();setBusy(true)
      const value = new FormData(event.currentTarget)
      try {
        await demoRequest('/reviews',{orderId:order.id,productId:value.get('product'),rating:Number(value.get('rating')),remark:value.get('remark')})
        await demo.refresh();setReviewing(false);setNotice('데모 후기를 등록했습니다. 관리자 검토 후 공개됩니다.')
      } catch (error) { setNotice(demoMessage(error)) }
      finally { setBusy(false) }
    }}>
      <label>후기 제품 <select name="product">{reviewOptions.map(({id,name})=><option key={id} value={id}>{name}</option>)}</select></label>
      <label>예시 평가 <select name="rating" defaultValue="4">{[1,2,3,4,5].map((n)=><option key={n} value={n}>{n}점</option>)}</select></label>
      <label>평가 문구 <select name="remark">{demoRemarks.map((item)=><option key={item}>{item}</option>)}</select></label>
      <button className="button button-outline" disabled={busy} type="submit">후기 검토 요청</button>
    </form>}
    <a className="text-link" href={'/support/inquiry?order='+order.id}>이 주문 문의</a>
    {notice && <p role="status" className="inline-status">{notice}</p>}
  </li>
}

export function LocalAccount({ demo, legacy, onLegacyCancel, section }: {
  demo: DemoController; legacy: readonly Order[]; onLegacyCancel:(id:string)=>void; section?:string
}) {
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)
  const state = demo.state
  async function save(mode:string,address:string,message:string) {
    setBusy(true)
    try {
      demo.setState(await demoRequest<LocalState>('/profile',{mode,address}))
      setNotice(message)
    } catch (error) { setNotice(demoMessage(error)) }
    finally { setBusy(false) }
  }
  const title = section === '/account/orders' ? '주문 내역' : section === '/account/profile' ? '데모 프로필' : section === '/account/addresses' ? '예시 배송지' : '마이페이지'
  return <section className="container inner-page local-account">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>{title}</h1>
      <p>이 브라우저 세션의 데모 자료입니다. 외부로 주문·문의·평가가 전송되지 않습니다.</p></div></div>
    <nav className="sub-nav" aria-label="마이페이지 메뉴">
      <a href="/account" aria-current={!section ? 'page' : undefined}>마이페이지</a><a href="/account/profile" aria-current={section === '/account/profile' ? 'page' : undefined}>프로필</a><a href="/account/orders" aria-current={section === '/account/orders' ? 'page' : undefined}>주문 내역</a><a href="/account/addresses" aria-current={section === '/account/addresses' ? 'page' : undefined}>배송지</a><a href="/wishlist">관심 상품</a><a href="/login">로그인 데모</a>
    </nav>
    {(!section || section === '/account/profile' || section === '/account/addresses') && state && <section className="profile-panel">
      <h2>프로필 및 배송지 설정</h2>
      <form key={state.profile.address} onSubmit={(event)=>{
        event.preventDefault();void save(state.profile.mode,String(new FormData(event.currentTarget).get('address')),'기본 예시 배송지를 저장했습니다.')
      }}>
        <p>현재 모드 · {state.profile.display}</p>
        <label htmlFor="preset-address">기본 예시 배송지</label>
        <select id="preset-address" name="address" defaultValue={state.profile.address}>{locations.map(({id,name,postal})=><option key={id} value={id}>{name} ({postal})</option>)}</select>
        <button className="button button-outline" disabled={busy}>기본 배송지 저장</button>
      </form>
      <div className="flow-actions">
        {state.profile.mode==='member' && <>
          <button className="text-link" type="button" disabled={busy} onClick={()=>void save('guest',state.profile.address,'데모 로그아웃을 적용했습니다.')}>데모 로그아웃</button>
          <button className="text-link" type="button" disabled={busy} onClick={()=>void save('guest','studio','데모 프로필과 배송지 선택을 초기화했습니다. 주문 기록은 유지됩니다.')}>예시 프로필 삭제</button>
        </>}
      </div>
    </section>}
    {(!section || section === '/account/orders') && <section aria-labelledby="local-orders"><h2 id="local-orders">로컬 서버 주문</h2>
      {!state?.orders.length ? <p className="empty-state">기록된 로컬 주문이 없습니다.</p> : <ul className="record-list">{state.orders.map((order)=><OrderRecord key={order.id} order={order} demo={demo} />)}</ul>}
      {legacy.length>0 && <><h3>이전 브라우저 데모 주문</h3><ul className="order-items">{legacy.map((old)=><li key={old.id}><a href={'/order/complete?id='+old.id}>{old.id}</a>
        {old.status==='placed'?<button className="text-link" type="button" onClick={()=>onLegacyCancel(old.id)}>기존 주문 취소</button>:<span>취소됨</span>}</li>)}</ul></>}
    </section>}
    {!section && state && <>
      <section><h2>문의 내역</h2>{state.tickets.length?<ul className="record-list">{state.tickets.map((item)=><li key={item.id}><h3>{item.topic}</h3>
        <p>{item.id} · {item.status==='answered'?'데모 답변 완료':'접수됨'}</p>{item.answer && <p>{item.answer}</p>}</li>)}</ul>:<p className="helper">아직 등록한 문의가 없습니다.</p>}
        <a className="text-link" href="/support/inquiry">데모 문의 등록</a>
      </section>
      <section><h2>내가 등록한 후기</h2>{state.ownReviews.length?<ul className="order-items">{state.ownReviews.map((review)=><li key={review.id}>
        <a href={productPath(review.productId)}>{review.remark}</a><span>{review.status==='public'?'공개':review.status==='hidden'?'숨김':'검토 대기'}</span></li>)}</ul>:<p className="helper">수령 처리된 데모 주문에서 후기를 작성할 수 있습니다.</p>}</section>
    </>}
    {(notice || demo.error) && <p role="status" className="inline-status">{notice || demo.error}</p>}
  </section>
}

export function LocalInquiry({ demo }: { demo: DemoController }) {
  const params=new URLSearchParams(location.search)
  const selectedProduct=params.get('product') ?? ''
  const selectedOrder=params.get('order') ?? ''
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  return <section className="container inner-page inquiry-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>문의 데모</h1><p>고른 예시 문의를 로컬에 기록합니다. 실제 메시지나 개인정보를 전송하지 않습니다.</p></div></div>
    <form className="local-fields" onSubmit={async(event)=>{
      event.preventDefault();setBusy(true)
      const form=new FormData(event.currentTarget)
      try {
        const {id}=await demoRequest<{id:string}>('/tickets',{topic:form.get('topic'),productId:form.get('product'),orderId:form.get('order')})
        await demo.refresh();setNotice(id+' 데모 문의가 접수됐습니다.')
      } catch (error) {setNotice(demoMessage(error))}
      finally {setBusy(false)}
    }}>
      <label htmlFor="inquiry-topic">문의 유형</label><select name="topic" id="inquiry-topic">{demoTopics.map((topic)=><option key={topic}>{topic}</option>)}</select>
      <label htmlFor="inquiry-product">제품 (선택)</label><select name="product" id="inquiry-product" defaultValue={selectedProduct}><option value="">없음</option>{products.map(({id,name})=><option key={id} value={id}>{name}</option>)}</select>
      <label htmlFor="inquiry-order">내 데모 주문 (선택)</label><select key={selectedOrder+String(demo.state?.orders.length)} name="order" id="inquiry-order"
        defaultValue={demo.state?.orders.some(({id})=>id===selectedOrder)?selectedOrder:''}><option value="">없음</option>{demo.state?.orders.map(({id})=><option key={id}>{id}</option>)}</select>
      <button className="button" type="submit" disabled={busy || !demo.state}>데모 문의 등록</button>
    </form>
    <p className="inline-status" role="status">{notice || demo.error}</p>
    <a href="/account" className="text-link">문의 내역 보기</a>
  </section>
}


