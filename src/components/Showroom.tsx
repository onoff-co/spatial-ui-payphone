import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Ref } from 'react'
import { categoryLabel, products } from '../catalog'
import type { ProductId } from '../catalog'
import { categoryPath, productPath } from '../spatial'
import type { Device } from '../spatial'
import { preloadProductImage, ProductImage } from './ProductImage'
import { heroVisuals } from './heroVisuals'
import { defaultCriteria, purposes, rankProducts } from '../recommend'
import type { Space } from './spaceScene'
import type { DeviceHandoff, RoomVisit } from '../galleryVisit'
import { prefersLessMotion } from '../motion'
import './entrance.css'
import './wide-showroom.css'
import './interior-showroom.css'

const indexFor = (id: ProductId) => Math.max(0, products.findIndex((product) => product.id === id))

export interface ShowroomControl { enter(): void; visit(): RoomVisit; handoff(waitForScene?: boolean): DeviceHandoff | null }

export function Showroom({ featuredId, home = false, onEnter, ref, purpose, onPurpose, restore }: {
  featuredId: ProductId
  home?: boolean
  onEnter: (id: ProductId) => void
  ref?: Ref<ShowroomControl>
  purpose: string
  onPurpose: (value: string) => void
  restore?: RoomVisit
}) {
  const initialVisit = useRef(restore)
  const [index, setIndex] = useState(() => indexFor(restore?.model ?? featuredId))
  const [ready, setReady] = useState(false)
  const [exploring, setExploring] = useState(restore?.exploring ?? false)
  const [travelling, setTravelling] = useState(false)
  const room = useRef(!home)
  const completion = useRef<(() => void) | null>(null)
  const fallbackTimer = useRef(0)
  const exploreState = useRef(restore?.exploring ?? false)
  const keyboardView = useRef({ x: restore?.camera.x ?? 0, y: restore?.camera.y ?? 0 })
  const selected = useRef(index)
  const exhibit = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const space = useRef<Space | null>(null)
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null)
  const featured = products[index]
  const category = featured.category
  const picture = heroVisuals[featured.id]

  useEffect(() => { if (!home) preloadProductImage(featured.id) }, [featured.id,home])

  useEffect(() => {
    if (!home || !purpose) return
    const match = rankProducts({ ...defaultCriteria, purpose })[0]?.product
    if (!match) return
    const next = indexFor(match.id)
    if (next === selected.current) return
    selected.current = next
    setIndex(next)
    space.current?.exhibit(next)
  }, [home, purpose])

  useEffect(() => {
    let obsolete = false
    let scrollFrame = 0
    const viewport = window.matchMedia('(min-width: 22.5rem)')
    function applyScroll() {
      scrollFrame = 0
      const rect = exhibit.current?.getBoundingClientRect()
      if (rect) space.current?.scroll(Math.min(1, Math.max(0, -rect.top / rect.height)))
    }
    function onScroll() {
      if (!scrollFrame && space.current) scrollFrame = requestAnimationFrame(applyScroll)
    }
    function loadScene() {
      if (!viewport.matches) {
        space.current?.dispose()
        space.current = null
        setReady(false)
        completion.current?.()
        return
      }
      if (space.current) return
      void import('./spaceScene').then(({ mountSpace }) => {
        if (obsolete || !viewport.matches || !frame.current || space.current) return
        const previous = initialVisit.current
        initialVisit.current = undefined
        space.current = mountSpace(frame.current, () => setReady(true), () => setReady(false), room.current, selected.current, previous?.camera)
        if (!previous) {
          space.current?.exhibit(selected.current, true)
          if (exploreState.current) space.current?.inspect(true)
        }
        applyScroll()
      }).catch(() => { if (!obsolete) setReady(false) })
    }
    loadScene()
    viewport.addEventListener('change', loadScene)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      obsolete = true
      viewport.removeEventListener('change', loadScene)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(scrollFrame)
      window.clearTimeout(fallbackTimer.current)
      completion.current = null
      space.current?.dispose()
      space.current = null
    }
  }, [])

  useEffect(() => {
    if (room.current === !home) return
    room.current = !home
    space.current?.setRoom(!home, true)
  }, [home])

  useEffect(() => {
    if (home) return
    const next = indexFor(featuredId)
    if (next === selected.current) return
    selected.current = next
    setIndex(next)
    space.current?.exhibit(next)
  }, [featuredId, home])

  function enter() {
    if (!home || completion.current) return
    const reduce = prefersLessMotion()
    const finish = () => {
      if (!completion.current) return
      window.clearTimeout(fallbackTimer.current)
      completion.current = null
      room.current = true
      setTravelling(false)
      setExploring(false)
      exploreState.current = false
      onEnter(products[selected.current].id)
    }
    completion.current = finish
    setTravelling(true)
    space.current?.inspect(false)
    if (space.current) space.current.setRoom(true, !reduce, finish)
    else if (reduce) finish()
    else fallbackTimer.current = window.setTimeout(finish, 270)
  }
  useImperativeHandle(ref, () => ({
    enter,
    visit() {
      return { model:products[selected.current].id, scrollY:Math.max(0,window.scrollY), exploring:exploreState.current,
        camera:space.current?.camera() ?? { ...keyboardView.current, zoom:exploreState.current ? 1 : 0, scroll:0, bay:selected.current } }
    },
    handoff(waitForScene = false) {
      const subject = space.current?.productFrame(selected.current, waitForScene)
      if (subject) return subject
      if (waitForScene && window.matchMedia('(min-width: 22.5rem)').matches) return null
      const image = frame.current?.querySelector<HTMLImageElement>('.interior-static-product img')
      if (!image?.complete || !image.naturalWidth) return null
      const size = image.getBoundingClientRect()
      const scale = Math.min(size.width / image.naturalWidth,size.height / image.naturalHeight)
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale
      const x = size.left + (size.width-w)/2, y = size.top + (size.height-h)/2
      if (h < 12 || y >= window.innerHeight || y + h <= 0) return null
      const clone = image.cloneNode() as HTMLImageElement
      clone.removeAttribute('style')
      return { image:clone, rect:new DOMRect(x,y,w,h), detach() {
        image.style.visibility = 'hidden'
        return () => { image.style.removeProperty('visibility') }
      } }
    },
  }))

  function chooseIndex(next: number) {
    if (completion.current || (!home && (next < 0 || next >= products.length))) return
    const value = (next + products.length) % products.length
    if (value === selected.current) return
    selected.current = value
    if (home && purpose && !products[value].hardware.purposes.includes(purpose)) onPurpose('')
    setIndex(value)
    space.current?.exhibit(value)
  }
  const choose = (value: Device) => chooseIndex(products.findIndex((item) => item.category === value))
  function changeExploration(enabled: boolean) {
    exploreState.current = enabled
    setExploring(enabled)
    space.current?.inspect(enabled)
    if (!enabled) {
      keyboardView.current = { x: 0, y: 0 }
      space.current?.move(0, 0)
    }
  }

  const moveProduct = (direction: number) => chooseIndex(selected.current + direction)
  const artwork = picture ? <img src={picture.src} width={picture.width} height={picture.height} alt="" fetchPriority="high" />
    : <ProductImage product={featured} priority />

  return <section className={home ? "showroom showroom-entrance storefront-hero" : "showroom showroom-entrance showroom-interior"} data-travelling={travelling} aria-labelledby="page-title"
    onKeyDown={(event) => {
      if (home || event.defaultPrevented || (exploring && event.target instanceof Element && event.target.closest('.explore-toggle'))) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        moveProduct(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
    <div className="exhibit" ref={exhibit} data-exhibit={category} data-exploring={exploring} data-model={featured.id}
      tabIndex={home ? undefined : 0} role={home ? undefined : 'group'} aria-label={home ? undefined : '제품 전시 장면'}
      aria-describedby={home ? undefined : 'room-instructions'} onPointerMove={(event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen' && !(exploring && gesture.current)) return
      const rect = event.currentTarget.getBoundingClientRect()
      space.current?.move((event.clientX - rect.left) / rect.width - .5, (event.clientY - rect.top) / rect.height - .5)
    }} onPointerLeave={() => { if (home) space.current?.move(0, 0) }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'touch' || !event.isPrimary || (event.target instanceof Element && event.target.closest('a,button'))) return
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      }} onPointerCancel={() => { gesture.current = null }} onPointerUp={(event) => {
        const start = gesture.current
        gesture.current = null
        if (!start || start.id !== event.pointerId) return
        const x = event.clientX - start.x
        if (exploring && home) { space.current?.move(0, 0); return }
        if (Math.abs(x) > 38 && Math.abs(x) > Math.abs(event.clientY - start.y) * 1.4) moveProduct(x < 0 ? 1 : -1)
      }}>
      <div className="exhibit-visual" ref={frame} data-ready={ready} aria-hidden="true">
        <div className="exhibit-fallback">
          <span className="entrance-portals"><i /><i /><i /><i /><i /><i /></span>
          {!home && !ready && <div className="interior-static-product" key={featured.id} data-cutout={Boolean(picture)}>{artwork}</div>}
        </div>
        {home && <div className="hero-product-layer" key={featured.id} data-cutout={Boolean(picture)}>{artwork}</div>}
      </div>
      <div className="exhibit-copy">
        <h1 id="page-title" tabIndex={-1} lang={home ? 'en' : undefined}>{home ? <>Beyond the<br />Dimension.</> : '제품 쇼룸'}</h1>
        {home && <>
        <p>PC, 노트북, 태블릿을 공간에서 둘러보고 나에게 맞는 기기를 찾아보세요.</p>
        <div className="exhibit-actions">
          <a className="button hero-primary" href={'/showroom?model=' + featured.id} aria-disabled={travelling || undefined}>{travelling ? '쇼룸으로 이동 중' : '쇼룸 입장'}</a>
          <a className="button button-outline" href={purpose ? `/recommend?purpose=${purpose}` : "/recommend"}>맞춤 추천</a>
        </div>
        </>}
      </div>
    </div>
    <div className="exhibit-dock" inert={travelling}>
      {home ?
      <div className="container exhibit-bar">
        <div className="scene-switch" role="group" aria-label="쇼룸 전시 전환" onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            chooseIndex(index + (event.key === 'ArrowRight' ? 1 : -1))
          }
        }}>
          <button type="button" aria-pressed={category === 'laptop'} onClick={() => choose('laptop')}><span aria-hidden="true">01</span> 노트북</button>
          <button type="button" aria-pressed={category === 'tablet'} onClick={() => choose('tablet')}><span aria-hidden="true">02</span> 태블릿</button>
          <button type="button" aria-pressed={category === 'desktop'} onClick={() => choose('desktop')}><span aria-hidden="true">03</span> PC</button>
        </div>
        <div className="scene-purpose">
          <label htmlFor="scene-purpose">어디에 쓰시나요?</label>
          <select id="scene-purpose" value={purpose} onChange={(event) => onPurpose(event.target.value)}>
            <option value="">용도 선택</option>
            {purposes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        <div className="exhibit-product" aria-live="polite"><div className="scene-model"><span className="exhibit-name" lang="en">{featured.name}</span>
          <span className="scene-model-meta">{featured.specs.memory} · {category === 'desktop' ? featured.specs.output : featured.specs.display}</span></div><a href={productPath(featured.id)}>제품 상세보기<span className="visually-hidden"> {featured.name}</span></a></div>
      </div> :
      <div className="container room-dock">
        <div className="room-item" aria-live="polite" aria-atomic="true">
          <div className="room-item-meta">{categoryLabel(category)} <span aria-label={`${index + 1}번째, 총 ${products.length}개`}>{String(index + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}</span></div>
          <h2 lang="en">{featured.name}</h2>
          <p>{featured.specs.memory} · {category === 'desktop' ? featured.specs.output : featured.specs.display}</p>
        </div>
        <div className="room-stepper" role="group" aria-label="좌우로 전시 탐색">
          <button className="button button-outline" type="button" aria-disabled={index === 0} onClick={() => moveProduct(-1)}>
            이전 기기<span aria-hidden="true">{products[index - 1]?.name ?? '첫 번째 전시'}</span>
          </button>
          <button className="button button-outline" type="button" aria-disabled={index === products.length - 1} onClick={() => moveProduct(1)}>
            다음 기기<span aria-hidden="true">{products[index + 1]?.name ?? '마지막 전시'}</span>
          </button>
        </div>
        <div className="room-actions">
          <a className="button" data-room-detail href={productPath(featured.id)}>제품 상세보기<span className="visually-hidden"> {featured.name}</span></a>
          <a className="text-link" href={categoryPath(category) + '?view=list'}>{categoryLabel(category)} 목록</a>
        </div>
      </div>}
      <div className="container exhibit-controls" role="group" aria-label="전시 제품 탐색">
        {home && <>
        <button type="button" className="text-link" onClick={() => chooseIndex(index - 1)}>이전 기기</button>
        <button type="button" className="text-link" onClick={() => chooseIndex(index + 1)}>다음 기기</button>
        <button type="button" className="text-link" onClick={() => { changeExploration(false); space.current?.move(0, 0); chooseIndex(indexFor(featuredId)) }}>시점 초기화</button>
        <a className="text-link" href={categoryPath(category) + '?view=list'}>목록으로 보기</a>
        </>}
        {!home && <p id="room-instructions">{<>좌우 버튼이나 화면을 밀어 기기를 바꾸세요.<span className="visually-hidden"> 장면에 초점을 두고 왼쪽 또는 오른쪽 방향키를 눌러도 됩니다.</span></>}</p>}
        <>
          <button type="button" className="explore-toggle" aria-pressed={exploring} aria-describedby="view-instructions" onClick={() => changeExploration(!exploring)}
            onKeyDown={(event) => {
              if (!exploring) return
              if (event.key === 'Escape') { changeExploration(false); return }
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
              event.preventDefault()
              const position = keyboardView.current
              const limit = (value: number) => Math.min(.5, Math.max(-.5, value))
              position.x = limit(position.x + (event.key === 'ArrowRight' ? .17 : event.key === 'ArrowLeft' ? -.17 : 0))
              position.y = limit(position.y + (event.key === 'ArrowDown' ? .17 : event.key === 'ArrowUp' ? -.17 : 0))
              space.current?.move(position.x, position.y)
            }}>
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.1">
              <circle cx="10" cy="10" r="6.7" /><circle cx="10" cy="10" r="2.4" /><path d="M10 0v4M10 16v4M0 10h4m12 0h4" />
            </svg>
            시점 탐색
          </button>
          <span id="view-instructions" className="visually-hidden">켜면 마우스나 방향키로 가까이 살펴볼 수 있습니다. Escape로 종료합니다.</span>
        </>
      </div>
      {!home && <details className="container exhibition-index">
        <summary>제품 인덱스<span>{products.length}개 모델</span></summary>
        <div className="index-models" role="group" aria-label="전시 제품 바로 선택">
          {products.map((product, position) => <button type="button" key={product.id} aria-pressed={index === position}
            onClick={() => {
              chooseIndex(position)
              const visible = exhibit.current?.getBoundingClientRect().bottom ?? 0
              if (visible < Math.min(260,window.innerHeight*.36)) exhibit.current?.scrollIntoView({ block:'start', behavior:prefersLessMotion() ? 'instant' : 'smooth' })
            }}>
            <span aria-hidden="true">{String(position+1).padStart(2,'0')}</span><strong lang="en">{product.name}</strong><small>{categoryLabel(product.category)}</small>
          </button>)}
        </div>
      </details>}
    </div>
    <p className="visually-hidden" role="status">{travelling ? "쇼룸으로 이동 중입니다." : ""}</p>
  </section>
}







