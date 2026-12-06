import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orthogonalRoute, segments, findJumps, pathWithJumps, labelAnchor } from '../src/board/model/route.js'

const box = (x, y, w = 100, h = 50) => ({ x, y, w, h })

test('rett horisontal linje når boksene overlapper vertikalt', () => {
	assert.deepEqual(orthogonalRoute(box(0, 0), box(300, 20)), [{ x: 100, y: 35 }, { x: 300, y: 35 }])
})

test('rett vertikal linje når boksene overlapper horisontalt', () => {
	assert.deepEqual(orthogonalRoute(box(0, 0), box(30, 200)), [{ x: 65, y: 50 }, { x: 65, y: 200 }])
})

test('Z-rute (H-V-H) når boksene ligger diagonalt og mest horisontalt fra hverandre', () => {
	const pts = orthogonalRoute(box(0, 0), box(400, 150))
	assert.deepEqual(pts, [{ x: 100, y: 25 }, { x: 250, y: 25 }, { x: 250, y: 175 }, { x: 400, y: 175 }])
	assert.deepEqual(segments(pts).map((s) => s.orient), ['h', 'v', 'h'])
})

test('Z-rute (V-H-V) når boksene ligger mest vertikalt fra hverandre', () => {
	const pts = orthogonalRoute(box(0, 0), box(150, 400))
	assert.deepEqual(segments(pts).map((s) => s.orient), ['v', 'h', 'v'])
})

test('rute mot venstre og oppover', () => {
	const pts = orthogonalRoute(box(400, 300), box(0, 0))
	assert.equal(pts[0].x, 400)
	assert.equal(pts.at(-1).x, 100)
})

test('hopp der horisontal krysser vertikal', () => {
	const h = [{ x: 0, y: 50 }, { x: 200, y: 50 }]
	const v = [{ x: 100, y: 0 }, { x: 100, y: 100 }]
	assert.deepEqual(findJumps(h, [v]), [[100]])
	assert.deepEqual(findJumps(v, [h]), [[]], 'vertikale segmenter hopper ikke')
})

test('ingen hopp når linjene bare møtes i endepunkt', () => {
	const h = [{ x: 0, y: 50 }, { x: 100, y: 50 }]
	const v = [{ x: 100, y: 0 }, { x: 100, y: 100 }]
	assert.deepEqual(findJumps(h, [v]), [[]])
})

test('path med hopp inneholder en bue', () => {
	const d = pathWithJumps([{ x: 0, y: 50 }, { x: 200, y: 50 }], [[100]], 5)
	assert.equal(d, 'M0 50 L95 50 A5 5 0 0 1 105 50 L200 50')
})

test('hopp sorteres i kjøreretningen', () => {
	const h = [{ x: 200, y: 50 }, { x: 0, y: 50 }]
	const vs = [60, 140].map((x) => [{ x, y: 0 }, { x, y: 100 }])
	assert.deepEqual(findJumps(h, vs), [[140, 60]])
})

test('labelAnchor gir midten av det lengste segmentet', () => {
	assert.deepEqual(labelAnchor([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 100 }, { x: 40, y: 100 }]), { x: 20, y: 50 })
	assert.deepEqual(labelAnchor([{ x: 0, y: 0 }, { x: 100, y: 0 }]), { x: 50, y: 0 })
})
