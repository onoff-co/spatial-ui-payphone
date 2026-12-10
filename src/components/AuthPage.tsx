import { useState } from 'react'
import type { FormEvent } from 'react'
import { validUsername } from '../browserAccount'

export function AuthPage({ mode, accountName, signedIn, onRegister, onSignIn, onSignOut, onDelete }: {
  mode: 'login' | 'register'
  accountName: string | null
  signedIn: boolean
  onRegister: (username: string, password: string) => Promise<boolean>
  onSignIn: (username: string, password: string) => Promise<boolean>
  onSignOut: () => void
  onDelete: () => void
}) {
  const register = mode === 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState({ username: '', password: '', confirmation: '', form: '' })
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const name = username.trim()
    const next = {
      username: validUsername(name) ? '' : '아이디는 2~24자의 문자, 숫자, 밑줄 또는 붙임표로 입력하세요.',
      password: password.length >= 8 ? '' : '비밀번호는 8자 이상 입력하세요.',
      confirmation: register && password !== confirmation ? '비밀번호가 일치하지 않습니다.' : '',
      form: '',
    }
    setErrors(next)
    if (next.username || next.password || next.confirmation) return
    setPending(true)
    try {
      const success = register ? await onRegister(name, password) : await onSignIn(name, password)
      if (!success) {
        setErrors({ ...next, form: register ? '이 브라우저에는 이미 계정이 있습니다.' : '아이디 또는 비밀번호를 확인하세요.' })
        return
      }
      setPassword('')
      setConfirmation('')
      setNotice(register ? '계정을 만들고 로그인했습니다.' : '로그인했습니다.')
    } catch {
      setErrors({ ...next, form: '계정 정보를 처리하지 못했습니다. 브라우저 설정을 확인하고 다시 시도하세요.' })
    } finally {
      setPending(false)
    }
  }

  return <section className="container inner-page auth-page">
    <div className="page-intro"><div>
      <h1 id="page-title" tabIndex={-1}>{register ? '회원가입' : '로그인'}</h1>
      <p>이 브라우저에서만 사용하는 계정입니다. 서버에 전송하거나 다른 기기와 동기화하지 않습니다.</p>
    </div></div>
    <div className="auth-panel">
      {signedIn ? <>
        <h2>{accountName}님, 로그인 중입니다.</h2>
        <p>관심 상품과 장바구니는 이 브라우저에 저장됩니다.</p>
        <div className="auth-actions"><a className="button" href="/cart">장바구니 보기</a>
          <button className="button button-outline" type="button" onClick={() => { onSignOut(); setNotice('로그아웃했습니다.') }}>로그아웃</button></div>
        {confirmDelete ? <div className="auth-delete">
          <p>이 브라우저의 계정 정보를 삭제합니다. 장바구니와 관심 상품은 유지됩니다.</p>
          <button className="button button-outline" type="button" onClick={() => { onDelete(); setConfirmDelete(false); setNotice('계정 정보를 삭제했습니다.') }}>계정 삭제</button>
          <button className="text-link" type="button" onClick={() => setConfirmDelete(false)}>취소</button>
        </div> : <button className="text-link" type="button" onClick={() => setConfirmDelete(true)}>계정 삭제</button>}
      </> : register && accountName ? <>
        <h2>저장된 계정이 있습니다.</h2>
        <p>이 브라우저에서는 한 계정만 사용할 수 있습니다.</p>
        <a className="button" href="/login">로그인하기</a>
      </> : <>
        <form className="auth-form" onSubmit={submit} noValidate>
          <div className="auth-field"><label htmlFor="account-username">아이디</label>
            <input id="account-username" name="username" type="text" autoComplete="username" required minLength={2} maxLength={24}
              value={username} aria-invalid={Boolean(errors.username)} aria-describedby={errors.username ? 'username-error' : undefined}
              onChange={(event) => { setUsername(event.target.value); setErrors((old) => ({ ...old, username: '', form: '' })) }} />
            {errors.username && <p className="form-error" id="username-error">{errors.username}</p>}
          </div>
          <div className="auth-field"><label htmlFor="account-password">비밀번호</label>
            <div className="auth-password"><input id="account-password" name="password" type={visible ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} value={password}
              aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined}
              onChange={(event) => { setPassword(event.target.value); setErrors((old) => ({ ...old, password: '', form: '' })) }} />
              <button type="button" aria-pressed={visible} onClick={() => setVisible((old) => !old)}>{visible ? '숨기기' : '보기'}</button></div>
            {errors.password && <p className="form-error" id="password-error">{errors.password}</p>}
          </div>
          {register && <div className="auth-field"><label htmlFor="account-confirmation">비밀번호 확인</label>
            <input id="account-confirmation" name="confirmation" type={visible ? 'text' : 'password'} autoComplete="new-password" required
              value={confirmation} aria-invalid={Boolean(errors.confirmation)} aria-describedby={errors.confirmation ? 'confirmation-error' : undefined}
              onChange={(event) => { setConfirmation(event.target.value); setErrors((old) => ({ ...old, confirmation: '', form: '' })) }} />
            {errors.confirmation && <p className="form-error" id="confirmation-error">{errors.confirmation}</p>}
          </div>}
          {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
          <button className="button" type="submit" disabled={pending}>{pending ? '처리 중…' : register ? '계정 만들기' : '로그인'}</button>
        </form>
        <p className="auth-switch">{register ? '이미 계정이 있나요?' : '계정이 없나요?'} <a href={register ? '/login' : '/register'}>{register ? '로그인' : '회원가입'}</a></p>
        <p className="auth-note">다른 서비스에서 사용하는 비밀번호는 입력하지 마세요. 비밀번호 원문은 저장하지 않습니다.</p>
      </>}
      {notice && <p className="inline-status" role="status">{notice}</p>}
    </div>
  </section>
}
