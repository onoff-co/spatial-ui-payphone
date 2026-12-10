import { products } from './catalog.ts'
import type { Category, Product, ProductId } from './catalog.ts'

import { purposes } from './recommend.ts'
export { purposes }

export interface CatalogFilter {
  term?: string
  category?: Category
  purpose?: string
  memory?: string
  display?: string
  sort?: string
}

const weight = (product: Product) => parseFloat(product.specs.weight) * (product.specs.weight.endsWith('kg') ? 1000 : 1)
const displaySize = (product: Product) => product.hardware.screen?.size ?? -1
const normalize = (input: string) => input.normalize('NFKC').toLocaleLowerCase('ko-KR').trim()

export interface CatalogRepository {
  get(id: ProductId): Product | undefined
  search(filter: CatalogFilter): readonly Product[]
}

export const mockCatalog: CatalogRepository = {
  get: (id) => products.find((product) => product.id === id),
  search({ term = '', category = 'all', purpose, memory, display, sort }: CatalogFilter) {
    const words = normalize(term).split(/\s+/).filter(Boolean)
    const eligible = purposes.some(({ id }) => id === purpose)
    const result = products.filter((product) => {
      const haystack = normalize(['PAYPHONE', product.name, ({ laptop: '노트북 laptop', tablet: '태블릿 tablet', desktop: '데스크톱 PC desktop' })[product.category], product.description, product.use, ...Object.values(product.specs)].join(' '))
      return (category === 'all' || product.category === category)
        && (!eligible || product.hardware.purposes.includes(purpose ?? ""))
        && (!memory || parseFloat(product.specs.memory) >= Number(memory))
        && (!display || (display === 'compact' ? displaySize(product) > 0 && displaySize(product) < 13 : displaySize(product) >= 13))
        && words.every((word) => haystack.includes(word))
    })
    if (sort === 'light') result.sort((a, b) => weight(a) - weight(b))
    if (sort === 'display') result.sort((a, b) => displaySize(b) - displaySize(a))
    return result
  },
}

export function readList(raw: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(saved) ? saved.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 80).slice(0, 20) : []
  } catch { return [] }
}
export const readProductIds = (raw: string | null) => [...new Set(readList(raw))].flatMap((value) => products.find(({ id }) => id === value)?.id ?? [])
export const prioritize = (items: readonly string[], value: string, limit = 6) => [value, ...items.filter((item) => item !== value)].slice(0, limit)



