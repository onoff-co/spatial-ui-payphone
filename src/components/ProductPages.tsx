import { useState } from 'react'
import { categoryLabel, maxComparison, maxQuantity, products, specFields } from '../catalog'
import type { CartItem, Product, ProductId } from '../catalog'
import { categoryPath, productPath } from '../spatial'
import { featureLabels } from '../recommend'
import { ProductView } from './ProductView'
import { demoStartingPrice, won } from '../demoCommerce'
import type { LocalReview, Variant } from '../demoCommerce'

export function Detail({ product, cart, selected, saved, onAdd, onBuy, onCompare, onSave, variants, reviews, onBackToRoom }: {
  product: Product
  variants: readonly Variant[]
  reviews: readonly LocalReview[]
  cart: readonly CartItem[]
  selected: readonly ProductId[]
  onAdd: (id: ProductId, option: string, amount: number) => void
  onBuy: (id: ProductId, option: string, amount: number) => void
  saved: readonly ProductId[]
  onSave: (id: ProductId) => void
  onCompare: (id: ProductId) => void
  onBackToRoom?: () => void
}) {
  const [option, setOption] = useState(product.options[0])
  const [notice, setNotice] = useState('')
  const [amount, setAmount] = useState(1)
  const quantity = cart.find((item) => item.id === product.id && item.option === option)?.quantity ?? 0
  const checked = selected.includes(product.id)
  const offers = variants.filter((variant)=>variant.id===product.id)
  const offer = offers.find((variant)=>variant.option===option)
  const available = Math.max(0,Math.min(maxQuantity,offer?.active ? offer.stock : 0) - quantity)
  const moderated = reviews.filter((review)=>review.productId===product.id && review.status==='public')
  const chosenAmount = Math.min(amount, Math.max(1, available))
  return <section className="container inner-page product-editorial">
    <nav className="product-breadcrumbs" aria-label="제품 경로">
      {onBackToRoom && <button className="text-link" type="button" onClick={onBackToRoom}>쇼룸으로 돌아가기</button>}
      <a className="text-link" href={categoryPath(product.category)}>{categoryLabel(product.category)} 컬렉션</a>
    </nav>
    <div className="detail-layout">
      <div className="product-edition">
        <h1 id="page-title" tabIndex={-1} lang="en">{product.name}</h1>
        <p>{product.description}</p>
        <dl aria-label="제품 분류">
          <div><dt>기기</dt><dd>{categoryLabel(product.category)}</dd></div>
          <div><dt>마감</dt><dd>{product.finish}</dd></div>
          <div><dt>판매 상태</dt><dd>데모 제품</dd></div>
        </dl>
      </div>
      <ProductView product={product} />
      <div className="detail-info">
        <h2>제품 구성</h2>
        {offer && <p className="demo-price">예시 단가 {won(offer.price)} · {offer.active && offer.stock ? `데모 재고 ${offer.stock}개` : '데모 주문 불가'}</p>}

        <div className="highlight-details">
          <p>지원 기능 · {product.hardware.features.map((feature) => featureLabels[feature]).join(' · ') || '추가 기능 정보 없음'}</p>
          <p>시연용 사양·가격·수량입니다. 실제 판매·배송·보증 조건은 제공하지 않습니다.</p>
        </div>
        <fieldset className="options">
          <legend>저장 공간 선택</legend>
          <div>{product.options.map((value) => {
            const row = offers.find((entry)=>entry.option===value)
            const unavailable = !row || !row.active || row.stock <= 0
            return <label key={value}>
              <input type="radio" name="storage" disabled={unavailable} checked={option === value} onChange={() => { setOption(value); setNotice(''); setAmount(1) }} />
              {value}{unavailable ? ' · 데모 주문 불가' : ''}</label>
          })}</div>
        </fieldset>
        <div className="toolbar-field quantity-option"><label htmlFor="detail-quantity">수량</label>
          <select id="detail-quantity" disabled={available === 0} value={chosenAmount} onChange={(event) => setAmount(Number(event.target.value))}>
            {Array.from({ length: Math.max(1, available) }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}개</option>)}
          </select>
        </div>
        <div className="flow-actions">
          <button type="button" className="button" disabled={available === 0} onClick={() => {
            onAdd(product.id, option, chosenAmount)
            setNotice(`데모 장바구니에 담았습니다. 이 옵션은 총 ${quantity + chosenAmount}개입니다.`)
          }}>데모 장바구니에 담기</button>
          {quantity === 0 && available > 0 && <button className="button button-outline" type="button" onClick={() => onBuy(product.id, option, chosenAmount)}>바로 주문 체험</button>}
          <button className="text-link save-toggle" type="button" aria-pressed={saved.includes(product.id)} onClick={() => onSave(product.id)}>관심 상품</button>
          <label className="compare-check">
            <input type="checkbox" checked={checked} disabled={!checked && selected.length >= maxComparison} onChange={() => onCompare(product.id)} /> 비교에 담기
          </label>
        </div>
        {quantity > 0 && <a className="text-link cart-link" href="/cart">장바구니 보기</a>}
        <p role="status" className="inline-status">{notice || (quantity >= maxQuantity ? '이 옵션은 최대 9개까지 담을 수 있습니다.' : '')}</p>
      </div>
    </div>
    <section className="detail-specification" aria-labelledby="product-specification">
      <h2 id="product-specification">제품 사양</h2>
        <dl className="spec-list">
          <div><dt>추천 용도</dt><dd>{product.use}</dd></div>
          {specFields.map(({ key, label }) => <div key={key}><dt>{label}</dt><dd>{product.specs[key]}</dd></div>)}
        </dl>
    </section>
    <section className="related-products" aria-labelledby="related-title">
      <h2 id="related-title">같은 유형의 제품</h2>
      <ul>{products.filter(({ category, id }) => category === product.category && id !== product.id)
        .map((item) => <li key={item.id}><a className="text-link" href={productPath(item.id)}>{item.name}</a></li>)}</ul>
      <a href={`/recommend?device=${product.category}&model=${product.id}`} className="text-link">이 모델의 추천 기준 보기</a>
    </section>
    <section className="related-products" aria-labelledby="demo-reviews-title">
      <h2 id="demo-reviews-title">공개된 데모 후기</h2>
      {moderated.length > 0 ? <ul className="order-items">{moderated.map((review)=><li key={review.id}>{review.remark}<span>{review.rating} / 5 · 데모 평가</span></li>)}</ul>
        : <p className="helper">아직 공개된 데모 후기가 없습니다. 실제 고객 리뷰는 표시하지 않습니다.</p>}
      <a className="text-link" href={`/support/inquiry?product=${product.id}`}>이 제품 문의</a>
      <a className="text-link" href="/shipping-returns">배송·교환·반품 안내</a>
    </section>
  </section>
}

export function Compare({ selected, onToggle, variants }: { selected: readonly ProductId[]; onToggle: (id: ProductId) => void; variants: readonly Variant[] }) {
  const [differences, setDifferences] = useState(false)
  const items = selected.flatMap((id) => products.find((product) => product.id === id) ?? [])
  const prices = items.map((product)=>demoStartingPrice(variants,product.id))
  return <section className="container inner-page comparison-page">
    <div className="page-intro"><div>
      <h1 id="page-title" tabIndex={-1}>제품 비교</h1>
      <p>기기를 2~4개 선택하면 화면 크기와 무게 등 예시 사양을 나란히 볼 수 있습니다.</p>
    </div></div>
    <fieldset className="options comparison-options">
      <legend>비교할 기기</legend>
      <div>{products.map((product) => <label key={product.id}>
        <input type="checkbox" checked={selected.includes(product.id)} disabled={selected.length >= maxComparison && !selected.includes(product.id)}
          onChange={() => onToggle(product.id)} /> {product.name}
      </label>)}</div>
    </fieldset>
    <label className="compare-check"><input type="checkbox" checked={differences} onChange={(event) => setDifferences(event.target.checked)} />차이점만 보기</label>
    {items.length < 2 ? <p className="empty-state" role="status">비교할 제품을 {2 - items.length}개 더 선택하세요.</p>
      : <div className="table-scroll" tabIndex={0} role="region" aria-label="제품 비교 표">
        <table>
          <caption className="visually-hidden">선택 제품의 유형과 예시 사양</caption>
          <thead><tr><th scope="col">항목</th>{items.map((product) => <th scope="col" key={product.id}><a href={productPath(product.id)} lang="en">{product.name}</a></th>)}</tr></thead>
          <tbody>
            {(!differences || new Set(items.map((product) => product.category)).size > 1) && <tr><th scope="row">유형</th>{items.map((product) => <td key={product.id}>{categoryLabel(product.category)}</td>)}</tr>}
            {(!differences || new Set(prices).size > 1) && <tr><th scope="row">예시 최저 단가</th>{prices.map((price,index)=><td key={items[index].id}>{price===null?'주문 불가':won(price)}</td>)}</tr>}
            <tr><th scope="row">추천 용도</th>{items.map((product) => <td key={product.id}>{product.use}</td>)}</tr>
            {specFields.filter(({ key }) => !differences || new Set(items.map((product) => product.specs[key])).size > 1).map(({ key, label }) => <tr key={key}>
              <th scope="row">{label}</th>
              {items.map((product) => <td key={product.id}>{product.specs[key]}</td>)}
            </tr>)}
          </tbody>
        </table>
      </div>}
  </section>
}







