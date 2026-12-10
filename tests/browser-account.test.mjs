import test from 'node:test'
import assert from 'node:assert/strict'
import { createBrowserAccount, readBrowserAccount, verifyBrowserAccount } from '../src/browserAccount.ts'

test('browser account verifies a password without saving the original text', async () => {
  const account = await createBrowserAccount('payphone_user', 'sample-passphrase-93')
  const saved = JSON.stringify(account)
  assert.equal(saved.includes('sample-passphrase-93'), false)
  assert.deepEqual(readBrowserAccount(saved), account)
  assert.equal(await verifyBrowserAccount(account, 'payphone_user', 'sample-passphrase-93'), true)
  assert.equal(await verifyBrowserAccount(account, 'payphone_user', 'wrong-passphrase'), false)
  assert.equal(await verifyBrowserAccount(account, 'other_user', 'sample-passphrase-93'), false)
})

test('browser account rejects malformed saved data and short passwords', async () => {
  assert.equal(readBrowserAccount('{broken'), null)
  assert.equal(readBrowserAccount(JSON.stringify({ version: 1, username: 'test' })), null)
  await assert.rejects(createBrowserAccount('a', 'short'))
})
