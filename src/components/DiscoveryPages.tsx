import { defaultCriteria, rankProducts } from '../recommend'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { categories, maxComparison, products } from '../catalog'
import type { Category, Product, ProductId } from '../catalog'
import { mockCatalog, purposes } from '../discovery'
import { appPath, productPath } from '../spatial'
import { ProductImage } from './ProductImage'

export interface ProductSelection {
  selected: readonly ProductId[]
  saved: readonly ProductId[]
  onCompare: (id: ProductId) => void
  onSave: (id: ProductId) => void
}

export function ProductGrid({ items, selection, list = false, reasons }: { items: readonly Product[]; selection: ProductSelection; list?: boolean; reasons?: Partial<Record<ProductId, readonly string[]>> }) {
  if (!items.length) return <p className="empty-state">조건에 맞는 제품이 없습니다.</p>
  return <div className={list ? 'catalog-grid catalog-list' : 'catalog-grid'}>
    {items.map((product) => {
      const checked = selection.selected.includes(product.id)
      const saved = selection.saved.includes(product.id)
      return <article className="catalog-product" key={product.id} aria-labelledby={`name-${product.id}`}>
        <a href={productPath(product.id)} className="product-art" data-product={product.id}
          aria-label={`${product.name} 제품 상세`}><ProductImage product={product} /></a>
        <div className="product-body">
          <p className="product-meta">{product.finish} · {product.specs.weight} · {product.specs.memory}</p>
          <h2 id={`name-${product.id}`} lang="en">{product.name}</h2>
          <p>{product.description}</p>
          {reasons?.[product.id] && <p className="match-reasons">조건 일치 · {reasons[product.id]?.join(" · ")}</p>}
          <div className="product-actions">
            <a className="text-link" href={productPath(product.id)}>제품 상세보기<span className="visually-hidden"> {product.name}</span></a>
            {reasons && <a className="text-link" href={`/showroom?model=${product.id}`}>쇼룸에서 보기<span className="visually-hidden"> {product.name}</span></a>}
            <label className="compare-check">
              <input type="checkbox" checked={checked} disabled={!checked && selection.selected.length >= maxComparison}
                onChange={() => selection.onCompare(product.id)} />
              <span className="visually-hidden">{product.name} </span>비교
            </label>
            <button type="button" className="text-link save-toggle" aria-pressed={saved} onClick={() => selection.onSave(product.id)}>
              관심 상품<span className="visually-hidden"> {product.name}</span>
            </button>
          </div>
        </div>
      </article>
    })}
  </div>
}

export function PurposeDiscovery({ purpose, onPurpose }: { purpose:string; onPurpose:(value:string)=>void }) {
  const active = purposes.find((item) => item.id === purpose) ?? purposes[0]
  const items = rankProducts({ ...defaultCriteria,purpose:active.id }).map(({product})=>product)
  const featured = items[0]
  return <section className="container work-gallery" aria-labelledby="purpose-title">
    <div className="work-gallery-intro home-section-head">
      <h2 id="purpose-title">어떤 작업에<br />쓰시나요?</h2>
      <p>용도를 선택하면 첫 화면의 전시 제품과 추천이 함께 바뀝니다.</p>
      <div className="work-choices" role="group" aria-label="사용 목적">{purposes.map(({id,label})=>
        <button type="button" key={id} aria-pressed={id===active.id} onClick={()=>onPurpose(id)}>{label}</button>)}</div>
      <a href={`/recommend?purpose=${active.id}`} className="button button-outline">선택한 용도로 추천 받기</a>
    </div>
    <div className="work-gallery-results" aria-live="polite">
      {featured && <article className="work-feature">
        <a className="product-art" href={productPath(featured.id)} data-product={featured.id}
          aria-label={featured.name+' 제품 상세'}><ProductImage product={featured} /></a>
        <div className="work-feature-copy">
          <p>{active.label} 추천</p><h3><a href={productPath(featured.id)} lang="en">{featured.name}</a></h3>
          <p>{featured.description}</p><a className="text-link" href={productPath(featured.id)}>제품 상세보기</a>
        </div>
      </article>}
      {items.length > 1 && <ul className="work-other-products">{items.slice(1).map((product)=>
        <li key={product.id}><a className="text-link" href={productPath(product.id)}>{product.name}</a><span>{product.use}</span></li>)}</ul>}
    </div>
  </section>
}
export function Search({ selection, recent, onSearch }: { selection: ProductSelection; recent: readonly string[]; onSearch: (term: string) => void }) {
  const url = new URLSearchParams(location.search)
  const [term, setTerm] = useState(url.get('q') ?? '')
  const [query, setQuery] = useState(term)
  const [category, setCategory] = useState<Category>(categories.find(({ id }) => id === url.get('category'))?.id ?? 'all')
  const [purpose, setPurpose] = useState(url.get('purpose') ?? '')
  const listId = useId()
  const [limit, setLimit] = useState(4)
  const items = mockCatalog.search({ term: query, category, purpose })
  const rewrite = (q: string, group: string, purposeId: string) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (group !== 'all') params.set('category', group)
    if (purposeId) params.set('purpose', purposeId)
    history.replaceState(history.state, '', appPath('/search' + (params.size ? '?' + params : '')))
  }
  function run(event?: FormEvent, text = term) {
    event?.preventDefault()
    const normalized = text.trim().slice(0, 80)
    setTerm(normalized)
    setQuery(normalized)
    setLimit(4)
    if (normalized) onSearch(normalized)
    rewrite(normalized, category, purpose)
  }
  return <section className="container inner-page search-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>제품 검색</h1><p>모델명 또는 사양으로 검색할 수 있습니다.</p></div><a className="button button-outline" href="/recommend">조건 맞춤 추천</a></div>
    <form className="search-form" onSubmit={run} role="search">
      <label htmlFor="product-query">검색어</label>
      <div><input type="search" id="product-query" value={term} list={listId} maxLength={80} onChange={(event) => setTerm(event.target.value)} />
        <datalist id={listId}>{products.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
        <button type="submit" className="button">검색</button>
        <button type="button" className="text-link" onClick={() => {
          setCategory('all'); setPurpose(''); setTerm(''); setQuery(''); rewrite('', 'all', '')
        }}>초기화</button>
      </div>
    </form>
    {recent.length > 0 && <div className="recent-search"><p>최근 검색어</p>
      {recent.map((text) => <button type="button" className="text-link" key={text} onClick={() => run(undefined, text)}>{text}</button>)}
    </div>}
    <div className="collection-toolbar filter-row">
      <div className="toolbar-field"><label htmlFor="search-category">유형</label>
        <select id="search-category" value={category} onChange={(event) => {
          const value = event.target.value as Category
          setCategory(value); rewrite(query, value, purpose)
        }}>{categories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
      </div>
      <div className="toolbar-field"><label htmlFor="search-purpose">용도</label>
        <select id="search-purpose" value={purpose} onChange={(event) => {
          setPurpose(event.target.value); rewrite(query, category, event.target.value)
        }}><option value="">전체</option>{purposes.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
      </div>
      <span className="result-count" role="status">제품 {items.length}개</span>
    </div>
    <ProductGrid items={items.slice(0, limit)} selection={selection} list />
    {items.length > limit && <button type="button" className="button button-outline" onClick={() => setLimit((current) => current + 4)}>검색 결과 더 보기</button>}
  </section>
}

export function Wishlist({ selection }: { selection: ProductSelection }) {
  return <section className="container inner-page wishlist-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>관심 상품</h1><p>이 브라우저에서 저장한 제품입니다.</p></div></div>
    {selection.saved.length ? <ProductGrid items={products.filter(({ id }) => selection.saved.includes(id))} selection={selection} list />
      : <div className="empty-state"><p>저장한 제품이 없습니다.</p><a href="/search" className="button button-outline">상품 탐색</a></div>}
  </section>
}


export function HomeIntelligence() {
  const [id, setId] = useState<ProductId>('form-16')
  const product = mockCatalog.get(id)!
  return <section className="container intelligence" aria-labelledby="spec-title">
    <div className="section-intro"><h2 id="spec-title">한눈에 보는 핵심 사양</h2><p>제품을 선택해 사양을 살펴보세요.</p></div>
    <div className="intelligence-grid">
      <div className="toolbar-field"><label htmlFor="spec-picker">기기 선택</label>
        <select id="spec-picker" value={id} onChange={(event) => setId(event.target.value as ProductId)}>
          {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <dl className="spec-list" aria-live="polite">
        <div><dt>화면</dt><dd>{product.specs.display}</dd></div><div><dt>메모리</dt><dd>{product.specs.memory}</dd></div>
        <div><dt>저장 공간</dt><dd>{product.specs.storage}</dd></div><div><dt>무게</dt><dd>{product.specs.weight}</dd></div>
      </dl>
    </div>
    <a className="text-link" href={productPath(product.id)}>제품 상세보기</a>
  </section>
}






