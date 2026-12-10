export interface BrowserAccount {
  version: 1
  username: string
  salt: string
  verifier: string
}

export const validUsername = (value: string) => /^[\p{L}\p{N}_-]{2,24}$/u.test(value)
const iterations = 600_000
const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
const fromHex = (value: string) => Uint8Array.from(value.match(/.{2}/g) ?? [], (byte) => Number.parseInt(byte, 16))

async function verifier(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations }, key, 256)
  return hex(new Uint8Array(bits))
}

export async function createBrowserAccount(username: string, password: string): Promise<BrowserAccount> {
  if (!validUsername(username) || password.length < 8) throw new Error('invalid-account-input')
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { version: 1, username, salt, verifier: await verifier(password, salt) }
}

export async function verifyBrowserAccount(account: BrowserAccount, username: string, password: string) {
  if (account.username !== username) return false
  const result = await verifier(password, account.salt)
  let mismatch = 0
  for (let index = 0; index < result.length; index++) mismatch |= result.charCodeAt(index) ^ account.verifier.charCodeAt(index)
  return mismatch === 0
}

export function readBrowserAccount(raw: string | null): BrowserAccount | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (value && typeof value === 'object' && 'version' in value && value.version === 1 &&
      'username' in value && typeof value.username === 'string' && validUsername(value.username) &&
      'salt' in value && typeof value.salt === 'string' && /^[0-9a-f]{32}$/.test(value.salt) &&
      'verifier' in value && typeof value.verifier === 'string' && /^[0-9a-f]{64}$/.test(value.verifier)) {
      return { version: 1, username: value.username, salt: value.salt, verifier: value.verifier }
    }
  } catch { /* Ignore invalid saved records. */ }
  return null
}
