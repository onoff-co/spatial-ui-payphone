import { useState } from 'react'
import { categoryLabel, maxComparison, maxQuantity, products, specFields } from '../catalog'
import type { CartItem, Product, ProductId } from '../catalog'
import { categoryPath, productPath } from '../spatial'
import { featureLabels } from '../recommend'
import { ProductView } from './ProductView'
import { productDetails } from '../productDetails'
import { ProductImage } from './ProductImage'

export function Detail({ product, selected, saved, cartItems, onCompare, onSave, onAddToCart, onBackToRoom }: {
  product: Product
  selected: readonly ProductId[]
  saved: readonly ProductId[]
  cartItems: readonly CartItem[]
  onSave: (id: ProductId) => void
  onCompare: (id: ProductId) => void
  onAddToCart: (id: ProductId, option: string) => void
  onBackToRoom?: () => void
}) {
  const checked = selected.includes(product.id)
  const [option, setOption] = useState(product.options[0])
  const [cartNotice, setCartNotice] = useState('')
  const quantity = cartItems.find((item) => item.id === product.id && item.option === option)?.quantity ?? 0
  return <section className="container inner-page product-editorial">
    <nav className="product-breadcrumbs" aria-label="제품 경로">
      {onBackToRoom && <button className="text-link" type="button" onClick={onBackToRoom}>쇼룸으로 돌아가기</button>}
      <a className="text-link" href={categoryPath(product.category)}>{categoryLabel(product.category)} 컬렉션</a>
    </nav>
    <div className="detail-layout">
      <div className="product-edition">
        <h1 id="page-title" tabIndex={-1} lang="en">{product.name}</h1>
        <p>{product.description}</p>
        <a className="text-link" href="#product-details">제품 상세보기</a>
        <dl aria-label="제품 분류">
          <div><dt>기기</dt><dd>{categoryLabel(product.category)}</dd></div>
          <div><dt>마감</dt><dd>{product.finish}</dd></div>
        </dl>
      </div>
      <ProductView product={product} />
      <div className="detail-info">
        <h2>제품 특징</h2>

        <div className="highlight-details">
          <p>지원 기능 · {product.hardware.features.map((feature) => featureLabels[feature]).join(' · ') || '추가 기능 정보 없음'}</p>
          <p>저장 구성 · {product.options.join(' · ')}</p>
        </div>
        <div className="detail-cart">
          <label htmlFor="detail-storage">저장 공간</label>
          <select id="detail-storage" value={option} onChange={(event) => { setOption(event.target.value); setCartNotice('') }}>
            {product.options.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <button className="button" type="button" disabled={quantity >= maxQuantity} onClick={() => {
            onAddToCart(product.id, option)
            setCartNotice(`${product.name} ${option} 구성을 장바구니에 담았습니다.`)
          }}>장바구니 담기</button>
          {quantity > 0 && <a className="text-link" href="/cart">장바구니 보기 · {quantity}개</a>}
          {cartNotice && <p className="inline-status" role="status">{cartNotice}</p>}
        </div>
        <div className="flow-actions">
          <button className="text-link save-toggle" type="button" aria-pressed={saved.includes(product.id)} onClick={() => onSave(product.id)}>관심 상품</button>
          <label className="compare-check">
            <input type="checkbox" checked={checked} disabled={!checked && selected.length >= maxComparison} onChange={() => onCompare(product.id)} /> 비교에 담기
          </label>
        </div>
      </div>
    </div>
    <section className="product-detail-story" id="product-details" aria-labelledby="product-details-title">
      <div className="product-detail-story-heading">
        <h2 id="product-details-title">제품 상세보기</h2>
        <p>{product.name}의 주요 구성과 활용을 살펴보세요.</p>
      </div>
      <div className="product-detail-story-content">
        {productDetails[product.id].map(({ title, text }) => <div key={title}>
          <h3>{title}</h3><p>{text}</p>
        </div>)}
      </div>
    </section>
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
  </section>
}

export function Compare({ selected, onToggle }: { selected: readonly ProductId[]; onToggle: (id: ProductId) => void }) {
  const [differences, setDifferences] = useState(false)
  const items = selected.flatMap((id) => products.find((product) => product.id === id) ?? [])
  return <section className="container inner-page comparison-page">
    <div className="page-intro"><div>
      <h1 id="page-title" tabIndex={-1}>제품 비교</h1>
      <p>기기를 2~4개 선택하면 화면 크기와 무게 등 주요 사양을 나란히 볼 수 있습니다.</p>
    </div></div>
    <fieldset className="options comparison-options">
      <legend>비교할 기기</legend>
      <div>{products.map((product) => <label key={product.id}>
        <input type="checkbox" checked={selected.includes(product.id)} disabled={selected.length >= maxComparison && !selected.includes(product.id)}
          onChange={() => onToggle(product.id)} /> {product.name}
      </label>)}</div>
    </fieldset>
    <label className="compare-check"><input type="checkbox" checked={differences} disabled={items.length < 2} onChange={(event) => setDifferences(event.target.checked)} />차이점만 보기</label>
    {items.length < 2 ? <p className="empty-state" role="status">비교할 제품을 {2 - items.length}개 더 선택하세요.</p>
      : <div className="table-scroll" tabIndex={0} role="region" aria-label="제품 비교 표">
        <table>
          <caption className="visually-hidden">선택 제품의 유형과 주요 사양</caption>
          <thead><tr><th scope="col">항목</th>{items.map((product) => <th scope="col" key={product.id}>
            <a className="compare-product-link" href={productPath(product.id)}><ProductImage product={product} /><span lang="en">{product.name}</span></a>
          </th>)}</tr></thead>
          <tbody>
            {(!differences || new Set(items.map((product) => product.category)).size > 1) && <tr><th scope="row">유형</th>{items.map((product) => <td key={product.id}>{categoryLabel(product.category)}</td>)}</tr>}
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







