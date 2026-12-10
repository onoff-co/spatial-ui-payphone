import { useEffect, useRef, useState } from "react";
import mark from "../assets/mark.svg";
import type { Route } from "../spatial";
import { products } from "../catalog";

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="PAYPHONE 메인">
      <img src={mark} width="26" height="26" alt="" />
      <span lang="en">PAYPHONE</span>
    </a>
  );
}

const navigation = [
  { href: "/showroom", label: "쇼룸" },
  { href: "/pcs", label: "PC" },
  { href: "/laptops", label: "노트북" },
  { href: "/tablets", label: "태블릿" },
  { href: "/recommend", label: "맞춤 추천" },
  { href: "/compare", label: "비교" },
  { href: "/community", label: "커뮤니티" },
];

function active(route: Route, href: string) {
  if (href === "/showroom")
    return route.kind === "showroom" || route.kind === "home";
  if (route.kind === "catalog")
    return (
      { laptop: "/laptops", tablet: "/tablets", desktop: "/pcs" }[
        route.category
      ] === href
    );
  if (route.kind === "product") {
    const category = products.find(({ id }) => id === route.id)?.category;
    return category ? { laptop: "/laptops", tablet: "/tablets", desktop: "/pcs" }[category] === href : false;
  }
  return href === "/" + route.kind;
}

export function Header({ route, cartCount, signedIn }: { route: Route; cartCount: number; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const mobile = useRef<HTMLDivElement>(null);
  const identifier =
    route.kind === "catalog" ? route.kind + route.category : route.kind;
  useEffect(() => setOpen(false), [identifier]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !mobile.current?.contains(event.target)
      )
        setOpen(false);
    }
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <nav className="main-nav" aria-label="주 메뉴">
          {navigation.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              aria-current={active(route, href) ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <nav className="account-nav" aria-label={signedIn ? "검색, 장바구니, 관심 상품 및 계정" : "검색 및 계정"}>
          <a
            href="/search"
            className="header-search"
            aria-current={route.kind === "search" ? "page" : undefined}
          >
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.55"
            >
              <circle cx="10.6" cy="10.6" r="5.9" />
              <path d="m15 15 5 5" />
            </svg>
            <span>검색</span>
          </a>
          {signedIn && <>
            <a href="/cart" className="bag utility-desktop" aria-current={route.kind === "cart" ? "page" : undefined}>
              장바구니 <span className="bag-count">{cartCount}</span>
            </a>
            <a href="/wishlist" className="wishlist-nav utility-desktop" aria-current={route.kind === "wishlist" ? "page" : undefined}>
              관심 상품
            </a>
          </>}
          {signedIn ? <a href="/account" className="auth-link utility-desktop" aria-current={route.kind === "account" ? "page" : undefined}>마이페이지</a> : <>
            <a href="/login" className="auth-link utility-desktop" aria-current={route.kind === "login" ? "page" : undefined}>로그인</a>
            <a href="/register" className="auth-action utility-desktop" aria-current={route.kind === "register" ? "page" : undefined}>회원가입</a>
          </>}
        </nav>
        <div
          className="mobile-navigation"
          ref={mobile}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              setOpen(false);
              button.current?.focus();
            }
          }}
        >
          <button
            className="menu-trigger"
            type="button"
            ref={button}
            aria-expanded={open}
            aria-controls="mobile-links"
            onClick={() => setOpen(!open)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
            >
              {open ? (
                <path d="m4 4 12 12M16 4 4 16" />
              ) : (
                <path d="M2 6h16M2 13h16" />
              )}
            </svg>
            <span className="visually-hidden">
              {open ? "메뉴 닫기" : "메뉴 열기"}
            </span>
          </button>
          <nav
            id="mobile-links"
            className="mobile-links"
            hidden={!open}
            aria-label="모바일 메뉴"
          >
            {navigation.map(({ href, label }) => (
              <a
                href={href}
                key={href}
                aria-current={active(route, href) ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </a>
            ))}
            {signedIn && <>
              <a href="/cart" aria-current={route.kind === "cart" ? "page" : undefined} onClick={() => setOpen(false)}>장바구니 · {cartCount}개</a>
              <a href="/wishlist" aria-current={route.kind === "wishlist" ? "page" : undefined} onClick={() => setOpen(false)}>
                관심 상품
              </a>
            </>}
            {signedIn ? <a href="/account" aria-current={route.kind === "account" ? "page" : undefined} onClick={() => setOpen(false)}>마이페이지</a> : <>
              <a href="/login" aria-current={route.kind === "login" ? "page" : undefined} onClick={() => setOpen(false)}>로그인</a>
              <a href="/register" aria-current={route.kind === "register" ? "page" : undefined} onClick={() => setOpen(false)}>회원가입</a>
            </>}
          </nav>
        </div>
      </div>
    </header>
  );
}
