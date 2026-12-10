export interface CameraPoint { x: number; y: number; z: number }

const ease = (value: number) => value * value * (3 - 2 * value)
const lerp = (a: number, b: number, amount: number) => a + (b - a) * amount

export function samplePassage(start: CameraPoint, progress: number, gateX: number): CameraPoint {
  const t = Math.max(0, Math.min(1, progress))
  const align = ease(Math.min(1, t / .66))
  return { x: lerp(start.x, gateX, align), y: lerp(start.y, .37, align), z: lerp(start.z, -3.65, t) }
}

export const gateExitAt = .64

export function roomBay(index: number, total: number) {
  return { x: (index - (total - 1) / 2) * 5.05, z: -14 + (index % 2 ? -.85 : 0) }
}

export function closeDistance(aspect: number, fov: number, width: number, height: number) {
  const frame = 2 * Math.tan(fov * Math.PI / 360)
  return Math.max(4.4, width / (frame * aspect * (aspect < 1 ? .77 : .61)), height / (frame * .67))
}

export function sampleShowroomFlight(start: CameraPoint, destination: CameraPoint, gateX: number, progress: number): CameraPoint {
  if (progress <= gateExitAt) return samplePassage(start, progress / gateExitAt, gateX)
  if (progress >= 1) return destination
  const exit = samplePassage(start, 1, gateX)
  const t = (progress - gateExitAt) / (1 - gateExitAt)
  return { x: lerp(exit.x, destination.x, ease(t)), y: lerp(exit.y, destination.y, ease(t)), z: lerp(exit.z, destination.z, 1 - (1 - t) ** 2) }
}

