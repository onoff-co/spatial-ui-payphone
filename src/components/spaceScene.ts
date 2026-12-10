import { motionEvent, prefersLessMotion } from '../motion'
import * as THREE from 'three'
import { gsap } from 'gsap'
import type { Device } from '../spatial'
import { products } from '../catalog'
import { entranceArchitecture } from './entranceArchitecture'
import { closeDistance, gateExitAt, roomBay, sampleShowroomFlight } from '../galleryPath'
import { heroVisuals } from './heroVisuals'
import type { DeviceHandoff, RoomCamera } from '../galleryVisit'

const ink = 0x0a0a0a

function block(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  return mesh
}

function screenMap(tablet: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 400
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#111211'
  ctx.fillRect(0, 0, 640, 400)
  const palettes = tablet
    ? ['#34312e', '#6c5346', '#1f1d1a', '#7f7569']
    : ['#282b2d', '#737570', '#1d1e1f', '#7f8281']
  for (let row = 0; row < 4; row++) {
    const start = 32 + row * 93
    const light = ctx.createLinearGradient(45, start, 475, start + 180)
    light.addColorStop(0, palettes[row])
    light.addColorStop(.58, row % 2 ? '#242425' : '#0f1111')
    light.addColorStop(1, palettes[(row + 1) % palettes.length])
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.moveTo(0, start + 18)
    ctx.bezierCurveTo(190, start + 180, 374, start - 90, 640, start - 34)
    ctx.lineTo(640, start + 91)
    ctx.bezierCurveTo(423, start - 40, 215, start + 264, 0, start + 119)
    ctx.closePath()
    ctx.fill()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 2
  return texture
}

function device(tablet: boolean) {
  const root = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial({ color: tablet ? 0x676461 : 0x737373, metalness: .38, roughness: .34 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x201e1c, roughness: .65 })
  const screen = new THREE.MeshBasicMaterial({ map: screenMap(tablet) })
  const width = tablet ? 3.52 : 4.02
  const height = tablet ? 2.56 : 2.47
  const panel = new THREE.Group()
  panel.add(block(width, height, .09, metal, 0, height / 2, 0))
  panel.add(block(width - .06, height - .06, .017, dark, 0, height / 2, .048))
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width - .23, height - .24), screen)
  surface.position.set(0, height / 2, .062)
  panel.add(surface)
  if (tablet) {
    panel.position.y = -height / 2
    root.add(panel)
    return root
  }
  panel.position.set(0, .12, -1.17)
  panel.rotation.x = -.26
  root.add(panel, block(width + .03, .13, 2.65, metal, 0, 0, .03))
  root.add(block(3.54, .022, 1.19, dark, 0, .069, -.37))
  root.add(block(1.45, .012, .73, new THREE.MeshStandardMaterial({ color: 0x777770, metalness: .24, roughness: .49 }), 0, .073, .72))
  const keyGeometry = new THREE.BoxGeometry(.192, .021, .144)
  const keys = new THREE.InstancedMesh(keyGeometry, dark, 75)
  const keyTransform = new THREE.Matrix4()
  for (let i = 0; i < keys.count; i++) {
    keys.setMatrixAt(i, keyTransform.makeTranslation((i % 15 - 7) * .225, .089, -.83 + Math.floor(i / 15) * .205))
  }
  root.add(keys)
  return root
}

function desktopModels() {
  const silver = new THREE.MeshStandardMaterial({ color: 0x9e9d98, roughness: .39, metalness: .36 })
  const graphite = new THREE.MeshStandardMaterial({ color: 0x272727, roughness: .49, metalness: .21 })
  const grooves = new THREE.MeshStandardMaterial({ color: 0x191919, roughness: .53 })
  const tower = new THREE.Group()
  tower.add(
    block(1.13, 2.58, 1.47, silver, 0, .18),
    block(1.11, 2.53, .035, graphite, 0, .18, .743),
    block(.045, 2.46, .043, silver, 0, .18, .77),
  )
  const vents = new THREE.InstancedMesh(new THREE.BoxGeometry(.42,.022,.019), grooves, 70)
  const ventMatrix = new THREE.Matrix4()
  for (let i = 0; i < vents.count; i++) vents.setMatrixAt(i, ventMatrix.makeTranslation(i % 2 ? -.28 : .28, -.96 + Math.floor(i / 2) * .066, .774))
  tower.add(vents)
  const mini = new THREE.Group()
  mini.add(
    block(1.62, .61, 1.42, silver),
    block(1.55, .021, 1.34, graphite, 0,.311),
    block(1.36, .04, .027, grooves, 0, -.12, .718),
    block(.16,.043,.023, grooves, -.49,.11,.719),
  )
  for (let i = 0; i < 12; i++) mini.add(block(.028,.011, .93, grooves, (i-5.5)*.11,.326,0))

  return { tower, mini }
}

export function showroomProductModel(category: Device, id: string) {
  if (category === 'desktop') {
    const models = desktopModels()
    const visible = id === 'core-s' ? models.mini : models.tower
    const unused = id === 'core-s' ? models.tower : models.mini
    unused.traverse((node)=>{ if(node instanceof THREE.Mesh) node.geometry.dispose() })
    return visible
  }
  const model = device(category === 'tablet')
  if (id === 'air-13' || id === 'slate-10') model.scale.setScalar(.84)
  return model
}

function gallerySurface(shadow = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const wash = ctx.createRadialGradient(129, 119, 5, 127, 128, 128)
  if (shadow) {
    wash.addColorStop(0,'#080807eb')
    wash.addColorStop(.45,'#0909089e')
    wash.addColorStop(1,'#09090800')
  } else {
    wash.addColorStop(0,'#a59d8c')
    wash.addColorStop(.48,'#6b6760')
    wash.addColorStop(1,'#353433')
  }
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 256, 256)
  if (!shadow) {
    let seed = 1597
    for (let y=0; y<256; y++) {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
      ctx.fillStyle = seed % 2 ? '#eae3d91a' : '#18161424'
      ctx.fillRect(0,y,256,1)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

function interiorGallery(onTexture: () => void) {
  const chamber = new THREE.Group()
  const texture = gallerySurface()
  const graphite = new THREE.MeshStandardMaterial({ color: 0x171716, roughness: .69, metalness: .15 })
  const carbon = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: .79 })
  const backdrop = new THREE.MeshStandardMaterial({ color: 0x484744, map: texture, roughness: .87, metalness: .18 })
  const podiumTop = new THREE.MeshStandardMaterial({ color: 0x2d2c2a, roughness: .68, metalness: .23 })
  const rail = new THREE.MeshStandardMaterial({ color: 0x8a8379, map: texture, roughness: .49, metalness: .33 })
  const seam = new THREE.MeshBasicMaterial({ color: 0x282725 })
  const rim = new THREE.MeshBasicMaterial({ color: 0x6b665e })
  const shade = new THREE.MeshBasicMaterial({ map:gallerySurface(true), transparent:true, depthWrite:false })
  const textures = new THREE.TextureLoader()
  const bays = products.map((product, index) => {
    const slot = roomBay(index, products.length)
    const station = new THREE.Group()
    const model = showroomProductModel(product.category, product.id)
    const isTower = product.id === 'forge-tower'
    const isMini = product.id === 'core-s'
    const art = heroVisuals[product.id]
    const width = isTower ? 2.15 : isMini ? 2.85 : product.id === 'form-16' ? 4.1 : product.id === 'slate-12' ? 3.9 : 3.6
    const height = art ? width * art.height / art.width : isMini ? 1.64 : 2.6
    const center = isMini ? -.31 : .02
    model.position.y = product.category === 'laptop' ? -1.09 : isMini ? -.66 : isTower ? -.36 : -.08
    model.scale.setScalar(product.category === 'tablet' ? (art ? 1.06 : .94) : isMini ? 1.61 : product.category === 'laptop' && !art ? .85 : .98)
    model.rotation.set(isMini ? .19 : -.035, product.category === 'tablet' ? -.27 : .35, -.06)
    station.add(model)
    let image: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | undefined
    if (art) {
      const map = textures.load(art.src, () => { material.opacity = 1; onTexture() })
      map.colorSpace = THREE.SRGBColorSpace
      const material = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .04, opacity: 0 })
      image = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
      image.position.set(0,center,.3)
      station.add(image)
    }
    const pierZ = -1.78
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(width * 1.12, 3.96),2.38),shade)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(0,-1.958,-.16)
    station.add(
      shadow,
      block(4.23, .42, 2.47, graphite, 0, -2.25, -.13),
      block(4.27, .07, 2.52, podiumTop, 0, -2, -.13),
      block(3.75, .014, .012, seam, 0, -2.22, 1.115),
      block(.115, 6.42, .57, rail, -2.36, .65, pierZ),
      block(.13, 6.42, .57, rail, 2.36, .65, pierZ),
      block(4.83, .11, .57, rail, 0, 3.81, pierZ),
      block(.013, 6.26, .023, rim, -2.313, .64, pierZ + .29),
      block(.53, 6.55, .74, graphite, 2.55, .65, pierZ - 1.25),
      block(.024, 6.48, .011, seam, 2.34, .65, pierZ + .29),
      block(4.46, 6.68, .12, backdrop, 0, .58, -3.80),
      block(4.75, .038, .025, seam, 0, -1.04, -3.72),
    )
    station.position.set(slot.x, 0, slot.z)
    chamber.add(station)
    return { ...slot, width, height, center, model, image, sway: model.rotation.y }
  })
  chamber.add(block(53, .14, 25, carbon, 0, -2.56, -15), block(53, 8, .24, graphite, 0, .1, -21))
  for (const z of [-18.4, -15.55, -12.7, -9.85, -7]) chamber.add(block(38, .007, .026, seam, 0, -2.486, z))
  const beam = new THREE.DirectionalLight(0xf2eade, 1.45)
  beam.position.set(-4, 7, -4)
  beam.target.position.set(0,0,-14)
  chamber.add(beam, beam.target)
  return { chamber, bays }
}

export function mountSpace(container: HTMLElement, ready: () => void, fallback: () => void, insideInitially = false, selected = 0, initialCamera?: RoomCamera) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!context) return null
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  const background = ink
  renderer.setClearColor(background)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 720 ? 1.15 : 1.65))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(background)
  scene.fog = new THREE.FogExp2(background, .024)
  const camera = new THREE.PerspectiveCamera(37, 1, .1, 65)
  const room = new THREE.Group()
  const arch = new THREE.Group()
  const layers = entranceArchitecture()
  arch.add(layers.far, layers.close)
  const gallery = interiorGallery(() => render())
  room.add(gallery.chamber, arch)
  scene.add(room, new THREE.HemisphereLight(0xf4eee4, 0x201b17, .82))
  const light = new THREE.DirectionalLight(0xf1f1f1, 2.9)
  light.position.set(-5, 6, 3)
  const rim = new THREE.DirectionalLight(0xd0d4d4, 1.4)
  rim.position.set(9, 2, -6)
  scene.add(light, rim)
  const upper = new THREE.DirectionalLight(0xf5ebdf, 1.12)
  upper.position.set(2, 10, 5)
  scene.add(upper)
  container.prepend(canvas)

  const pose = { px: initialCamera?.x ?? 0, py: initialCamera?.y ?? 0, entry: 0, shift: 0, scroll: initialCamera?.scroll ?? 0,
    inspection: initialCamera?.zoom ?? 0, interior: insideInitially ? 1 : 0, bay: initialCamera?.bay ?? selected }
  let flying = false
  let flight: gsap.core.Tween | undefined
  let origin = { x: 0, y: .55, z: 13.3 }
  let disposed = false
  let active = false
  let frame = 0
  let sceneTween: gsap.core.Timeline | undefined
  let inspectTween: gsap.core.Tween | undefined
  let layout = 1
  let detachedBay = -1
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const paint = () => {
    frame = 0
    if (disposed || !active) return
    const { px, py, entry, shift, scroll, inspection } = pose
    const tabletFocus = Math.max(0, shift)
    camera.position.set(px * (1.35 + 1.6 * inspection) + tabletFocus * .85, .55 + py * (.77 + inspection * .33) + scroll * .54, 13.3 - scroll * 1.72 - inspection * .84)
    camera.lookAt(tabletFocus * .36, .56 + scroll * .38, -.65)
    const gateX = 2.83 * layout
    gallery.chamber.position.x = gateX
    gallery.chamber.visible = pose.interior > .12
    arch.visible = pose.interior < .84
    const lean = Math.min(1, pose.interior / gateExitAt)
    const photoTravel = 1 - lean
    container.style.setProperty('--product-x', `${px * -45 * photoTravel + scroll * 14}px`)
    container.style.setProperty('--product-y', `${py * -32 * photoTravel - scroll * 37 + entry * 34}px`)
    container.style.setProperty('--product-rotation', `${px * -4.2 * photoTravel}deg`)
    container.style.setProperty('--product-depth', String(1 + inspection * .091 + scroll * .14 - lean * .32))
    container.style.setProperty('--product-opacity', String(1 - THREE.MathUtils.smoothstep(lean, .48, .94)))
    container.style.setProperty('--follow-progress', String(lean))
    if (pose.interior > 0) {
      const first = Math.floor(pose.bay)
      const next = Math.min(gallery.bays.length - 1, first + 1)
      const bay = (key: 'x' | 'z' | 'width' | 'height' | 'center') => THREE.MathUtils.lerp(gallery.bays[first][key], gallery.bays[next][key], pose.bay - first)
      const dockX = bay('x') + gateX
      const dockZ = bay('z')
      const distance = closeDistance(camera.aspect, camera.fov, bay('width'), bay('height'))
      const narrow = camera.aspect < 1
      const end = { x: dockX + (narrow ? .18 : .69), y: .73, z: dockZ + distance + .42 }
      const point = sampleShowroomFlight(origin, end, gateX, pose.interior)
      const roomBlend = THREE.MathUtils.smoothstep(pose.interior, gateExitAt - .04, 1)
      camera.position.set(point.x + roomBlend * px * (narrow ? .43 : 1.08), point.y + roomBlend * py * .51,
        point.z - roomBlend * (inspection * (narrow ? .24 : .50) + scroll * .12))
      const turn = THREE.MathUtils.smoothstep(pose.interior, 0, .36)
      camera.lookAt(THREE.MathUtils.lerp(THREE.MathUtils.lerp(tabletFocus * .36, gateX, turn), dockX + px * .24, roomBlend),
        THREE.MathUtils.lerp(.56, bay('center') - (narrow ? -.05 : .27) + py * .10, roomBlend),
        THREE.MathUtils.lerp(-.65 - 12 * turn, dockZ, roomBlend))
      gallery.bays.forEach(({ model, image, sway }, index) => {
        const focus = Math.max(0, 1 - Math.abs(pose.bay - index))
        model.visible = index !== detachedBay && (!image || image.material.opacity === 0)
        model.rotation.y = sway + roomBlend * focus * px * .47
        if (image) {
          image.visible = index !== detachedBay
          image.rotation.y = roomBlend * focus * px * .26
          image.rotation.x = roomBlend * focus * py * .19
          image.material.color.setScalar(.62 + .38 * focus)
        }
      })
    }
    layers.close.scale.x = layout
    layers.far.scale.x = layout
    const entranceMotion = 1 - Math.min(1, pose.interior * 2)
    layers.close.position.set((-px * .5 - tabletFocus * .24) * entranceMotion, (py * .28 - scroll * .13) * entranceMotion, scroll * .13 * entranceMotion)
    layers.far.position.set(px * .29 + tabletFocus * .19, -py * .19, 0)
    layers.close.rotation.y = (-px * .042 - tabletFocus * .056 + scroll * .14) * entranceMotion
    layers.far.rotation.y = px * .075 - tabletFocus * .097 + scroll * .08

    renderer.render(scene, camera)
  }
  const render = () => { if (!frame && !disposed && active) frame = requestAnimationFrame(paint) }
  const xTo = gsap.quickTo(pose, 'px', { duration: .42, ease: 'power2.out', onUpdate: render })
  const yTo = gsap.quickTo(pose, 'py', { duration: .42, ease: 'power2.out', onUpdate: render })

  function productFrame(index: number, waitForTexture = false): DeviceHandoff | null {
    if (!active || disposed || pose.interior < 1) return null
    const bay = gallery.bays[index]
    if (waitForTexture && bay.image?.material.opacity === 0) return null
    const subject = bay.image?.material.opacity ? bay.image : bay.model
    if (frame) cancelAnimationFrame(frame)
    paint()
    const { min, max } = new THREE.Box3().setFromObject(subject, true)
    const viewport = canvas.getBoundingClientRect()
    const v = new THREE.Vector3()
    let left = 1, right = -1, top = -1, bottom = 1
    for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
      v.set(x,y,z).project(camera)
      left = Math.min(left,v.x); right = Math.max(right,v.x)
      top = Math.max(top,v.y); bottom = Math.min(bottom,v.y)
    }
    const pad = 5
    const x = Math.max(0,(left + 1) * viewport.width / 2 - pad)
    const y = Math.max(0,(1 - top) * viewport.height / 2 - pad)
    const width = Math.min(viewport.width,(right + 1) * viewport.width / 2 + pad) - x
    const height = Math.min(viewport.height,(1 - bottom) * viewport.height / 2 + pad) - y
    if (width < 12 || height < 12 || y + viewport.top > window.innerHeight || y + viewport.top + height < 0) return null

    const still = document.createElement('canvas')
    const ratio = Math.min(renderer.getPixelRatio(), 1024 / Math.max(width,height))
    still.width = Math.ceil(width * ratio)
    still.height = Math.ceil(height * ratio)
    const output = still.getContext('2d')
    if (!output) return null
    const nodes: THREE.Object3D[] = []
    subject.traverse(node => { nodes.push(node); node.layers.enable(1) })
    scene.traverse(node => { if (node instanceof THREE.Light) { nodes.push(node); node.layers.enable(1) } })
    const background = scene.background
    const crop = new THREE.WebGLRenderTarget(still.width,still.height)
    crop.texture.colorSpace = THREE.SRGBColorSpace
    const pixels = new Uint8Array(still.width * still.height * 4)
    try {
      scene.background = null
      renderer.setClearAlpha(0)
      camera.layers.set(1)
      camera.setViewOffset(viewport.width,viewport.height,x,y,width,height)
      renderer.setRenderTarget(crop)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(crop,0,0,still.width,still.height,pixels)
      const image = output.createImageData(still.width,still.height)
      const stride = still.width * 4
      let drawn = false
      for (let row = 0; row < still.height; row++) image.data.set(pixels.subarray(row*stride,(row+1)*stride),(still.height-row-1)*stride)
      for (let i=0; i<image.data.length; i+=4) {
        const a = image.data[i+3]
        if (a) drawn = true
        if (a && a < 255) for (let c=0; c<3; c++) image.data[i+c] *= 255/a
      }
      if (!drawn) return null
      output.putImageData(image,0,0)
    } catch { return null }
    finally {
      renderer.setRenderTarget(null)
      crop.dispose()
      camera.clearViewOffset()
      camera.layers.set(0)
      nodes.forEach(node => node.layers.disable(1))
      scene.background = background
      renderer.setClearAlpha(1)
      renderer.render(scene,camera)
    }
    return { image:still, rect:new DOMRect(viewport.left+x,viewport.top+y,width,height), detach() {
      detachedBay = index
      if (frame) cancelAnimationFrame(frame)
      paint()
      return () => {
        detachedBay = -1
        if (frame) cancelAnimationFrame(frame)
        paint()
      }
    } }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container
    if (!width || !height || disposed) return
    camera.aspect = width / height
    camera.fov = camera.aspect < .75 ? 58 : camera.aspect < 1.05 ? 47 : 39
    layout = Math.min(1.12, Math.max(.70, (camera.aspect / 1.34) ** .52))
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    if (!active) {
      active = true
      paint()
      ready()
    } else render()
  }
  function modeChanged() {
    if (!prefersLessMotion()) return
    sceneTween?.progress(1)
    flight?.progress(1)
    inspectTween?.progress(1)
    xTo.tween.pause()
    yTo.tween.pause()
    pose.px = 0
    pose.py = 0
    pose.scroll = 0
    render()
  }
  function loseContext() { active = false; fallback() }
  function restoreContext() { resize() }

  const observer = new ResizeObserver(resize)
  observer.observe(container)
  reduced.addEventListener('change', modeChanged)
  window.addEventListener(motionEvent,modeChanged)
  canvas.addEventListener('webglcontextlost', loseContext)
  canvas.addEventListener('webglcontextrestored', restoreContext)
  resize()

  return {
    camera(): RoomCamera { return { x:pose.px, y:pose.py, zoom:pose.inspection, scroll:pose.scroll, bay:pose.bay } },
    productFrame,
    move(x: number, y: number) {
      if (!active || prefersLessMotion() || flying) return
      xTo(x)
      yTo(y)
    },
    scroll(progress: number) {
      if (!active || prefersLessMotion() || flying) return
      pose.scroll = progress
      render()
    },
    setRoom(inside: boolean, animate: boolean, complete?: () => void) {
      const interior = inside ? 1 : 0
      if (flying && interior === 1 && animate) return
      flight?.kill()
      if (pose.interior === 0 && inside && animate) origin = { x:camera.position.x, y:camera.position.y, z:camera.position.z }
      if (!active || prefersLessMotion() || !animate || pose.interior === interior) {
        flying = false
        pose.interior = interior
        render()
        complete?.()
        return
      }
      flying = true
      flight = gsap.to(pose, { interior, duration: inside ? 1.74 : 1.22, ease: 'power1.inOut', onUpdate: render,
        onComplete: () => { flying = false; complete?.() } })
    },
    inspect(enabled: boolean) {
      inspectTween?.kill()
      const inspection = enabled ? 1 : 0
      if (prefersLessMotion()) {
        pose.inspection = inspection
        render()
      } else {
        inspectTween = gsap.to(pose, { inspection, duration: .69, ease: 'power2.inOut', onUpdate: render })
      }
    },
    exhibit(index: number, immediate = false) {
      sceneTween?.kill()
      const category = products[index].category
      const shift = category === 'tablet' ? 1 : category === 'desktop' ? .4 : -.17
      if (prefersLessMotion() || immediate) { pose.shift = shift; pose.bay = index; render(); return }
      if (!pose.interior) pose.bay = index
      sceneTween = gsap.timeline({ onUpdate: render, defaults: { overwrite: 'auto' } })
        .to(pose, { shift, bay: index, duration: .76, ease: 'power2.inOut' }, 0)
        .fromTo(pose, { entry: -.085 }, { entry: 0, duration: .75, ease: 'power2.out' }, 0)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduced.removeEventListener('change', modeChanged)
      window.removeEventListener(motionEvent,modeChanged)
      canvas.removeEventListener('webglcontextlost', loseContext)
      canvas.removeEventListener('webglcontextrestored', restoreContext)
      sceneTween?.kill()
      flight?.kill()
      flying = false
      xTo.tween.kill()
      yTo.tween.kill()
      inspectTween?.kill()
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      const maps = new Set<THREE.Texture>()
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return
        geometries.add(node.geometry)
        const attached: THREE.Material[] = Array.isArray(node.material) ? node.material : [node.material]
        attached.forEach((material) => {
          materials.add(material)
          if ((material instanceof THREE.MeshBasicMaterial || material instanceof THREE.MeshStandardMaterial) && material.map) maps.add(material.map)
        })
      })
      geometries.forEach((geometry) => geometry.dispose())
      maps.forEach((map) => map.dispose())
      materials.forEach((material) => material.dispose())
      renderer.dispose()
      canvas.remove()
    },
  }
}

export type Space = NonNullable<ReturnType<typeof mountSpace>>















