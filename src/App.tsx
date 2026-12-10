import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'
import { flushSync } from 'react-dom'
import type { MouseEvent } from 'react'
import { decodeCart, formatQuantity, products, toggleComparison, updateCart } from './catalog'
import type { CartItem, ProductId } from './catalog'
import { prioritize, readList, readProductIds } from './discovery'
import { parseRoute, readComparison } from './spatial'
import { Brand, Header } from './components/Header'
import { Showroom } from './components/Showroom'
import './components/storefront.css'
import './page-layout.css'
import type { ShowroomControl } from './components/Showroom'
import { Recommend } from './components/Recommendation'
import { Collection, HomeCollection } from './components/Collection'
import { Compare, Detail } from './components/ProductPages'
import { AuthPage } from './components/AuthPage'
import { CartPage } from './components/CartPage'
import { createBrowserAccount, readBrowserAccount, verifyBrowserAccount } from './browserAccount'
import type { BrowserAccount } from './browserAccount'
import { motionEvent, prefersLessMotion } from './motion'
import { readRoomVisit } from './galleryVisit'
import type { DeviceHandoff } from './galleryVisit'
import { moveDeviceFrame, showDeviceFrame, waitForDeviceFrame } from './deviceHandoff'
import { seedVariants } from './demoCommerce'
import { HomeIntelligence, PurposeDiscovery, Search, Wishlist } from './components/DiscoveryPages'
import { CommunityPage } from './components/CommunityPage'
import { MyPage, OrderHistoryPage } from './components/MyPage'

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

function SignInRequired() {
  return <section className="container inner-page">
    <div className="page-intro"><h1 id="page-title" tabIndex={-1}>로그인이 필요합니다</h1></div>
    <a className="button" href="/login">로그인하기</a>
  </section>
}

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
  const [selected, setSelected] = useStored<readonly ProductId[]>('payphone-comparison-v1', readComparison)
  const [workPurpose, setWorkPurpose] = useState('')
  const [motion,setMotion] = useStored<'system'|'reduced'>('payphone-motion-v1',(raw)=>raw==='reduced'?'reduced':'system',identity)
  useEffect(()=>{
    document.documentElement.dataset.motion=motion
    window.dispatchEvent(new Event(motionEvent))
  },[motion])
  const [saved, setSaved] = useStored<readonly ProductId[]>('payphone-wishlist-v1', readProductIds)
  const [cartItems, setCartItems] = useStored<readonly CartItem[]>('payphone-cart-v2', decodeCart)
  const [recent, setRecent] = useStored<readonly string[]>('payphone-search-v1', readList)
  const [featured] = useStored<ProductId>('payphone-featured-v1', readFeatured, identity)
  const [account, setAccount] = useStored<BrowserAccount | null>('payphone-browser-account-v2', readBrowserAccount)
  const [signedIn, setSignedIn] = useState(() => {
    try { return Boolean(readBrowserAccount(localStorage.getItem('payphone-browser-account-v2'))) && sessionStorage.getItem('payphone-browser-session-v2') === 'true' }
    catch { return false }
  })
  useEffect(() => {
    try { sessionStorage.setItem('payphone-browser-session-v2', String(signedIn)) } catch { /* Keep the current tab state. */ }
  }, [signedIn])
  useEffect(() => {
    if (signedIn && (route.kind === 'login' || route.kind === 'register')) {
      history.replaceState(null, '', siteBase + '/account')
      emitRoute()
    }
  }, [signedIn, route.kind])
  const variants = seedVariants()
  const featuredDevice = featured
  const main = useRef<HTMLElement>(null)
  const gallery = useRef<ShowroomControl>(null)
  const sharedTransition = useRef(false)
  const roomTransition = useRef<ViewTransition | null>(null)
  const lastPath = useRef(path)
  const initialRoomScroll = useRef(roomVisit?.scrollY)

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

  const toggle = (id: ProductId) => setSelected((items) => toggleComparison(items, id))
  const save = (id: ProductId) => {
    if (signedIn) setSaved((items) => items.includes(id) ? items.filter((value) => value !== id) : [...items, id])
  }
  const changeCart = (id: ProductId, option: string, delta: number) => {
    if (signedIn) setCartItems((items) => updateCart(items, id, option, delta))
  }
  const selection = { selected, saved, signedIn, onCompare: toggle, onSave: save }
  const myPage = () => <MyPage username={account?.username ?? ''} cartItems={cartItems} saved={saved}
    onSignOut={() => { setSignedIn(false); navigate('/login') }}
    onDelete={() => { setAccount(null); setSignedIn(false); navigate('/login') }} />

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

  function renderPage() {
    switch (route.kind) {
      case 'home':
      case 'showroom': return <>
        <Showroom key="continuous-gallery" ref={gallery}
          featuredId={route.kind === "showroom" ? roomVisit?.model ?? products.find(({ id }) => id === roomParams.get("model"))?.id
            ?? products.find(({ category }) => category === roomParams.get("device"))?.id ?? featuredDevice : featuredDevice}
          home={route.kind === 'home'} restore={roomVisit} onEnter={(id) => navigate('/showroom?model=' + id)} purpose={workPurpose} onPurpose={setWorkPurpose} />
        {route.kind === 'home' && <><HomeCollection /><PurposeDiscovery purpose={workPurpose} onPurpose={setWorkPurpose} /><HomeIntelligence /></>}
      </>
      case 'catalog': return <Collection key={route.category} category={route.category} selection={selection} variants={variants} />
      case 'product': return <Detail key={route.id} product={products.find((item) => item.id === route.id)!} selected={selected} saved={saved} signedIn={signedIn}
        cartItems={cartItems} onAddToCart={(id, option) => changeCart(id, option, 1)}
        onBackToRoom={detailFromRoom ? () => history.back() : undefined} onCompare={toggle} onSave={save} />
      case 'search': return <Search selection={selection} recent={recent} onSearch={(term) => setRecent((items) => prioritize(items, term))} />
      case 'recommend': return <Recommend key={path.split('?')[0]} selection={selection} variants={variants} />
      case 'wishlist': return signedIn ? <Wishlist selection={selection} /> : <SignInRequired />
      case 'compare': return <Compare selected={selected} onToggle={toggle} />
      case 'community': return <CommunityPage />
      case 'cart': return signedIn ? <CartPage items={cartItems} onQuantity={changeCart} /> : <SignInRequired />
      case 'account': return signedIn ? myPage() : <SignInRequired />
      case 'information': return route.section === '/account/orders'
        ? signedIn ? <OrderHistoryPage /> : <SignInRequired />
        : <section className="container inner-page"><h1 id="page-title" tabIndex={-1}>페이지를 찾을 수 없습니다</h1><a className="button button-outline cart-link" href="/">쇼룸으로 돌아가기</a></section>
      case 'login':
      case 'register': return signedIn ? myPage() : <AuthPage key={route.kind} mode={route.kind} accountName={account?.username ?? null} signedIn={false}
        onRegister={async (username, password) => {
          if (account) return false
          const next = await createBrowserAccount(username, password)
          setAccount(next); setSignedIn(true); return true
        }}
        onSignIn={async (username, password) => {
          if (!account || !await verifyBrowserAccount(account, username, password)) return false
          setSignedIn(true); return true
        }}
        onSignOut={() => setSignedIn(false)} onDelete={() => { setAccount(null); setSignedIn(false) }} />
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
    <Header route={route} cartCount={formatQuantity(cartItems)} signedIn={signedIn} />
    <main id="main" tabIndex={-1} ref={main}>{renderPage()}</main>
    <footer className="site-footer">
      <div className="container footer-inner"><Brand />
        <nav className="sub-nav" aria-label="이용 및 지원">
          <button className="text-link" type="button" aria-pressed={motion==="reduced"} onClick={()=>setMotion((value)=>value==="reduced"?"system":"reduced")}>모션 줄이기</button>
          <a href="/search">제품 검색</a><a href="/compare">제품 비교</a><a href="/community">커뮤니티</a>
        </nav>
      </div>
    </footer>
  </div>
}













