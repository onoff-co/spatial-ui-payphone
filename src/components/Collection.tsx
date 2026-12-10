import { useEffect, useRef, useState } from 'react'
import { categories, categoryLabel, filterProducts, maxComparison, products } from '../catalog'
import { mockCatalog } from '../discovery'
import { encodeCriteria, matchesCriteria, readCriteria } from '../recommend'
import { appPath, categoryPath } from '../spatial'
import type { Device } from '../spatial'
import type { Variant } from '../demoCommerce'
import { ProductImage } from './ProductImage'
import { ProductGrid } from './DiscoveryPages'
import type { ProductSelection } from './DiscoveryPages'
import { CriteriaFields, updateDevice } from './Recommendation'

const devices = categories.filter(({ id }) => id !== 'all')
const featured = ['forge-tower','form-16','slate-12'].map((id) => products.find((product) => product.id === id)!)
const intro: Record<Device, string> = {
  desktop: '타워형과 미니 PC를 고르고, 그래픽·메모리·외부 화면 출력을 비교해 보세요.',
  laptop: '화면이 넓은 작업용 모델과 휴대하기 가벼운 모델을 비교해 보세요.',
  tablet: '필기와 시안 검토, 이동 중 독서에 맞는 화면 크기를 찾아보세요.',
}

export function HomeCollection() {
  return <section className="container home-collection" aria-labelledby="collection-title">
    <div className="section-intro home-section-head">
      <div><h2 id="collection-title">기기별로 둘러보기</h2><p>작업하는 장소와 방식에 맞는 제품군을 고르세요.</p></div>
      <a href="/search" className="text-link">전체 제품 검색</a>
    </div>
    <div className="home-category-grid">
      {featured.map((product) => <article className={`category-display category-display-${product.category}`} key={product.id}>
        <a href={categoryPath(product.category)} className="gallery-category">
          <div className="product-art" data-product={product.id}><ProductImage product={product} /></div>
          <div className="gallery-category-label">
            <div><h3>{categoryLabel(product.category)}</h3>
              <p>{({desktop:'편집과 개발 작업에 맞는 본체',laptop:'이동과 작업을 한 기기로',tablet:'가볍게 읽고 그리고 기록하기'})[product.category]}</p></div>
            <span>컬렉션 보기</span>
          </div>
        </a>
      </article>)}
    </div>
  </section>
}
export function Collection({ category, selection, variants }: { category: Device; selection: ProductSelection; variants: readonly Variant[] }) {
  const filterPanel = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 60rem)')
    const sync = () => { if (filterPanel.current) filterPanel.current.open = media.matches }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  const [filters, setFilters] = useState(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('sort') === 'price') params.delete('sort')
    params.delete('budget')
    return params
  })
  const constraints = { ...updateDevice(readCriteria(filters), category), budget: '' }
  const use = filters.get('use') ?? ''
  const list = filters.get('view') === 'list'
  const term = filters.get('q') ?? ''
  const items = [...mockCatalog.search({ category, term, sort: filters.get('sort') ?? '' })
    .filter((product) => (!use || product.use === use) && matchesCriteria(product, constraints, variants))]
  const hardFilters = encodeCriteria(constraints)
  hardFilters.delete('device')
  if (category === 'desktop') hardFilters.delete('signal')
  const activeCount = Array.from(hardFilters).length
  const tags = [
    term && '검색어 · ' + term,
    use && '용도 · ' + use,
    activeCount > 0 && '세부 조건 · ' + activeCount + '개',
  ].filter(Boolean)

  function setParams(next: URLSearchParams) {
    history.replaceState(history.state, '', appPath(categoryPath(category) + (next.size ? '?' + next : '')))
    setFilters(next)
  }
  function apply(param?: string, value?: string) {
    const next = new URLSearchParams(param ? filters : '')
    if (param && value) next.set(param, value)
    else if (param) next.delete(param)
    setParams(next)
  }
  return <section className="container inner-page collection-page">
    <div className="page-intro">
      <div><h1 id="page-title" tabIndex={-1}>{categoryLabel(category)}</h1><p>{intro[category]}</p></div>
      <nav className="gallery-nav" aria-label="제품 카테고리">
        {devices.map(({ id, label }) => <a key={id} href={categoryPath(id as Device)} aria-current={category === id ? 'page' : undefined}>{label}</a>)}
      </nav>
    </div>
    <div className="shop-shelf">
      <details className="shop-filters collection-filters" ref={filterPanel}>
      <summary>상품 검색·필터{(tags.length > 0 || filters.get('sort')) && <span>조건 적용 중</span>}</summary>
    <div className="collection-toolbar filter-row">
      <div className="toolbar-field"><label htmlFor="catalog-query">모델·사양 검색</label><input id="catalog-query" className="catalog-keyword"
         type="search" value={term} onChange={(event) => apply('q', event.target.value)} /></div>
      <div className="toolbar-field"><label htmlFor="use-filter">용도</label><select value={use} id="use-filter" onChange={(e) => apply('use', e.target.value)}>
        <option value="">전체</option>{filterProducts(category).map((product) => <option key={product.id}>{product.use}</option>)}
      </select></div>
      <div className="toolbar-field"><label htmlFor="sort-filter">정렬</label><select id="sort-filter" value={filters.get('sort') ?? ''} onChange={(e) => apply('sort', e.target.value)}>
        <option value="">기본</option><option value="light">가벼운 순</option>{category !== 'desktop' && <option value="display">화면 큰 순</option>}
      </select></div>
      <button className="text-link" type="button" onClick={() => apply()}>필터 초기화</button>
    </div>
    <details className="catalog-advanced" data-active={activeCount > 0}>
      <summary>해상도 · 기능 · 사양 · 모델 필터{activeCount > 0 ? ` (${activeCount})` : ''}</summary>
      <CriteriaFields criteria={constraints} deviceFixed onChange={(next) => {
        const params = encodeCriteria(next)
        params.delete('device')
        if (category === 'desktop') params.delete('signal')
        for (const setting of ['use','view','sort','q']) {
          const old = filters.get(setting)
          if (old) params.set(setting, old)
        }
        setParams(params)
      }} />
    </details>
      </details>
      <div className="shop-results">
    {tags.length > 0 && <ul className="catalog-tags" aria-label="적용한 조건">{tags.map((tag) => <li key={String(tag)}>{tag}</li>)}</ul>}
    <div className="catalog-controls">
      <span role="status" className="result-count">제품 {items.length}개</span>
      <div className="gallery-nav" role="group" aria-label="제품 보기 방식">
        <button type="button" aria-pressed={!list} onClick={() => apply('view', '')}>갤러리</button>
        <button type="button" aria-pressed={list} onClick={() => apply('view', 'list')}>목록</button>
      </div>
      <a className="button button-outline compare-link" href="/compare">제품 비교 <span>{selection.selected.length}/{maxComparison}</span></a>
    </div>
    <ProductGrid items={items} selection={selection} list={list} />
    <div className="collection-discovery-links">
      <a className="text-link" href={`/recommend?device=${category}`}>맞춤 추천</a>
      <a className="text-link" href={`/showroom?device=${category}`}>공간에서 보기</a>
    </div>
      </div>
    </div>
  </section>
}







