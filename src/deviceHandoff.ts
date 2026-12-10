import type { DeviceHandoff } from './galleryVisit'

export function showDeviceFrame(frame: DeviceHandoff) {
  const layer = document.createElement('div')
  const { x, y, width, height } = frame.rect
  layer.className = 'device-handoff'
  layer.setAttribute('aria-hidden','true')
  Object.assign(layer.style,{ left:`${x}px`, top:`${y}px`, width:`${width}px`, height:`${height}px` })
  layer.append(frame.image)
  document.body.append(layer)
  const restore = frame.detach()
  return { layer, remove() { layer.remove(); restore() } }
}

// Browsers without View Transitions can move the same foreground image independently of the page.
export function moveDeviceFrame(layer: HTMLElement, to: DOMRectReadOnly, reverse = false) {
  const from = layer.getBoundingClientRect()
  const scale = Math.min(to.width / from.width,to.height / from.height) * (reverse ? 1 : .86)
  const x = to.x + (to.width - from.width)/2 - from.x
  const y = to.y + (to.height - from.height)/2 - from.y
  return layer.animate([
    { transform:'none', opacity:1 },
    { opacity:1, offset:.56 },
    { transform:`translate3d(${x}px,${y}px,0) scale(${scale})`, opacity:0 },
  ], { duration:490, easing:'cubic-bezier(.22,.76,.25,1)',fill:'both' })
}

export async function waitForDeviceFrame(read: (waitForScene: boolean) => DeviceHandoff | null | undefined) {
  const limit = performance.now() + 240
  for (;;) {
    const found = read(performance.now() < limit)
    if (found || performance.now() >= limit) return found ?? null
    await new Promise<void>(resolve => window.setTimeout(resolve,16))
  }
}
