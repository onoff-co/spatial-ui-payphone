import type { Product } from '../catalog'
import form16 from '../assets/form-16.jpg'
import air13 from '../assets/air-13.jpg'
import slate12 from '../assets/slate-12.jpg'
import slate10 from '../assets/slate-10.jpg'
import forge from '../assets/forge-tower.jpg'
import core from '../assets/core-s.jpg'
import formDetail from '../assets/form-exhibit.webp'
import airDetail from '../assets/air-13-detail.jpg'
import slateDetail from '../assets/slate-exhibit.webp'
import slateMiniDetail from '../assets/slate-10-detail.jpg'
import forgeDetail from '../assets/forge-exhibit.webp'
import coreDetail from '../assets/core-s-detail.jpg'

const images: Record<Product['id'], string> = {
  'form-16': form16,
  'air-13': air13,
  'slate-12': slate12,
  'slate-10': slate10,
  'forge-tower': forge,
  'core-s': core,
}
const detailImages: Record<Product['id'], string> = {
  'form-16': formDetail,
  'air-13': airDetail,
  'slate-12': slateDetail,
  'slate-10': slateMiniDetail,
  'forge-tower': forgeDetail,
  'core-s': coreDetail,
}

export function preloadProductImage(id: Product['id']) {
  const image = new Image()
  image.src = images[id]
}

export function productGalleryImages(product: Product) {
  return [
    { src: images[product.id], alt: product.imageAlt, label: '대표 이미지' },
    { src: detailImages[product.id], alt: `${product.name}의 다른 각도 콘셉트 이미지`, label: '다른 각도' },
  ] as const
}

export function ProductImage({ product, priority = false, variant = 'primary' }: { product: Product; priority?: boolean; variant?: 'primary' | 'secondary' }) {
  const image = productGalleryImages(product)[variant === 'primary' ? 0 : 1]
  return <img
    src={image.src}
    alt={image.alt}
    width="724"
    height="543"
    loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : undefined}
  />
}


