export const categories = [
  { id: 'all', label: '전체' },
  { id: 'laptop', label: '노트북' },
  { id: 'tablet', label: '태블릿' },
  { id: 'desktop', label: '데스크톱 PC' },
] as const

export type Category = (typeof categories)[number]['id']
export type ProductId = 'form-16' | 'air-13' | 'slate-12' | 'slate-10' | 'forge-tower' | 'core-s'

export const specFields = [
  { key: 'display', label: '화면' },
  { key: 'memory', label: '메모리' },
  { key: 'storage', label: '저장 공간' },
  { key: 'weight', label: '무게' },
  { key: 'cpu', label: '프로세서' },
  { key: 'gpu', label: '그래픽' },
  { key: 'panel', label: '패널·주사율' },
  { key: 'output', label: '외부 화면 출력' },
  { key: 'connectivity', label: '연결 및 확장' },
  { key: 'battery', label: '배터리 용량' },
  { key: 'os', label: '운영체제 계열' },
] as const

type SpecKey = (typeof specFields)[number]['key']

export type Resolution = 'fhd' | 'qhd' | 'uhd'
export type Feature = 'touch' | 'pen' | 'keyboard' | 'usb4' | 'hdmi' | 'cellular' | 'ram-upgrade' | 'ssd-upgrade'
export interface Hardware {
  memory: number
  processor: 'efficient' | 'balanced' | 'performance'
  graphics: 'integrated' | 'dedicated'
  os: 'windows' | 'tablet'
  screen: { size: number; resolution: Resolution; panel: 'ips' | 'oled'; refresh: number } | null
  output: readonly Resolution[]
  features: readonly Feature[]
  purposes: readonly string[]
}

export interface Product {
  id: ProductId
  name: string
  category: Exclude<Category, 'all'>
  finish: string
  description: string
  use: string
  imageAlt: string
  specs: Record<SpecKey, string>
  hardware: Hardware
  options: readonly [string, ...string[]]
}

export const products: readonly Product[] = [
  {
    id: 'form-16', name: 'Form 16', category: 'laptop', finish: '그래파이트',
    description: '문서와 작업 화면을 나란히 펼쳐 두기 좋은 16형 노트북.',
    use: '편집 및 멀티태스킹',
    imageAlt: '어두운 원형 받침 위에 떠 있는 그래파이트 노트북',
    specs: { display: '16형 · 2560 × 1600', memory: '32 GB', storage: '512 GB / 1 TB', weight: '1.75 kg', cpu: '고성능형 예시 CPU', gpu: '외장 그래픽', panel: 'OLED · 120 Hz', output: '최대 4K UHD급', connectivity: 'USB4 · HDMI · Wi-Fi', battery: '72 Wh', os: 'Windows 계열' },
    hardware: { memory: 32, processor: 'performance', graphics: 'dedicated', os: 'windows', screen: { size: 16, resolution: 'qhd', panel: 'oled', refresh: 120 }, output: ['fhd','qhd','uhd'], features: ['usb4','hdmi'], purposes: ['creative','work','development','gaming'] },
    options: ['512 GB', '1 TB'],
  },
  {
    id: 'air-13', name: 'Air 13', category: 'laptop', finish: '실버',
    description: '이동이 잦은 날, 가방에 넣고 다니기 좋은 13형 노트북.',
    use: '이동 및 문서 작업',
    imageAlt: '밝은 회색 바닥 위에 떠 있는 얇은 실버 노트북',
    specs: { display: '13형 · 1920 × 1200', memory: '16 GB', storage: '256 GB / 512 GB', weight: '1.12 kg', cpu: '저전력형 예시 CPU', gpu: '내장 그래픽', panel: 'IPS LCD · 60 Hz', output: '최대 4K UHD급', connectivity: 'USB4 · Wi-Fi', battery: '51 Wh', os: 'Windows 계열' },
    hardware: { memory: 16, processor: 'efficient', graphics: 'integrated', os: 'windows', screen: { size: 13, resolution: 'fhd', panel: 'ips', refresh: 60 }, output: ['fhd','qhd','uhd'], features: ['usb4'], purposes: ['mobility','work','study'] },
    options: ['256 GB', '512 GB'],
  },
  {
    id: 'slate-12', name: 'Slate 12', category: 'tablet', finish: '그래파이트',
    description: 'PDF에 메모하거나 작업 시안을 보기 좋은 12형 태블릿.',
    use: '필기 및 시안 검토',
    imageAlt: '붉은 추상 이미지가 표시된 그래파이트 태블릿',
    specs: { display: '12형 · 2400 × 1600', memory: '8 GB', storage: '128 GB / 256 GB', weight: '590 g', cpu: '균형형 예시 SoC', gpu: '내장 그래픽', panel: 'OLED · 120 Hz', output: '최대 FHD급', connectivity: 'Wi-Fi · 펜 · 키보드 연결', battery: '33 Wh', os: '태블릿 OS' },
    hardware: { memory: 8, processor: 'balanced', graphics: 'integrated', os: 'tablet', screen: { size: 12, resolution: 'qhd', panel: 'oled', refresh: 120 }, output: ['fhd'], features: ['pen','touch','keyboard'], purposes: ['creative','study','work'] },
    options: ['128 GB', '256 GB'],
  },
  {
    id: 'slate-10', name: 'Slate Mini', category: 'tablet', finish: '실버',
    description: '이동 중 읽고 기록하기 좋은 10형 태블릿.',
    use: '독서 및 간단한 메모',
    imageAlt: '올리브 회색 추상 이미지가 표시된 작은 실버 태블릿',
    specs: { display: '10형 · 1920 × 1280', memory: '6 GB', storage: '64 GB / 128 GB', weight: '430 g', cpu: '저전력형 예시 SoC', gpu: '내장 그래픽', panel: 'IPS LCD · 60 Hz', output: '미지원', connectivity: 'Wi-Fi · 셀룰러 · 터치', battery: '25 Wh', os: '태블릿 OS' },
    hardware: { memory: 6, processor: 'efficient', graphics: 'integrated', os: 'tablet', screen: { size: 10, resolution: 'fhd', panel: 'ips', refresh: 60 }, output: [], features: ['touch','cellular'], purposes: ['study','mobility'] },
    options: ['64 GB', '128 GB'],
  },
  {
    id: 'forge-tower', name: 'Forge Tower', category: 'desktop', finish: '브러시드 그래파이트',
    description: '외장 그래픽과 확장 가능한 메모리를 갖춘 타워형 예시 PC. 별도 모니터가 필요합니다.',
    use: '게이밍 및 영상 편집',
    imageAlt: '세로 통풍구가 있는 그래파이트 데스크톱 타워',
    specs: { display: '내장 화면 없음', memory: '64 GB', storage: '1 TB / 2 TB', weight: '7.5 kg', cpu: '고성능형 예시 CPU', gpu: '외장 그래픽', panel: '해당 없음', output: '최대 4K UHD급', connectivity: 'HDMI · 메모리 확장 · SSD 확장', battery: '해당 없음', os: 'Windows 계열' },
    hardware: { memory: 64, processor: 'performance', graphics: 'dedicated', os: 'windows', screen: null, output: ['fhd','qhd','uhd'], features: ['hdmi','ram-upgrade','ssd-upgrade'], purposes: ['gaming','creative','development'] },
    options: ['1 TB', '2 TB'],
  },
  {
    id: 'core-s', name: 'Core S', category: 'desktop', finish: '티타늄 실버',
    description: '책상에 놓기 좋은 소형 예시 PC. 별도 모니터가 필요합니다.',
    use: '사무 및 개발',
    imageAlt: '측면 통풍구가 있는 작은 티타늄 실버 데스크톱 PC',
    specs: { display: '내장 화면 없음', memory: '16 GB', storage: '512 GB / 1 TB', weight: '920 g', cpu: '균형형 예시 CPU', gpu: '내장 그래픽', panel: '해당 없음', output: '최대 4K UHD급', connectivity: 'USB4 · HDMI · SSD 확장', battery: '해당 없음', os: 'Windows 계열' },
    hardware: { memory: 16, processor: 'balanced', graphics: 'integrated', os: 'windows', screen: null, output: ['fhd','qhd','uhd'], features: ['usb4','hdmi','ssd-upgrade'], purposes: ['work','development','study'] },
    options: ['512 GB', '1 TB'],
  },
]

export const categoryLabel = (category: Category) =>
  categories.find(({ id }) => id === category)!.label

export const filterProducts = (category: Category) =>
  category === 'all' ? products : products.filter((product) => product.category === category)

export const maxComparison = 4

export function toggleComparison(selection: readonly ProductId[], id: ProductId): readonly ProductId[] {
  if (selection.includes(id)) return selection.filter((selected) => selected !== id)
  if (selection.length >= maxComparison || !products.some((product) => product.id === id)) return selection
  return [...selection, id]
}

export interface CartItem {
  id: ProductId
  option: string
  quantity: number
}

export const maxQuantity = 9
export const cartKey = 'payphone-demo-cart-v1'

export function updateCart(items: readonly CartItem[], id: ProductId, option: string, delta: number): readonly CartItem[] {
  if (!Number.isInteger(delta) || !products.find((product) => product.id === id)?.options.includes(option)) return items
  const existing = items.find((item) => item.id === id && item.option === option)
  const quantity = Math.max(0, Math.min(maxQuantity, (existing?.quantity ?? 0) + delta))
  if (!existing) return quantity ? [...items, { id, option, quantity }] : items
  if (existing.quantity === quantity) return items
  return quantity
    ? items.map((item) => item === existing ? { ...existing, quantity } : item)
    : items.filter((item) => item !== existing)
}

export function decodeCart(raw?: string | null): readonly CartItem[] {
  if (!raw) return []
  try {
    const saved: unknown = JSON.parse(raw)
    if (!Array.isArray(saved)) return []
    return saved.reduce<CartItem[]>((items, item) => {
      if (!item || typeof item !== 'object') return items
      const { id, option, quantity } = item
      if (!Number.isInteger(quantity) || quantity < 1 || !products.find((product) => product.id === id)?.options.includes(option)) return items
      if (!items.some((existing) => existing.id === id && existing.option === option)) {
        items.push({ id, option, quantity: Math.min(maxQuantity, quantity) })
      }
      return items
    }, [])
  } catch {
    return []
  }
}

export const formatQuantity = (items: readonly CartItem[]) =>
  items.reduce((total, { quantity }) => total + quantity, 0)



