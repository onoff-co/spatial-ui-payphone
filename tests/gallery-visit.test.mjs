import test from 'node:test'
import assert from 'node:assert/strict'
import { readRoomVisit } from '../src/galleryVisit.ts'
import { products } from '../src/catalog.ts'

const valid = { model:'slate-12', scrollY:327.5, exploring:true,
  camera:{ x:.28, y:-.34, zoom:.91, scroll:.48, bay:2 } }

test('the visited model, camera and scroll are independent of the room link’s initial model', () => {
  const entry = structuredClone({ payphoneRoom:valid })
  assert.deepEqual(readRoomVisit(entry,products),valid)
  assert.equal(readRoomVisit(entry,products)?.model,'slate-12')
})
test('unrelated history entries and invalid camera positions do not restore an overlay or room state', () => {
  assert.equal(readRoomVisit(null,products),undefined)
  assert.equal(readRoomVisit({ payphoneFromRoom:'slate-12' },products),undefined)
  assert.equal(readRoomVisit({ payphoneRoom:{ ...valid, model:'unlisted' } },products),undefined)
  assert.equal(readRoomVisit({ payphoneRoom:{ ...valid, scrollY:-1 } },products),undefined)
  assert.equal(readRoomVisit({ payphoneRoom:{ ...valid, camera:{ ...valid.camera,x:2 } } },products),undefined)
  assert.equal(readRoomVisit({ payphoneRoom:{ ...valid, camera:{ ...valid.camera,zoom:NaN } } },products),undefined)
})
