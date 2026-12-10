import test from 'node:test'
import assert from 'node:assert/strict'
import { readCriteria, rankProducts, explainMatches, parseMinimum } from '../src/recommend.ts'
import { products } from '../src/catalog.ts'
import { samplePassage, roomBay, closeDistance, sampleShowroomFlight } from '../src/galleryPath.ts'

test('PC monitor output is separate from built-in screen resolution', () => {
  const monitor = readCriteria(new URLSearchParams('device=desktop&resolution=uhd&signal=output'))
  assert.deepEqual(rankProducts(monitor).map(({ product }) => product.id), ['forge-tower','core-s'])
  assert.deepEqual(rankProducts({ ...monitor, screen: 'wide' }), [])
  assert.deepEqual(rankProducts({ ...monitor, signal: 'panel' }), [])
})
test('model, memory, storage and all required features are enforced together', () => {
  const query = new URLSearchParams('device=laptop&model=form-16&memory=32&storage=1024&feature=usb4&feature=hdmi')
  const [result] = rankProducts(readCriteria(query))
  assert.equal(result.product.id, 'form-16')
  assert.ok(explainMatches(result.product, readCriteria(query)).some((value) => value.includes('HDMI')))
  query.append('feature', 'pen')
  assert.deepEqual(rankProducts(readCriteria(query)), [])
})
test('invalid bookmarked options do not become selections', () => {
  const normalized = readCriteria(new URLSearchParams('device=unknown&model=nope&resolution=nope&memory=-1&feature=bad&feature=usb4&feature=usb4'))
  assert.equal(normalized.device, 'all')
  assert.equal(normalized.model, '')
  assert.equal(normalized.memory, '')
  assert.deepEqual(normalized.features, ['usb4'])
  assert.equal(parseMinimum('not a size'), 0)
})
test('camera has a continuous track and aligns with the gateway before reaching its plane', () => {
  const start = { x: 0, y: .55, z: 13.3 }
  assert.deepEqual(samplePassage(start, 0, 2.83), start)
  const opening = samplePassage(start, .78, 2.83)
  assert.ok(Math.abs(opening.x - 2.83) < .05)
  assert.ok(opening.z < .5 && opening.z > -1)
  assert.ok(samplePassage(start, 1, 2.83).z < -3)
  assert.equal(products.filter(({ category }) => category === 'desktop').length, 2)
})
test('the camera follows the gateway before arriving at the selected product bay', () => {
  const start = { x: .68, y: .55, z: 13.3 }
  const gate = 2.83
  const selected = roomBay(4, products.length)
  const end = { x: gate + selected.x, y: .36, z: selected.z + 5.2 }
  assert.deepEqual(sampleShowroomFlight(start, end, gate, 0), start)
  const exit = sampleShowroomFlight(start, end, gate, .64)
  assert.ok(Math.abs(exit.x - gate) < .001 && exit.z < -3.5)
  assert.deepEqual(sampleShowroomFlight(start, end, gate, 1), end)
  assert.ok(roomBay(0, 6).x < roomBay(1, 6).x && roomBay(1, 6).x < selected.x)
  assert.ok(sampleShowroomFlight(start, end, gate, .9).z < exit.z)
})
test('close framing protects the whole product on mobile and fills the desktop stage', () => {
  for (const [aspect, fov] of [[.63, 55], [1.3, 47], [2.45, 39]]) {
    const depth = closeDistance(aspect, fov, 4, 3.1)
    const height = 2 * depth * Math.tan(fov * Math.PI / 360)
    const width = height * aspect
    assert.ok(4 / width < .82 && 3.1 / height < .70)
    assert.ok(4 / width > (aspect < 1 ? .71 : .30) || 3.1 / height > .55)
  }
})

