import { useState } from 'react'
import { formatQuantity, maxQuantity, products } from '../catalog'
import type { CartItem, ProductId } from '../catalog'
import { quoteDemo, won } from '../demoCommerce'
import type { Variant } from '../demoCommerce'
import { cartLineKey, productPath } from '../spatial'
import { ProductImage } from './ProductImage'
import { CostRows } from './LocalCheckout'

export function Cart({ items, variants, onQuantity }: {
  items: readonly CartItem[]; variants: readonly Variant[]; onQuantity: (id: ProductId, option: string, delta: number) => void
}) {
  const [notice,setNotice] = useState('')
  const [excluded,setExcluded] = useState<string[]>([])
  const active = items.filter((item)=>!excluded.includes(cartLineKey(item)))
  const query = new URLSearchParams()
  active.forEach((item)=>query.append('line',cartLineKey(item)))
  const selectedQuote = quoteDemo(active,variants,'delivery','')
  const allQuote = quoteDemo(items,variants,'delivery','')
  return <section className="container inner-page cart-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>장바구니</h1>
      <p>표시 금액과 재고는 모두 시뮬레이션 값입니다. 실제 판매가가 아닙니다.</p></div></div>
    {!items.length ? <div className="empty-state"><p>아직 담은 제품이 없습니다.</p><a className="button button-outline" href="/recommend">맞춤 추천 보기</a></div>
      : <div className="flow-layout">
        <div>
          <div className="cart-selection">
            <button type="button" className="text-link" disabled={!active.length} onClick={()=>{
              active.forEach((item)=>onQuantity(item.id,item.option,-item.quantity))
              setExcluded([]);setNotice('선택한 제품을 삭제했습니다.')
            }}>선택 삭제</button>
          </div>
          <ul className="cart-list">{items.map((item)=>{
            const {id,option,quantity}=item
            const product=products.find((p)=>p.id===id)!
            const variant=variants.find((v)=>v.id===id&&v.option===option)
            const allowed=variant?.active ? Math.min(maxQuantity,variant.stock) : 0
            const name=product.name+' '+option
            function change(delta:number) {
              onQuantity(id,option,delta)
              setNotice(quantity+delta>0?name+' '+(quantity+delta)+'개':name+' 항목을 삭제했습니다.')
            }
            return <li className="cart-item" key={id+option}>
              <div className="cart-art product-art" data-product={id}><ProductImage product={product}/></div>
              <div className="cart-info">
                <label className="compare-check"><input type="checkbox" checked={!excluded.includes(cartLineKey(item))} onChange={(event)=>{
                  const include=event.target.checked
                  setExcluded((old)=>include?old.filter((key)=>key!==cartLineKey(item)):[...old,cartLineKey(item)])
                }} /><span className="visually-hidden">{name} </span>선택</label>
                <h2><a href={productPath(id)}>{product.name}</a></h2><p>{option}</p>
                {variant && <p className="qty-money">데모 {won(variant.price)} × {quantity}개</p>}
                {allowed<quantity && <p className="form-error">{allowed>0?'선택 수량만큼 데모 재고가 없습니다.':'이 옵션은 현재 데모 주문이 불가능합니다.'}</p>}
              </div>
              <div className="cart-controls"><div className="stepper" role="group" aria-label={name+' 수량'}>
                <button type="button" disabled={quantity<=1} aria-label={name+' 수량 줄이기'} onClick={()=>change(-1)}>−</button>
                <span>{quantity}</span><button type="button" disabled={quantity>=allowed} aria-label={name+' 수량 늘리기'} onClick={()=>change(1)}>+</button>
              </div><button type="button" className="text-link" aria-label={name+' 삭제'} onClick={()=>change(-quantity)}>삭제</button></div>
            </li>
          })}</ul>
        </div>
        <aside className="flow-summary" aria-labelledby="cart-summary">
          <h2 id="cart-summary">선택한 제품 {formatQuantity(active)}개</h2>
          {selectedQuote ? <CostRows quote={selectedQuote} /> : <p className="helper">제품과 예시 재고를 확인해 주세요.</p>}
          <div className="flow-actions">
            {allQuote && <a className="button" href="/checkout">전체 데모 주문</a>}
            {selectedQuote && active.length < items.length && <a className="button button-outline" href={'/checkout?'+query.toString()}>선택 제품 주문</a>}
          </div>
        </aside>
      </div>}
    <p role="status" className="visually-hidden">{notice}</p>
  </section>
}

