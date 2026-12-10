import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'
import { flushSync } from 'react-dom'
import type { MouseEvent } from 'react'
import { cartKey, decodeCart, formatQuantity, products, toggleComparison, updateCart } from './catalog'
import type { CartItem, ProductId } from './catalog'
import { prioritize, readList, readProductIds } from './discovery'
import { cancelOrder, cartLineKey, parseRoute, readComparison, readOrders } from './spatial'
import type { Order } from './spatial'
import { Brand, Header } from './components/Header'
import { Showroom } from './components/Showroom'
import './components/storefront.css'
import './page-layout.css'
import type { ShowroomControl } from './components/Showroom'
import { Recommend } from './components/Recommendation'
import { Collection, HomeCollection } from './components/Collection'
import { Compare, Detail } from './components/ProductPages'
import { Cart } from './components/OrderPages'
import { LocalCheckout, LocalComplete } from './components/LocalCheckout'
import { LocalAccount, LocalInquiry, LocalLogin } from './components/LocalAccount'
import { LocalAdminScreen } from './components/LocalAdmin'
import { motionEvent, prefersLessMotion } from './motion'
import { readRoomVisit } from './galleryVisit'
import type { DeviceHandoff } from './galleryVisit'
import { moveDeviceFrame, showDeviceFrame, waitForDeviceFrame } from './deviceHandoff'
import { useLocalDemo } from './localApi'
import { seedVariants } from './demoCommerce'
import { HomeIntelligence, PurposeDiscovery, Search, Wishlist } from './components/DiscoveryPages'
import { Information, OrderComplete, readAddress, RecentlyViewed } from './components/SupportPages'

const routeEvents = ['hashchange', 'payphone:navigate'] as const
const siteBase = import.meta.env.BASE_URL.replace(/\/$/, '')
function subscribeToRoute(change: () => void) {
  routeEvents.forEach((event) => window.addEventListener(event, change))
  return () => routeEvents.forEach((event) => window.removeEventListener(event, change))
}
const addressPath = () => location.hash.startsWith('#/') ? location.hash
  : (siteBase && (location.pathname === siteBase || location.pathname.startsWith(siteBase + '/'))
    ? location.pathname.slice(siteBase.length) || '/' : location.pathname) + location.search
const emitRoute = () => window.dispatchEvent(new Event('payphone:navigate'))
function navigate(path: string, state = null as object | null) {
  if (path !== addressPath()) history.pushState(state, '', siteBase + path)
  emitRoute()
}
function useStored<T>(key: string, read: (value: string | null) => T, serialize: (value: T) => string = JSON.stringify) {
  const [value, setValue] = useState<T>(() => {
    try { return read(localStorage.getItem(key)) } catch { return read(null) }
  })
  useEffect(() => {
    try { localStorage.setItem(key, serialize(value)) } catch { /* Keep in memory when browser storage is disabled. */ }
  }, [key, value, serialize])
  return [value, setValue] as const
}
const identity = <T extends string>(value: T) => value
const readFeatured = (raw: string | null) => products.find(({ id }) => id === raw)?.id ?? 'form-16'

export function App() {
  const path = useSyncExternalStore(subscribeToRoute, addressPath)
  useLayoutEffect(() => {
    if (!siteBase) return
    document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([href^="//"])').forEach((link) => {
      const href = link.getAttribute('href')!
      if (href !== siteBase && !href.startsWith(siteBase + '/')) link.setAttribute('href', siteBase + href)
    })
  })
  const route = parseRoute(path)
  const roomVisit = route.kind === 'showroom' ? readRoomVisit(history.state,products) : undefined
  const detailFromRoom = route.kind === 'product' && history.state?.payphoneFromRoom === route.id
  const roomParams = new URLSearchParams(path.split('?')[1] ?? '')
  const [cart, setCart] = useStored<readonly CartItem[]>(cartKey, decodeCart)
  const [selected, setSelected] = useStored<readonly ProductId[]>('payphone-comparison-v1', readComparison)
  const [orders, setOrders] = useStored<readonly Order[]>('payphone-demo-orders-v1', readOrders)
  const local = useLocalDemo()
  const [workPurpose, setWorkPurpose] = useState('')
  const [motion,setMotion] = useStored<'system'|'reduced'>('payphone-motion-v1',(raw)=>raw==='reduced'?'reduced':'system',identity)
  useEffect(()=>{
    document.documentElement.dataset.motion=motion
    window.dispatchEvent(new Event(motionEvent))
  },[motion])
  const [saved, setSaved] = useStored<readonly ProductId[]>('payphone-wishlist-v1', readProductIds)
  const [recent, setRecent] = useStored<readonly string[]>('payphone-search-v1', readList)
  const [viewed, setViewed] = useStored<readonly ProductId[]>('payphone-viewed-v1', readProductIds)
  const [featured] = useStored<ProductId>('payphone-featured-v1', readFeatured, identity)
  const variants = local.state?.variants ?? seedVariants()
  const featuredDevice = local.state?.settings.featured || featured
  const [address, setAddress] = useStored('payphone-address-v1', readAddress, identity)
  const main = useRef<HTMLElement>(null)
  const gallery = useRef<ShowroomControl>(null)
  const sharedTransition = useRef(false)
  const roomTransition = useRef<ViewTransition | null>(null)
  const lastPath = useRef(path)
  const initialRoomScroll = useRef(roomVisit?.scrollY)
  const viewedId = route.kind === 'product' ? route.id : null
  useEffect(() => {
    if (viewedId) setViewed((items) => [viewedId, ...items.filter((id) => id !== viewedId)].slice(0, 6))
  }, [setViewed, viewedId])

  useEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = previous }
  }, [])

  useLayoutEffect(() => {
    const current = main.current
    const heading = current?.querySelector<HTMLElement>('#page-title')
    document.title = `${heading?.innerText.replace(/\s+/g, ' ') || '쇼룸'} — PAYPHONE`
    const before = parseRoute(lastPath.current).kind
    const after = parseRoute(path).kind
    const sameRoom = (before === 'home' || before === 'showroom') && (after === 'home' || after === 'showroom')
    if (lastPath.current.split('?')[0] === path.split('?')[0]) {
      if (initialRoomScroll.current !== undefined) {
        window.scrollTo(0,initialRoomScroll.current)
        initialRoomScroll.current = undefined
      }
      return
    }
    lastPath.current = path
    window.scrollTo(0, roomVisit?.scrollY ?? 0)
    const focus = roomVisit ? current?.querySelector<HTMLElement>('[data-room-detail]') ?? heading : heading
    focus?.focus({ preventScroll: true })
    if (sameRoom || sharedTransition.current || prefersLessMotion() || !current) return
    const scene = gsap.context(() => {
      const visual = current.querySelector<HTMLElement>('[data-visual]')
      gsap.fromTo(current, { autoAlpha: .91, y: 9 }, { autoAlpha: 1, y: 0, duration: .33, ease: 'power2.out', clearProps: 'all' })
      if (visual) gsap.fromTo(visual, { scale: .975 }, { scale: 1, duration: .47, ease: 'power2.out', clearProps: 'transform' })
    }, current)
    return () => scene.revert()
  }, [path])

  function connectRoom(commit: () => void, source: DeviceHandoff | null, returning = false) {
    if (prefersLessMotion() || sharedTransition.current) {
      roomTransition.current?.skipTransition()
      commit()
      return
    }
    const overlay = source ? showDeviceFrame(source) : null
    if (!overlay && !returning) { commit(); return }
    sharedTransition.current = true
    let restore = () => overlay?.remove()
    const clean = () => {
      restore()
      sharedTransition.current = false
      roomTransition.current = null
      delete document.documentElement.dataset.roomTransition
    }
    if (!document.startViewTransition) {
      const oldArt = returning ? main.current?.querySelector<HTMLImageElement>('.detail-art img') : undefined
      const oldBox = oldArt?.getBoundingClientRect()
      const ghost = oldArt && oldBox?.width && oldBox.bottom > 0 && oldBox.top < innerHeight
        ? showDeviceFrame({ image:oldArt.cloneNode() as HTMLImageElement, rect:oldBox, detach:() => () => {} }) : null
      flushSync(commit)
      void (async () => {
        try {
          if (returning && ghost) {
            const end = await waitForDeviceFrame(wait => gallery.current?.handoff(wait))
            if (end) await moveDeviceFrame(ghost.layer,end.rect,true).finished
          } else if (overlay) {
            const end = main.current?.querySelector<HTMLElement>('.detail-art')
            if (end) {
              const reveal = end.animate([{opacity:0},{opacity:0,offset:.2},{opacity:1}],{duration:490})
              await Promise.all([reveal.finished,moveDeviceFrame(overlay.layer,end.getBoundingClientRect()).finished])
            }
          }
        } catch { /* An interrupted navigation still completes without animation. */ }
        finally { ghost?.remove(); clean() }
      })()
      return
    }
    document.documentElement.dataset.roomTransition = returning ? 'return' : 'detail'
    const transition = document.startViewTransition(async () => {
      if (!returning) {
        // The source has been captured. Only the detail image may own this name in the new frame.
        overlay?.remove()
        restore = () => {}
      }
      flushSync(commit)
      if (returning) {
        const end = await waitForDeviceFrame(wait => gallery.current?.handoff(wait))
        if (end) {
          const arrival = showDeviceFrame(end)
          restore = () => arrival.remove()
        }
      }
    })
    roomTransition.current = transition
    void transition.ready.catch(() => {})
    void transition.finished.then(clean,clean)
  }

  useLayoutEffect(() => {
    function pop() {
      const next = parseRoute(addressPath())
      const previous = parseRoute(path)
      const restore = readRoomVisit(history.state,products)
      if (next.kind === 'showroom' && previous.kind === 'product' && restore?.model === previous.id) {
        connectRoom(emitRoute,null,true)
      } else if (next.kind === 'product' && previous.kind === 'showroom' && history.state?.payphoneFromRoom === next.id
          && gallery.current?.visit().model === next.id && !prefersLessMotion()) {
        connectRoom(emitRoute,gallery.current.handoff())
      } else emitRoute()
    }
    window.addEventListener('popstate',pop)
    return () => window.removeEventListener('popstate',pop)
  }, [path])

  const quantity = (id: ProductId, option: string, delta: number) => setCart((items) => updateCart(items, id, option, delta))
  const toggle = (id: ProductId) => setSelected((items) => toggleComparison(items, id))
  const save = (id: ProductId) => setSaved((items) => items.includes(id) ? items.filter((value) => value !== id) : [...items, id])
  const selection = { selected, saved, onCompare: toggle, onSave: save }

  function onNavigate(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('a[href^="/"]:not([href^="//"])')
    const href = link?.getAttribute('href')
    const next = href && siteBase && (href === siteBase || href.startsWith(siteBase + '/'))
      ? href.slice(siteBase.length) || '/' : href
    if (!next || link?.target || link?.hasAttribute('download')) return
    event.preventDefault()
    if ((next === '/showroom' || next.startsWith('/showroom?model=')) && route.kind === 'home' && gallery.current) {
      gallery.current.enter()
      return
    }
    if (route.kind === 'showroom' && link?.hasAttribute('data-room-detail') && gallery.current) {
      if (sharedTransition.current) return
      const visit = gallery.current.visit()
      const source = prefersLessMotion() ? null : gallery.current.handoff()
      history.replaceState({ ...history.state, payphoneRoom:visit },'')
      connectRoom(() => navigate(next,{ payphoneFromRoom:visit.model }),source)
      return
    }

    const art = next.startsWith('/products/') ? link?.closest('article')?.querySelector<HTMLElement>('.product-art') : null
    if (!art || !document.startViewTransition || sharedTransition.current || prefersLessMotion()) {
      navigate(next)
      return
    }
    art.style.viewTransitionName = 'selected-device'
    sharedTransition.current = true
    const transition = document.startViewTransition(() => { flushSync(() => navigate(next)) })
    void transition.ready.catch(() => {})
    void transition.finished.catch(() => {}).finally(() => {
      sharedTransition.current = false
      art.style.removeProperty('view-transition-name')
    })
  }

  function renderAccount(section?:string) {
    return <>
      <LocalAccount key={section ?? 'home'} section={section} demo={local} legacy={orders}
        onLegacyCancel={(id) => setOrders((previous) => cancelOrder(previous, id))} />
      {!section && <div className="container"><RecentlyViewed history={viewed} /></div>}
    </>
  }
  function renderPage() {
    switch (route.kind) {
      case 'home':
      case 'showroom': return <>
        <Showroom key="continuous-gallery" ref={gallery}
          featuredId={route.kind === "showroom" ? roomVisit?.model ?? products.find(({ id }) => id === roomParams.get("model"))?.id
            ?? products.find(({ category }) => category === roomParams.get("device"))?.id ?? featuredDevice : featuredDevice}
          home={route.kind === 'home'} restore={roomVisit} onEnter={(id) => navigate('/showroom?model=' + id)} purpose={workPurpose} onPurpose={setWorkPurpose} />
        {local.state?.settings.notice && <aside className="container local-notice" aria-label="쇼룸 공지">{local.state.settings.notice}</aside>}
        <HomeCollection /><PurposeDiscovery purpose={workPurpose} onPurpose={setWorkPurpose} /><HomeIntelligence />
      </>
      case 'catalog': return <Collection key={route.category} category={route.category} selection={selection} variants={variants} />
      case 'product': return <Detail key={route.id} product={products.find((item) => item.id === route.id)!} cart={cart} selected={selected} saved={saved} variants={variants} reviews={local.state?.reviews ?? []}
        onBackToRoom={detailFromRoom ? () => history.back() : undefined}
        onAdd={quantity} onBuy={(id, option, amount) => {
          quantity(id, option, amount)
          navigate('/checkout?' + new URLSearchParams({ line:cartLineKey({ id, option }) }))
        }} onCompare={toggle} onSave={save} />
      case 'search': return <Search selection={selection} recent={recent} onSearch={(term) => setRecent((items) => prioritize(items, term))} />
      case 'recommend': return <Recommend key={path.split('?')[0]} selection={selection} variants={variants} />
      case 'wishlist': return <Wishlist selection={selection} />
      case 'compare': return <Compare selected={selected} onToggle={toggle} variants={variants} />
      case 'cart': return <Cart items={cart} onQuantity={quantity} variants={variants} />
      case 'checkout': {
        const lines = new URLSearchParams(location.search).getAll('line')
        const purchase = lines.length ? cart.filter((item) => lines.includes(cartLineKey(item))) : cart
        return <LocalCheckout key={path} items={purchase} demo={local} onOrder={(order) => {
          local.setState((previous) => previous ? { ...previous, orders: [order,...previous.orders.filter(({id})=>id!==order.id)] } : previous)
          setCart((items) => items.filter((item) => !order.quote.lines.some((purchased) => cartLineKey(item) === cartLineKey(purchased))))
          navigate('/order/complete?id=' + order.id)
        }} />
      }
      case 'complete': {
        const found = local.state?.orders.find(({ id }) => id === roomParams.get('id'))
        const legacyOrder = orders.find(({id})=>id===roomParams.get('id'))
        if (!found && !legacyOrder && !local.state && !local.error) return <section className="container inner-page"><h1 id="page-title" tabIndex={-1}>로컬 주문 확인 중</h1></section>
        return found ? <LocalComplete order={found} /> : <OrderComplete order={legacyOrder} />
      }
      case 'account': return renderAccount()
      case 'login':
      case 'register': return <LocalLogin key={route.kind} register={route.kind === 'register'} demo={local} />
      case 'admin': return <LocalAdminScreen demo={local} />
      case 'information': return route.section.startsWith('/account/')
        ? renderAccount(route.section)
        : route.section === '/support/inquiry'
          ? <LocalInquiry demo={local} />
          : <Information key={route.section} section={route.section} address={address} onAddress={setAddress} />
      default: return <section className="container inner-page"><h1 id="page-title" tabIndex={-1}>페이지를 찾을 수 없습니다</h1>
        <a className="button button-outline cart-link" href="/">쇼룸으로 돌아가기</a></section>
    }
  }

  return <div className="app-shell" onClick={onNavigate}>
    <a href="#main" className="skip-link" onClick={(event) => {
      event.preventDefault()
      main.current?.focus()
      main.current?.scrollIntoView()
    }}>본문으로 건너뛰기</a>
    {route.kind === 'admin' ? <header className="site-header"><div className="container admin-header"><Brand /><a href="/">고객용 쇼룸</a></div></header>
      : <Header count={formatQuantity(cart)} route={route} />}
    <main id="main" tabIndex={-1} ref={main}>{renderPage()}</main>
    <footer className="site-footer">
      <div className="container footer-inner"><Brand /><p>상품 탐색 데모 · 실제 판매 및 결제 없음</p>
        <nav className="sub-nav" aria-label="이용 및 지원">
          <button className="text-link" type="button" aria-pressed={motion==="reduced"} onClick={()=>setMotion((value)=>value==="reduced"?"system":"reduced")}>모션 줄이기</button>
          <a href="/support">고객지원</a><a href="/terms">이용 안내</a><a href="/privacy">데이터 보관</a><a href="/shipping-returns">배송·반품</a>
        </nav>
      </div>
    </footer>
  </div>
}













