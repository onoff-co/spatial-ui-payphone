import { useState } from 'react'
import { formatQuantity, products } from '../catalog'
import type { CartItem, ProductId } from '../catalog'
import { productPath } from '../spatial'

export function MyPage({ username, cartItems, saved, onSignOut, onDelete }: {
  username: string
  cartItems: readonly CartItem[]
  saved: readonly ProductId[]
  onSignOut: () => void
  onDelete: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const savedProducts = products.filter(({ id }) => saved.includes(id))

  return <section className="container inner-page my-page">
    <div className="page-intro">
      <div><h1 id="page-title" tabIndex={-1}>마이페이지</h1><p>{username}님</p></div>
      <button className="text-link" type="button" onClick={onSignOut}>로그아웃</button>
    </div>
    <div className="my-page-sections">
      <section aria-labelledby="my-cart-title">
        <div className="my-section-heading"><h2 id="my-cart-title">장바구니</h2><a className="text-link" href="/cart">전체 보기</a></div>
        {cartItems.length ? <ul className="my-item-list">{cartItems.slice(0, 3).map((item) => {
          const product = products.find(({ id }) => id === item.id)!
          return <li key={`${item.id}-${item.option}`}><a href={productPath(item.id)}>{product.name}</a><span>{item.option} · {item.quantity}개</span></li>
        })}</ul> : <p className="my-empty">장바구니에 담긴 제품이 없습니다.</p>}
        {cartItems.length > 0 && <p className="my-count">총 {formatQuantity(cartItems)}개</p>}
      </section>
      <section aria-labelledby="my-saved-title">
        <div className="my-section-heading"><h2 id="my-saved-title">관심 상품</h2><a className="text-link" href="/wishlist">전체 보기</a></div>
        {savedProducts.length ? <ul className="my-item-list">{savedProducts.slice(0, 3).map((product) =>
          <li key={product.id}><a href={productPath(product.id)}>{product.name}</a><span>{product.finish}</span></li>
        )}</ul> : <p className="my-empty">저장한 제품이 없습니다.</p>}
        {savedProducts.length > 0 && <p className="my-count">총 {savedProducts.length}개</p>}
      </section>
      <section className="my-orders" aria-labelledby="my-orders-title">
        <div className="my-section-heading"><h2 id="my-orders-title">주문·결제 내역</h2><a className="text-link" href="/account/orders">내역 보기</a></div>
        <p className="my-empty">확인할 주문·결제 내역이 없습니다.</p>
      </section>
    </div>
    <div className="my-account-settings">
      {confirmDelete ? <div className="my-delete-confirm">
        <p>계정을 삭제하시겠습니까? 이 브라우저에 저장한 장바구니와 관심 상품은 유지됩니다.</p>
        <button className="text-link" type="button" onClick={onDelete}>계정 삭제</button>
        <button className="text-link" type="button" onClick={() => setConfirmDelete(false)}>취소</button>
      </div> : <button className="text-link" type="button" onClick={() => setConfirmDelete(true)}>계정 삭제</button>}
    </div>
  </section>
}

export function OrderHistoryPage() {
  return <section className="container inner-page my-page">
    <div className="page-intro"><div><h1 id="page-title" tabIndex={-1}>주문·결제 내역</h1></div>
      <a className="text-link" href="/account">마이페이지</a></div>
    <p className="empty-state">확인할 주문·결제 내역이 없습니다.</p>
  </section>
}
