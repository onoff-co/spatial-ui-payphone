import {
  BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace,
} from 'three'
import type { Material } from 'three'

function brushedFinish() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const gleam = ctx.createLinearGradient(0, 0, 112, 512)
  gleam.addColorStop(0, '#e9e7e3')
  gleam.addColorStop(.19, '#b4b2ae')
  gleam.addColorStop(.38, '#74736f')
  gleam.addColorStop(.60, '#494948')
  gleam.addColorStop(.82, '#363636')
  gleam.addColorStop(1, '#676663')
  ctx.fillStyle = gleam
  ctx.fillRect(0, 0, 128, 512)

  let random = 1977
  const noise = () => {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0
    return random / 4294967296
  }
  for (let y = 0; y < 512; y++) {
    ctx.globalAlpha = noise() * .049
    ctx.fillStyle = noise() > .5 ? '#f0ede6' : '#191817'
    ctx.fillRect(0, y, 128, 1)
  }
  for (let i = 0; i < 14; i++) {
    const x = noise() * 128
    const y = noise() * 490
    const radius = 18 + noise() * 58
    const haze = ctx.createRadialGradient(x, y, 1, x, y, radius)
    haze.addColorStop(0, i % 2 ? '#e4ddd2' : '#35332f')
    haze.addColorStop(1, '#00000000')
    ctx.globalAlpha = .15
    ctx.fillStyle = haze
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function rail(w: number, h: number, depth: number, material: Material | Material[], x = 0, y = 0, z = 0) {
  const mesh = new Mesh(new BoxGeometry(w, h, depth), material)
  mesh.position.set(x, y, z)
  return mesh
}

export function entranceArchitecture() {
  const close = new Group()
  const far = new Group()
  const steel = new MeshStandardMaterial({ color: 0xbebfbe, metalness: .24, roughness: .39 })
  const side = new MeshStandardMaterial({ color: 0x6d6d69, metalness: .3, roughness: .49 })
  const roundedLight = new MeshStandardMaterial({ color: 0xd5d4ce, metalness: .15, roughness: .41 })
  const silver = new MeshStandardMaterial({ color: 0xa7a6a0, map: brushedFinish(), metalness: .24, roughness: .51 })
  const smoke = new MeshStandardMaterial({ color: 0x4d4c49, map: silver.map, metalness: .17, roughness: .54 })
  const iron = new MeshStandardMaterial({ color: 0x292927, roughness: .62 })
  const boxMetal = (face: Material) => [side, steel, roundedLight, iron, face, iron]

  function portal(width: number, height: number, depth: number, rim: number, inward = false) {
    const frame = new Group()
    const material = boxMetal(inward ? silver : steel)
    frame.add(
      rail(rim, height, depth, material, -(width - rim) / 2),
      rail(rim, height, depth, material, (width - rim) / 2),
      rail(width - 2 * rim, rim, depth, material, 0, (height - rim) / 2),
      rail(width - 2 * rim, rim * 1.35, depth, material, 0, -(height - rim) / 2),
    )
    if (inward) {
      frame.add(rail(.019, height - rim * 2, .014, roundedLight, -width / 2 + rim * .76, 0, depth / 2))
    }
    return frame
  }

  function panel(width: number, height: number, depth: number, face: Material, brightLip = false) {
    const column = new Group()
    column.add(rail(width, height, depth, brightLip ? [side, iron, side, iron, face, iron] : boxMetal(face)))
    column.add(rail(brightLip ? .034 : .012, height * .995, .016, brightLip ? roundedLight : side, width / 2 - .012, 0, depth / 2))
    return column
  }

  function put(parent: Group, object: Group, position: [number, number, number], angle: [number, number, number]) {
    object.position.set(...position)
    object.rotation.set(...angle)
    parent.add(object)
  }

  put(close, portal(.71, 6.08, .25, .099), [-4.53, .03, 1.03], [0, -.31, .062])
  put(close, portal(.57, 6.82, .29, .069, true), [-3.64, .045, .72], [.04, -.14, .047])
  put(close, portal(1.01, 6.38, .39, .176), [-2.74, -.19, -.19], [-.02, -.47, .013])
  put(far, panel(1.36, 7.42, .45, silver), [-.92, -.02, -1.23], [.025, -.28, .022])
  put(far, panel(1.52, 7.13, .51, smoke), [1.04, .08, -1.88], [-.013, -.29, -.013])
  put(close, portal(.6, 4.92, .16, .067, true), [2.83, -.15, -.12], [-.025, .29, -.025])
  put(far, panel(1.39, 5.28, .35, iron, true), [4.18, -.57, -1.88], [.012, .22, -.026])

  return { close, far }
}



