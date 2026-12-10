import type { Product, ProductId } from './catalog'

export interface RoomCamera { x: number; y: number; zoom: number; scroll: number; bay: number }
export interface RoomVisit { model: ProductId; scrollY: number; exploring: boolean; camera: RoomCamera }

export interface DeviceHandoff {
  image: HTMLCanvasElement | HTMLImageElement
  rect: DOMRectReadOnly
  detach: () => () => void
}

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max

export function readRoomVisit(historyState: unknown, products: readonly Product[]): RoomVisit | undefined {
  if (!historyState || typeof historyState !== 'object' || !('payphoneRoom' in historyState)) return
  const candidate = historyState.payphoneRoom
  if (!candidate || typeof candidate !== 'object') return
  const { model, scrollY, exploring, camera } = candidate as Partial<RoomVisit>
  const product = products.find(({id}) => id === model)
  if (!product || !inRange(scrollY, 0, Number.MAX_SAFE_INTEGER) || typeof exploring !== 'boolean' || !camera ||
      !inRange(camera.x, -.5, .5) || !inRange(camera.y, -.5, .5) || !inRange(camera.zoom, 0, 1) ||
      !inRange(camera.scroll, 0, 1) || !inRange(camera.bay, 0, products.length - 1)) return
  return { model:product.id, scrollY, exploring, camera }
}
