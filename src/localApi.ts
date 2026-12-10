import { useCallback, useEffect, useState } from 'react'
import type { LocalState } from './demoCommerce'

export class DemoApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) { super(message); this.status=status }
}

export async function demoRequest<T>(path: string, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/demo' + path, {
    credentials:'same-origin',
    ...(body === undefined ? {} : { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body) }),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw new DemoApiError('로컬 데모 서버를 실행해 주세요.',503)
  const payload = await response.json()
  if (!response.ok) throw new DemoApiError(payload?.error || '로컬 데모 요청을 처리하지 못했습니다.', response.status)
  return payload as T
}
export const demoMessage = (error: unknown) => error instanceof DemoApiError ? error.message : '로컬 데모 서버에 연결하지 못했습니다.'

let firstLoad: Promise<LocalState> | null = null

export function useLocalDemo() {
  const [state,setState] = useState<LocalState|null>(null)
  const [error,setError] = useState('')
  const refresh = useCallback(async () => {
    try {
      const next = await demoRequest<LocalState>('/state')
      setState(next); setError('')
      return next
    } catch (failure) { setError(demoMessage(failure)); return null }
  },[])
  useEffect(() => {
    let active = true
    const pending = firstLoad ?? demoRequest<LocalState>('/state')
    firstLoad = pending
    const clear = () => { if (firstLoad === pending) firstLoad = null }
    void pending.then(
      (next) => { clear(); if (active) setState(next) },
      (failure) => { clear(); if (active) setError(demoMessage(failure)) },
    )
    return () => { active=false }
  },[])
  return { state, error, refresh, setState }
}
export type DemoController = ReturnType<typeof useLocalDemo>

