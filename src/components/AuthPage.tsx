import { useState } from 'react'

export function AuthPage({ mode, accountExists, signedIn, onRegister, onSignIn, onSignOut, onDelete }: {
  mode: 'login' | 'register'
  accountExists: boolean
  signedIn: boolean
  onRegister: () => void
  onSignIn: () => void
  onSignOut: () => void
  onDelete: () => void
}) {
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const register = mode === 'register'

  return <section className="container inner-page auth-page">
    <div className="page-intro"><div>
      <h1 id="page-title" tabIndex={-1}>{register ? '회원가입' : '로그인'}</h1>
      <p>계정 상태는 이 브라우저에만 저장됩니다. 다른 기기와 동기화되지 않습니다.</p>
    </div></div>
    <div className="auth-panel">
      {signedIn ? <>
        <p>쇼룸 계정으로 로그인 중입니다.</p>
        <button className="button button-outline" type="button" onClick={() => { onSignOut(); setNotice('로그아웃되었습니다.') }}>로그아웃</button>
        {confirmDelete ? <div className="auth-delete">
          <p>이 브라우저의 계정 상태를 삭제합니다.</p>
          <button className="button button-outline" type="button" onClick={() => { onDelete(); setConfirmDelete(false); setNotice('계정을 삭제했습니다.') }}>삭제</button>
          <button className="text-link" type="button" onClick={() => setConfirmDelete(false)}>취소</button>
        </div> : <button className="text-link" type="button" onClick={() => setConfirmDelete(true)}>계정 삭제</button>}
      </> : register ? accountExists ? <>
        <p>이 브라우저에 계정이 있습니다.</p>
        <a className="button" href="/login">로그인하기</a>
      </> : <>
        <p>쇼룸 계정을 만들고 제품 탐색을 이어가세요.</p>
        <button className="button" type="button" onClick={() => { onRegister(); setNotice('계정이 만들어졌습니다.') }}>계정 만들기</button>
      </> : accountExists ? <>
        <p>이 브라우저에 저장된 계정으로 로그인합니다.</p>
        <button className="button" type="button" onClick={() => { onSignIn(); setNotice('로그인되었습니다.') }}>로그인하기</button>
      </> : <>
        <p>저장된 계정이 없습니다. 먼저 계정을 만들어 주세요.</p>
        <a className="button" href="/register">회원가입하기</a>
      </>}
      {notice && <p className="inline-status" role="status">{notice}</p>}
    </div>
  </section>
}
