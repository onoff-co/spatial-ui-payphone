import { useState } from 'react'
import { formatQuantity, maxQuantity, products } from '../catalog'
import type { CartItem, ProductId } from '../catalog'
import { productPath } from '../spatial'
import { ProductImage } from './ProductImage'

export function CartPage({ items, onQuantity }: {
  items: readonly CartItem[]
  onQuantity: (id: ProductId, option: string, delta: number) => void
}) {
  const [notice, setNotice] = useState('')
  const count = formatQuantity(items)

  function change(item: CartItem, delta: number) {
    onQuantity(item.id, item.option, delta)
    const product = products.find(({ id }) => id === item.id)!
    setNotice(delta <= -item.quantity ? `${product.name}을 장바구니에서 삭제했습니다.` : `${product.name} 수량을 변경했습니다.`)
  }

  return <section className="container inner-page cart-page">
    <div className="page-intro"><div>
      <h1 id="page-title" tabIndex={-1}>장바구니</h1>
      <p>담은 제품의 구성과 수량을 확인하세요. 이 브라우저에 저장됩니다.</p>
    </div><a className="button button-outline" href="/search">제품 더 둘러보기</a></div>
    {items.length === 0 ? <div className="empty-state cart-empty">
      <p>장바구니에 담긴 제품이 없습니다.</p>
      <a className="button" href="/search">제품 찾기</a>
    </div> : <div className="flow-layout cart-layout">
      <div>
        <p className="cart-count">담은 구성 {items.length}종 · 제품 {count}개</p>
        <ul className="cart-list">{items.map((item) => {
          const product = products.find(({ id }) => id === item.id)!
          const label = `${product.name} ${item.option}`
          return <li className="cart-item" key={`${item.id}-${item.option}`}>
            <a className="cart-art product-art" data-product={item.id} href={productPath(item.id)} aria-label={`${product.name} 제품 상세보기`}>
              <ProductImage product={product} /></a>
            <div className="cart-info">
              <h2><a href={productPath(item.id)} lang="en">{product.name}</a></h2>
              <p>저장 공간 · {item.option}</p>
            </div>
            <div className="cart-controls">
              <div className="stepper" role="group" aria-label={`${label} 수량`}>
                <button type="button" disabled={item.quantity <= 1} aria-label={`${label} 수량 줄이기`} onClick={() => change(item, -1)}>−</button>
                <span>{item.quantity}</span>
                <button type="button" disabled={item.quantity >= maxQuantity} aria-label={`${label} 수량 늘리기`} onClick={() => change(item, 1)}>+</button>
              </div>
              <button type="button" className="text-link" aria-label={`${label} 삭제`} onClick={() => change(item, -item.quantity)}>삭제</button>
            </div>
          </li>
        })}</ul>
      </div>
      <aside className="flow-summary cart-summary" aria-labelledby="cart-summary-title">
        <h2 id="cart-summary-title">담은 제품</h2>
        <dl><div><dt>구성</dt><dd>{items.length}종</dd></div><div><dt>총 수량</dt><dd>{count}개</dd></div></dl>
        <p>제품 상세에서 다른 저장 공간 구성을 확인할 수 있습니다.</p>
        <a className="button button-outline" href="/recommend">다른 제품 찾아보기</a>
      </aside>
    </div>}
    {notice && <p className="inline-status" role="status">{notice}</p>}
  </section>
}
