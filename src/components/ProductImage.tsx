import type { Product } from '../catalog'
import form16 from '../assets/form-16.jpg'
import air13 from '../assets/air-13.jpg'
import slate12 from '../assets/slate-12.jpg'
import slate10 from '../assets/slate-10.jpg'
import forge from '../assets/forge-tower.jpg'
import core from '../assets/core-s.jpg'

const images: Record<Product['id'], string> = {
  'form-16': form16,
  'air-13': air13,
  'slate-12': slate12,
  'slate-10': slate10,
  'forge-tower': forge,
  'core-s': core,
}

export function preloadProductImage(id: Product['id']) {
  const image = new Image()
  image.src = images[id]
}

export function ProductImage({ product, priority = false }: { product: Product; priority?: boolean }) {
  return <img
    src={images[product.id]}
    alt={product.imageAlt}
    width="724"
    height="543"
    loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : undefined}
  />
}


