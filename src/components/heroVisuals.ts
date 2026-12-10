import laptopImage from '../assets/form-exhibit.webp'
import tabletImage from '../assets/slate-exhibit.webp'
import pcImage from '../assets/forge-exhibit.webp'
import type { ProductId } from '../catalog'

export const heroVisuals: Partial<Record<ProductId,{src:string;width:number;height:number}>> = {
  'form-16': {src:laptopImage,width:631,height:455},
  'slate-12': {src:tabletImage,width:639,height:382},
  'forge-tower': {src:pcImage,width:416,height:518},
}

