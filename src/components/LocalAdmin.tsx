import { useEffect, useState } from 'react'
import { products } from '../catalog'
import { orderLabels, won } from '../demoCommerce'
import type { LocalAdmin, LocalOrder } from '../demoCommerce'
import { DemoApiError, demoMessage, demoRequest } from '../localApi'
import type { DemoController } from '../localApi'

function choices(order: LocalOrder): { key:string; label:string }[] {
  const labels: Partial<Record<LocalOrder['status'],{key:string;label:string}[]>> = {
    placed:[{key:'ship',label:'데모 출고'},{key:'cancel',label:'데모 취소'}],
    shipped:[{key:'deliver',label:'데모 수령 완료'}],
    delivered:[{key:'partial',label:'부분 환불 시뮬레이션'}],
    'return-requested':[{key:'refund',label:'데모 환불 완료'}],
    'exchange-requested':[{key:'exchange',label:'데모 교환 완료'}],
  }
  return labels[order.status] ?? []
}

export function LocalAdminScreen({ demo }: { demo: DemoController }) {
  const [admin,setAdmin]=useState<LocalAdmin|null>(null)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [secret,setSecret]=useState('')
  const [selected,setSelected]=useState('')
  useEffect(()=>{
    if (!demo.state) { if (demo.error) {setLoading(false);setNotice(demo.error)}; return }
    let alive=true
    void demoRequest<LocalAdmin>('/admin').then(
      (state)=>{if(alive){setAdmin(state);setLoading(false)}},
      (error)=>{if(alive){setLoading(false);if(!(error instanceof DemoApiError&&error.status===403))setNotice(demoMessage(error))}},
    )
    return ()=>{alive=false}
  },[Boolean(demo.state),demo.error])
  function fail(error: unknown) {
    if (error instanceof DemoApiError && error.status===403) setAdmin(null)
    setNotice(demoMessage(error))
  }
  async function change(path:string, payload:Record<string,unknown>, message:string) {
    setBusy(true)
    try {
      await demoRequest(path,payload)
      setAdmin(await demoRequest<LocalAdmin>('/admin'))
      void demo.refresh()
      setNotice(message)
    } catch (error) {fail(error)}
    finally {setBusy(false)}
  }
  const variant=admin?.variants.find(({sku})=>sku===selected) ?? admin?.variants[0]
  return <section className="container inner-page admin-sections">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>로컬 데모 관리</h1>
      <p>서버에서 잠금을 검증합니다. 실제 상점이나 고객 기록에는 연결하지 않습니다.</p></div></div>
    {loading ? <p role="status" className="helper">서버 권한 확인 중</p> : !admin ? <form className="local-fields" onSubmit={async(event)=>{
      event.preventDefault();setBusy(true)
      try {setAdmin(await demoRequest<LocalAdmin>('/admin/unlock',{key:secret}));setNotice('데모 관리 모드를 열었습니다.')}
      catch (error) {fail(error)}
      finally {setSecret('');setBusy(false)}
    }}>
      <label htmlFor="admin-secret">로컬 데모 관리자 키</label>
      <input id="admin-secret" type="password" autoComplete="off" value={secret} onChange={(event)=>setSecret(event.target.value)} required />
      <p className="helper">프로젝트의 <code>.payphone-local/admin-access.txt</code> 파일에서 생성된 키를 확인할 수 있습니다.</p>
      <button type="submit" className="button" disabled={busy || !demo.state}>관리 잠금 해제</button>
    </form> : <>
      <nav className="admin-tags" aria-label="데모 관리 영역">
        <a className="text-link" href="#admin-orders">주문</a><a className="text-link" href="#admin-products">예시 상품</a>
        <a className="text-link" href="#admin-support">문의·후기</a><a className="text-link" href="#admin-content">쇼룸</a><a className="text-link" href="#admin-events">작업 기록</a>
        <button className="text-link" type="button" disabled={busy} onClick={async()=>{
          setBusy(true)
          try {await demoRequest('/admin/lock',{});setAdmin(null);setNotice('로컬 관리 모드를 잠갔습니다.')}
          catch(error){fail(error)}
          finally{setBusy(false)}
        }}>관리 모드 잠금</button>
      </nav>
      <dl className="admin-metrics">
        {[['로컬 주문',admin.metrics.orders],['수령·교환 완료',admin.metrics.completed],['처리할 주문',admin.metrics.pending],
          ['예시 승인 합계',won(admin.metrics.simulatedTotal)],['예시 환불 합계',won(admin.metrics.refunds)],
          ['예시 재고 부족 SKU',admin.metrics.low],['답변 대기',admin.metrics.unanswered]]
          .map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <section id="admin-orders"><h2>주문·배송·환불 상태</h2>
        {!admin.orders.length ? <p className="helper">로컬 주문이 없습니다.</p> : <ul className="record-list">{admin.orders.map((order)=><li key={order.id}>
          <div className="record-heading"><h3>{order.id}</h3><span>{orderLabels[order.status]}</span></div>
          <p>예시 합계 {won(order.quote.total)} · 예시 환불 {won(order.refunded)}</p>
          {order.tracking && <p>데모 추적 번호 {order.tracking}</p>}
          <div className="flow-actions">{choices(order).filter(({key})=>key!=='partial').map(({key,label})=><button key={key} disabled={busy} className="button button-outline"
            type="button" onClick={()=>void change('/admin/orders/'+order.id+'/action',{action:key},label+' 상태로 변경했습니다.')}>{label}</button>)}</div>
          {choices(order).some(({key})=>key==='partial') && <form className="flow-actions local-filter" onSubmit={(event)=>{
            event.preventDefault()
            void change('/admin/orders/'+order.id+'/action',{action:'partial',amount:Number(new FormData(event.currentTarget).get('amount'))},'데모 부분 환불을 기록했습니다.')
          }}>
            <label htmlFor={'partial-'+order.id}>예시 환불액</label>
            <input id={'partial-'+order.id} name="amount" type="number" min="1" max={order.quote.total-order.refunded-1} step="1" required />
            <button className="button button-outline" disabled={busy}>부분 환불 기록</button>
          </form>}
        </li>)}</ul>}
      </section>
      <section id="admin-products"><h2>데모 SKU와 재고 관리</h2>
        <p className="helper">변경한 값은 시뮬레이션 주문에서만 사용됩니다.</p>
        {variant && <div className="admin-variant">
          <label htmlFor="admin-sku">데모 SKU</label>
          <select id="admin-sku" value={variant.sku} onChange={(event)=>setSelected(event.target.value)}>
            {admin.variants.map((item)=><option key={item.sku} value={item.sku}>{products.find(({id})=>id===item.id)?.name} · {item.option}</option>)}
          </select>
          <form className="local-filter" key={variant.sku+variant.price+':'+variant.stock+':'+variant.active} onSubmit={(event)=>{
            event.preventDefault()
            const data=new FormData(event.currentTarget)
            void change('/admin/variant',{sku:variant.sku,price:Number(data.get('price')),stock:Number(data.get('stock')),active:data.has('active')},'데모 상품 옵션을 변경했습니다.')
          }}>
            <label htmlFor="demo-unit-price">예시 단가</label>
            <input id="demo-unit-price" name="price" type="number" min="1000" max="20000000" step="1" defaultValue={variant.price} required />
            <label htmlFor="demo-unit-stock">예시 수량</label>
            <input id="demo-unit-stock" name="stock" type="number" min="0" max="999" step="1" defaultValue={variant.stock} required />
            <label className="compare-check"><input name="active" type="checkbox" defaultChecked={variant.active} />데모 주문 가능</label>
            <button className="button button-outline" disabled={busy}>SKU 설정 저장</button>
          </form>
        </div>}
      </section>
      <section id="admin-support"><h2>문의 및 후기 관리</h2>
        {admin.tickets.length ? <ul className="record-list">{admin.tickets.map((item)=><li key={item.id}><h3>{item.id} · {item.topic}</h3><p>{item.answer || '답변 대기'}</p>
          <button className="text-link" type="button" disabled={busy}
            onClick={()=>void change('/admin/tickets/'+item.id+'/action',{action:item.status==='open'?'answer':'reopen'},'데모 문의를 갱신했습니다.')}>{item.status==='open'?'데모 답변 등록':'답변 대기로 되돌리기'}</button>
        </li>)}</ul>:<p className="helper">문의가 없습니다.</p>}
        {admin.reviews.length ? <ul className="record-list">{admin.reviews.map((item)=><li key={item.id}><h3>{item.productId} · {item.rating}점</h3><p>{item.remark} · {item.status==='public'?'공개':item.status==='hidden'?'숨김':'검토 대기'}</p>
          <button className="text-link" type="button" disabled={busy} onClick={()=>void change('/admin/reviews/'+item.id+'/action',{action:item.status==='public'?'hide':'approve'},'후기 표시를 변경했습니다.')}>{item.status==='public'?'후기 숨기기':'데모 후기 공개'}</button>
        </li>)}</ul>:<p className="helper">검토할 후기가 없습니다.</p>}
      </section>
      <section id="admin-content"><h2>쇼룸 전시 및 공지</h2>
        <form className="local-fields" key={admin.settings.featured+admin.settings.notice} onSubmit={(event)=>{
          event.preventDefault()
          const values=new FormData(event.currentTarget)
          void change('/admin/settings',{featured:values.get('featured'),notice:values.get('notice')},'대표 제품과 데모 공지를 저장했습니다.')
        }}>
          <label htmlFor="admin-featured">대표 전시 제품</label>
          <select id="admin-featured" name="featured" defaultValue={admin.settings.featured}><option value="">기본 제품</option>{products.map(({id,name})=><option key={id} value={id}>{name}</option>)}</select>
          <label htmlFor="admin-notice">전시 공지</label>
          <select id="admin-notice" name="notice" defaultValue={admin.settings.notice}><option value="">공지 없음</option><option>전시 제품 구성이 업데이트되었습니다.</option><option>현재 사이트는 거래를 받지 않는 데모입니다.</option></select>
          <button className="button button-outline" disabled={busy}>전시 설정 저장</button>
        </form>
      </section>
      <section id="admin-events"><h2>로컬 작업 기록</h2><ul className="order-items">{admin.events.map((event,i)=><li key={event.created+i}><span>{event.action} · {event.target}</span><time dateTime={event.created}>{new Date(event.created).toLocaleString('ko-KR')}</time></li>)}</ul></section>
    </>}
    {notice && <p className="inline-status" role="status">{notice}</p>}
  </section>
}

