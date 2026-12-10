import { useId, useState } from 'react'
import { categories, products } from '../catalog'
import { defaultCriteria, encodeCriteria, featureLabels, graphicsTypes, operatingSystems, panelTypes, processorTiers, purposes, rankProducts, readCriteria, resolutions, storageLabel } from '../recommend'
import type { Criteria, FilterKey } from '../recommend'
import type { Variant } from '../demoCommerce'
import { appPath } from '../spatial'
import { ProductGrid } from './DiscoveryPages'
import type { ProductSelection } from './DiscoveryPages'
import './recommendation.css'

type Choice = { id: string; label: string }

export function updateDevice(criteria: Criteria, device: Criteria['device']): Criteria {
  const validModel = products.some(({ id, category }) => id === criteria.model && (device === 'all' || category === device))
  return {
    ...criteria, device, model: validModel ? criteria.model : '',
    ...(device === 'desktop' ? { signal: 'output' as const, screen: '' as const, refresh: '', panel: '' }
      : criteria.device === 'desktop' ? { signal: 'auto' as const } : {}),
  }
}

export function CriteriaFields({ criteria, onChange, deviceFixed = false }: {
  criteria: Criteria
  onChange: (value: Criteria) => void
  deviceFixed?: boolean
}) {
  const key = useId()
  const models = products.filter(({ category }) => criteria.device === 'all' || category === criteria.device)
  const builtIn = criteria.device !== 'desktop'
  const select = <K extends keyof Criteria,>(field: K, label: string, options: readonly Choice[], fallback = '제한 없음') => {
    const formId = key + '-' + field
    return <div className="criteria-field">
      <label htmlFor={formId}>{label}</label>
      <select id={formId} value={String(criteria[field])} onChange={(event) => {
        const value = event.target.value as Criteria[K]
        if (field === 'device') onChange(updateDevice(criteria, value as Criteria['device']))
        else if (field === 'signal' && value === 'output') onChange({ ...criteria, signal: 'output', screen: '', refresh: '', panel: '' })
        else onChange({ ...criteria, [field]: value })
      }}>
        {options[0]?.id !== 'all' && options[0]?.id !== 'auto' && <option value="">{fallback}</option>}
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </div>
  }
  return <>
    <fieldset className="criteria-group">
      <legend>기기와 용도</legend>
      <div className="criteria-fields">
        {!deviceFixed && select('device', '기기 유형', categories)}
        {select('purpose', '사용 목적', purposes)}
        {select('model', '모델', models.map(({ id, name }) => ({ id, label: name })))}
      </div>
    </fieldset>
    <fieldset className="criteria-group">
      <legend>화면과 해상도</legend>
      <div className="criteria-fields">
        {builtIn && select('signal', '화면 기준', [{ id:'auto', label:'기기 유형에 맞게' }, { id:'panel', label:'내장 화면' }, { id:'output', label:'외부 모니터 출력' }])}
        {select('resolution', builtIn ? '해상도' : '외부 출력 해상도', resolutions)}
        {builtIn && criteria.signal !== 'output' && <>
          {select('screen', '화면 크기', [{ id:'compact', label:'13형 미만' }, { id:'wide', label:'13형 이상' }])}
          {select('refresh', '최소 주사율', [90,120,144].map((value) => ({ id:String(value), label:value+' Hz 이상' })))}
          {select('panel', '패널', panelTypes)}
        </>}
      </div>
      <p className="criteria-note">PC는 외부 모니터 출력 기준입니다. 모니터는 포함되지 않습니다.</p>
    </fieldset>
    <fieldset className="criteria-group">
      <legend>주요 사양</legend>
      <div className="criteria-fields">
        {select('memory','최소 메모리',[8,16,32,64].map((value) => ({ id:String(value), label:value+' GB 이상' })))}
        {select('storage','최소 저장 공간',[256,512,1024,2048].map((value) => ({ id:String(value), label:storageLabel(value)+' 이상' })))}
        {select('graphics','그래픽', graphicsTypes)}
        {select('processor','프로세서', processorTiers)}
        {select('os','운영체제 계열', operatingSystems)}
      </div>
    </fieldset>
    <fieldset className="criteria-group">
      <legend>필수 기능</legend>
      <div className="criteria-features">
        {Object.entries(featureLabels).map(([id,label]) => {
          const feature = id as Criteria['features'][number]
          return <label key={id}><input type="checkbox" checked={criteria.features.includes(feature)}
            onChange={(event) => onChange({ ...criteria, features: event.target.checked ? [...criteria.features, feature] : criteria.features.filter((value) => value !== feature) })} />{label}</label>
        })}
      </div>
      <p className="criteria-note">선택한 기능을 모두 지원하는 제품만 보여드립니다.</p>
    </fieldset>
  </>
}

const labelFor: Record<FilterKey, string> = {
  device:'기기 유형', model:'모델', purpose:'사용 목적', resolution:'해상도', signal:'화면 기준', screen:'화면 크기',
  refresh:'최소 주사율', panel:'패널', memory:'최소 메모리', storage:'최소 저장 공간', processor:'프로세서',
  graphics:'그래픽', os:'운영체제', budget:'예산', features:'필수 기능',
}

export function Recommend({ selection, variants }: { selection: ProductSelection; variants: readonly Variant[] }) {
  const [draft, setDraft] = useState(() => ({ ...readCriteria(new URLSearchParams(location.search)), budget: '' }))
  const [applied, setApplied] = useState<Criteria>(draft)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const results = rankProducts(applied,variants)
  const hasCriteria = encodeCriteria(applied).size > 0
  const reasonMap = Object.fromEntries(results.map(({ product, reasons }) => [product.id, reasons]))
  function apply(criteria: Criteria) {
    setDraft(criteria)
    setApplied(criteria)
    const params = encodeCriteria(criteria)
    history.replaceState(history.state, '', appPath('/recommend' + (params.size ? '?' + params : '')))
  }
  const removal = (Object.keys(defaultCriteria) as FilterKey[])
      .filter((field) => field === 'features' ? applied.features.length > 0 : applied[field] !== defaultCriteria[field])
      .flatMap((field) => {
        const relaxed = field === 'device' ? updateDevice(applied,'all') : { ...applied, [field]: defaultCriteria[field] }
        const matches = rankProducts(relaxed,variants).length
        return matches > 0 ? [{ field, relaxed, matches }] : []
      })
  return <section className="container inner-page recommendation">
    <div className="page-intro">
      <div><h1 id="page-title" tabIndex={-1}>내게 맞는 기기 찾기</h1></div>
      <a className="button button-outline" href="/search">전체 상품 검색</a>
    </div>
    <div className="recommend-layout">
    <form className={`criteria-form${advancedOpen ? ' show-advanced' : ''}`} onSubmit={(event) => { event.preventDefault(); apply(draft) }}>
      <CriteriaFields criteria={draft} onChange={setDraft} />
      <button className="advanced-toggle" type="button" aria-expanded={advancedOpen} onClick={() => setAdvancedOpen((open) => !open)}>
        {advancedOpen ? '상세 조건 접기' : '화면·사양·기능 선택'}
      </button>
      <div className="criteria-actions">
        <button type="submit" className="button">추천 결과 보기</button>
        <button type="button" className="text-link" onClick={() => {
          setDraft(defaultCriteria); setApplied(defaultCriteria); setAdvancedOpen(false); history.replaceState(history.state, '', appPath('/recommend'))
        }}>조건 초기화</button>
      </div>
    </form>
    <section className="recommend-results" aria-labelledby="recommend-results-title">
      <h2 id="recommend-results-title">{hasCriteria ? '추천 제품' : '전체 제품'} <span role="status">{results.length}개</span></h2>
      {results.length > 0 && <ProductGrid list items={results.map(({ product }) => product)} selection={selection} reasons={hasCriteria ? reasonMap : undefined} />}
      {results.length === 0 && <div className="empty-state">
        <p>선택한 조건을 모두 만족하는 제품이 없습니다.</p>
        {removal.length > 0 ? <div className="criteria-actions">
          {removal.slice(0,4).map(({ field, relaxed, matches }) => <button className="button button-outline" type="button" key={field}
            onClick={() => apply(relaxed)}>{labelFor[field]} 조건 제외 · {matches}개</button>)}
        </div> : <p>해상도나 최소 사양, 필수 기능 중 우선순위가 낮은 조건부터 조정해 보세요.</p>}
      </div>}
    </section>
    </div>
  </section>
}



