import assert from 'node:assert/strict'
import test from 'node:test'
import { chavePublicaPareceAccessToken, garantirChavePublicaSegura } from '../src/config/chavePublicaMp.js'

test('bloqueia Access Token e aceita Public Key no formato uuid', () => {
  assert.equal(
    chavePublicaPareceAccessToken('APP_USR-1234567890123456-010126-abcdef1234567890abcdef1234567890-123456789'),
    true,
  )
  assert.equal(chavePublicaPareceAccessToken('APP_USR-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'), false)
  assert.equal(chavePublicaPareceAccessToken(''), false)
  assert.doesNotThrow(() => garantirChavePublicaSegura('APP_USR-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'))
  assert.throws(
    () => garantirChavePublicaSegura('APP_USR-1234567890123456-010126-abcdef1234567890abcdef1234567890-123456789'),
    /Access Token/,
  )
})
