import { demoStartingPrice, seedVariants, won } from './demoCommerce.ts'
import type { Variant } from './demoCommerce.ts'
import { categories, products } from './catalog.ts'
import type { Category, Feature, Product, ProductId, Resolution } from './catalog.ts'

export const purposes = [
  { id: 'work', label: '업무' }, { id: 'creative', label: '디자인·편집' },
  { id: 'development', label: '개발' }, { id: 'gaming', label: '게이밍' },
  { id: 'mobility', label: '휴대' }, { id: 'study', label: '학습' },
] as const

export const resolutions = [
  { id: 'fhd', label: 'FHD급' }, { id: 'qhd', label: 'QHD급' }, { id: 'uhd', label: '4K UHD급' },
] as const
export const featureLabels: Readonly<Record<Feature, string>> = {
  touch: '터치 화면', pen: '펜 입력', keyboard: '키보드 연결', usb4: 'USB4',
  hdmi: 'HDMI', cellular: '셀룰러', 'ram-upgrade': '메모리 확장', 'ssd-upgrade': 'SSD 확장',
}
export const processorTiers = [
  { id: 'efficient', label: '저전력형' }, { id: 'balanced', label: '균형형' }, { id: 'performance', label: '고성능형' },
] as const
export const graphicsTypes = [
  { id: 'integrated', label: '내장 그래픽' }, { id: 'dedicated', label: '외장 그래픽' },
] as const
export const operatingSystems = [
  { id: 'windows', label: 'Windows 계열' }, { id: 'tablet', label: '태블릿 OS' },
] as const
export const panelTypes = [{ id: 'ips', label: 'IPS LCD' }, { id: 'oled', label: 'OLED' }] as const

export interface Criteria {
  device: Category
  model: ProductId | ''
  purpose: string
  resolution: Resolution | ''
  signal: 'auto' | 'panel' | 'output'
  screen: '' | 'compact' | 'wide'
  refresh: string
  memory: string
  storage: string
  processor: string
  graphics: string
  os: string
  panel: string
  budget: string
  features: Feature[]
}

export const defaultCriteria: Criteria = {
  device: 'all', model: '', purpose: '', resolution: '', signal: 'auto', screen: '',
  refresh: '', memory: '', storage: '', processor: '', graphics: '', os: '', panel: '', budget: '', features: [],
}
export type FilterKey = keyof Criteria
export function readCriteria(params: URLSearchParams): Criteria {
  const choice = <T extends string>(key: string, values: readonly T[], fallback: T | '' = '') => values.find((value) => value === params.get(key)) ?? fallback
  return {
    device: categories.find(({ id }) => id === params.get('device'))?.id ?? 'all',
    model: products.find(({ id }) => id === params.get('model'))?.id ?? '',
    purpose: choice('purpose', purposes.map(({ id }) => id)),
    resolution: choice('resolution', resolutions.map(({ id }) => id)),
    signal: params.get('signal') === 'output' ? 'output' : params.get('signal') === 'panel' ? 'panel' : 'auto',
    screen: choice('screen', ['compact','wide'] as const),
    refresh: choice('refresh', ['90','120','144']),
    memory: choice('memory', ['8','16','32','64']),
    storage: choice('storage', ['256','512','1024','2048']),
    processor: choice('processor', processorTiers.map(({ id }) => id)),
    graphics: choice('graphics', graphicsTypes.map(({ id }) => id)),
    os: choice('os', operatingSystems.map(({ id }) => id)),
    panel: choice('panel', panelTypes.map(({ id }) => id)),
    budget: choice('budget',['600000','1000000','1500000','2200000']),
    features: Array.from(new Set(params.getAll('feature').filter((id): id is Feature => Object.hasOwn(featureLabels,id)))),
  }
}

export function encodeCriteria(criteria: Criteria) {
  const params = new URLSearchParams()
  for (const key of Object.keys(defaultCriteria) as FilterKey[]) {
    if (key === 'features') criteria.features.forEach((feature) => params.append('feature', feature))
    else if (criteria[key] !== defaultCriteria[key]) params.set(key, criteria[key])
  }
  return params
}

export function parseMinimum(value: string) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed * (value.toUpperCase().includes('TB') ? 1024 : 1) : 0
}
export const resolutionLabel = (id: string) => resolutions.find((value) => value.id === id)?.label ?? ''
export const storageLabel = (gb: number) => gb >= 1024 ? gb / 1024 + ' TB' : gb + ' GB'

export function matchesCriteria(product: Product, criteria: Criteria, variants: readonly Variant[] = seedVariants()) {
  const { hardware } = product
  const screen = hardware.screen
  const price = criteria.budget ? demoStartingPrice(variants,product.id) : null
  return (criteria.device === 'all' || product.category === criteria.device)
    && (!criteria.model || criteria.model === product.id)
    && (!criteria.purpose || hardware.purposes.includes(criteria.purpose))
    && (!criteria.resolution || (criteria.signal === 'panel'
      ? screen?.resolution === criteria.resolution : criteria.signal === 'output'
        ? hardware.output.includes(criteria.resolution) : (screen?.resolution ?? '') === criteria.resolution || (!screen && hardware.output.includes(criteria.resolution))))
    && (!criteria.screen || Boolean(screen && (criteria.screen === 'compact' ? screen.size < 13 : screen.size >= 13)))
    && (!criteria.refresh || Boolean(screen && screen.refresh >= Number(criteria.refresh)))
    && (!criteria.panel || screen?.panel === criteria.panel)
    && (!criteria.memory || hardware.memory >= Number(criteria.memory))
    && (!criteria.storage || product.options.some((option) => parseMinimum(option) >= Number(criteria.storage)))
    && (!criteria.processor || hardware.processor === criteria.processor)
    && (!criteria.graphics || hardware.graphics === criteria.graphics)
    && (!criteria.os || hardware.os === criteria.os)
    && (!criteria.budget || (price !== null && price <= Number(criteria.budget)))
    && criteria.features.every((feature) => hardware.features.includes(feature))
}

export function explainMatches(product: Product, criteria: Criteria, variants: readonly Variant[] = seedVariants()) {
  const { hardware } = product
  const price = criteria.budget ? demoStartingPrice(variants,product.id) : null
  const notes = [
    price !== null ? "예시 단가 " + won(price) : "",
    criteria.model ? '선택한 모델' : '',
    criteria.purpose ? (purposes.find(({ id }) => id === criteria.purpose)?.label ?? '') + ' 용도' : '',
    criteria.resolution ? (criteria.signal === 'output' || !hardware.screen ? '외부 출력 ' : '내장 화면 ') + resolutionLabel(criteria.resolution) : '',
    ...criteria.features.map((feature) => featureLabels[feature]),
    criteria.memory ? `메모리 ${hardware.memory} GB` : '',
    criteria.storage ? `${storageLabel(Number(criteria.storage))} 이상 옵션` : '',
    criteria.refresh ? `${hardware.screen?.refresh} Hz` : '',
    criteria.graphics ? (graphicsTypes.find(({ id }) => id === hardware.graphics)?.label ?? '') : '',
    criteria.processor ? (processorTiers.find(({ id }) => id === hardware.processor)?.label ?? '') : '',
    criteria.panel ? (panelTypes.find(({ id }) => id === hardware.screen?.panel)?.label ?? '') : '',
  ].filter(Boolean)
  return notes.length ? notes : [product.use, product.specs.memory + ' 메모리']
}

export function rankProducts(criteria: Criteria, variants: readonly Variant[] = seedVariants()) {
  return products.filter((product) => matchesCriteria(product, criteria, variants)).map((product, position) => ({
    product, reasons: explainMatches(product, criteria, variants),
    order: criteria.purpose && product.hardware.purposes[0] === criteria.purpose ? position - products.length : position,
  })).sort((a,b) => a.order - b.order)
}



